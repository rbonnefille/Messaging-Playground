import {
    useClearBrowserStorage,
    useGetRandomImageUrl,
} from '@/composables/helpers';
import { ref } from 'vue';
import { useUserStore } from '@/stores/userStore';
import { storeToRefs } from 'pinia';
import {
    useGetSessionAuth,
    useShowWarningToast,
    useShowSuccessToast,
} from '@/composables/helpers';
import { useDark, useToggle } from '@vueuse/core';
import {
    getDisplayedConversationId,
    getConfigData,
} from '@/composables/useZendesk';
import { setSuncoWidgetVisibility } from '@/composables/useSunco';
import { createConversationApi } from '@/services/suncoService.js';

const userStore = useUserStore();

const { changeAuthenticationStatus, loginWidgets } = userStore;
const { userHasConversations } = storeToRefs(userStore);
const htmlTag = document.querySelector('html');
const sidebarLeft = ref(null);
const sidebarRight = ref(null);
const isWidgetEmbedded = ref(false);
const isSuncoWidgetVisible = ref(false);
const widgetContentScale = ref(100);

const [presetValue, togglePreset] = useToggle('on', {
    truthyValue: 'minimalistic',
    falsyValue: 'default',
});

const [offsetValue, toggleOffset] = useToggle('on', {
    truthyValue: '30',
    falsyValue: '16',
});

const openSidebar = (location) => {
    location.value?.openSidebar();
};

const createConversationUI = (displayName, iconUrl, metadata) => {
    window.zE('messenger:ui', 'newConversation', {
        displayName: displayName,
        iconUrl:
            iconUrl ||
            'https://upload.wikimedia.org/wikipedia/fr/6/6d/Looney_Tunes_Logo.png',
        metadata: metadata,
    });
};

const updateWidgetLocale = (locale) => {
    window.zE('messenger:set', 'locale', `${locale}`);
};

const updateWidgetContentScale = (value) => {
    const numericValue = Number(value);
    if (!Number.isFinite(numericValue)) return;

    const scale = Math.min(200, Math.max(50, Math.round(numericValue)));
    window.zE('messenger:set', 'customization', {
        common: { contentScale: scale },
    });
    widgetContentScale.value = scale;
};

const updateCookieConsent = (range) => {
    zE('messenger:set', 'cookies', `${range}`);
};

const isDark = useDark({
    onChanged(dark) {
        if (dark) {
            htmlTag.setAttribute('data-bs-theme', 'dark');
        } else {
            htmlTag.setAttribute('data-bs-theme', 'light');
        }
    },
});

const toggleDark = useToggle(isDark);

const darkTheme = {
    primary: '#d1f470',
    onPrimary: '#000000',
    message: '#355e34',
    onMessage: '#FFFFFF',
    action: '#d1f470',
    onAction: '#000000',
    businessMessage: '#16140c',
    onBusinessMessage: '#FFFFFF',
    background: '#2b2b2bff',
    onBackground: '#FFFFFF',
    error: '#CF6679',
    onError: '#000000',
    notify: '#d1f470',
    onNotify: '#000000',
    onSecondaryAction: '#FFFFFF',
};

const lightTheme = {
    primary: '#000000',
    onPrimary: '#FFFFFF',
    message: 'rgb(0, 0, 0)',
    onMessage: '#FFFFFF',
    action: '#000000',
    onAction: '#FFFFFF',
    businessMessage: 'rgb(244, 246, 248)',
    onBusinessMessage: '#000000',
    background: '#FFFFFF',
    onBackground: '#000000',
    error: '#CF6679',
    onError: '#000000',
    notify: 'rgb(204, 51, 64)',
    onNotify: '#FFFFFF',
    onSecondaryAction: '#000000',
};

const applyPreset = () => {
    zE('messenger:set', 'customization', {
        common: {
            stylingPreset: 'minimalistic',
        },
        conversationList: {
            hideNewConversationButton: false,
            hideHeader: false,
            avatar: {
                hidden: false,
                size: 24,
            },
            hideTimestamp: true,
            hideMessagePreview: false,
            hideDivider: false,
            groupByTimestamp: true,
        },
        messageLog: {
            hideHeader: false,
            avatar: {
                position: 'top',
                size: 24,
            },
            businessMessage: {
                bubbleMaxWidth: 90,
                hideBubble: false,
            },
            userMessage: {
                bubbleMaxWidth: 60,
                hideBubble: false,
            },
        },
    });
};

const sendMessage = () => {
    const conversationId = getDisplayedConversationId();
    zE(
        'messenger',
        'sendMessage',
        {
            content: {
                type: 'text',
                text: 'Hello, I still need help',
            },
            metadata: { internal_only: true },
        },
        conversationId,
        (error, message) => {
            if (error) {
                console.error('sendMessage failed', error);
                return;
            }
            // zE('messenger:ui', 'navigation', {
            //   screen: 'Conversation',
            //   options: {
            //     conversationId: conversationId,
            //   },
            // });
            // zE('messenger', 'open');
            console.log('sent message id', message);
        }
    );
};

const changeColors = () => {
    toggleDark();
    if (isDark.value) {
        window.zE('messenger:set', 'customization', {
            theme: darkTheme,
        });
    } else {
        window.zE('messenger:set', 'customization', {
            theme: lightTheme,
        });
    }
};

const { token: sessionToken, external_id: sessionExternalId } =
    useGetSessionAuth();

const toggleSuncoWidget = () => {
    isSuncoWidgetVisible.value = !isSuncoWidgetVisible.value;
    setSuncoWidgetVisibility(isSuncoWidgetVisible.value);
};

const toolsButtons = {
    clearStorage: {
        text: 'Clear Storage',
        type: 'button',
        click() {
            useClearBrowserStorage();
        },
    },
};
const suncoButtons = {
    createConvoPassControl: {
        text: 'Test Create Convo with message and metadata',
        type: 'button',
        click() {
            const metadata = {
                'dataCapture.systemField.requester.name': 'Michael Scott',
                'dataCapture.systemField.requester.email':
                    'michael-scott@example.com',
                'dataCapture.systemField.tags':
                    'authenticated, internal_chat_child_ticket',
                'dataCapture.systemField.priority': 'high',
            };
            window.Smooch.createConversation({
                messages: [
                    {
                        type: 'text',
                        text: 'This a L2 support request for ticket 1231234\n\nHi, please can you help with this legal request?',
                    },
                ],
                metadata,
            })
                .then((conversation) => {
                    window.Smooch.loadConversation(conversation.id);
                    // Return convo for passcontrol
                    return conversation;
                })
                .then(async (conversation) => {
                    await fetch(
                        `/api/conversations/${conversation.id}/passControl`,
                        {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                switchboardIntegration: 'zd-agentWorkspace',
                                metadata,
                            }),
                        }
                    );
                });
        },
    },
    toggleWidget: {
        text: 'Show Widget',
        type: 'button',
        className: 'btn-outline-secondary btn-sm mx-2 px-2 pt-1 pb-1',
        click() {
            toggleSuncoWidget();
        },
    },
    openSunCo: {
        text: 'Open',
        type: 'button',
        click() {
            window.Smooch.open();
        },
    },
    closeSunCo: {
        text: 'Close',
        type: 'button',
        click() {
            window.Smooch.close();
        },
    },
    loginSunco: {
        text: 'Login',
        type: 'button',
        click() {
            if (sessionToken && sessionExternalId) {
                loginWidgets('sunco');
            } else {
                useShowWarningToast(
                    `No JWT in sessionStorage. Please login via the form`,
                    1500
                );
            }
        },
    },
    logoutSunco: {
        text: 'Logout',
        type: 'button',
        click() {
            window.Smooch.logout();
            window.Smooch.close();
            userStore.$reset();
            changeAuthenticationStatus(false);
        },
    },
    sendImage: {
        text: 'Send Image',
        type: 'button',
        click() {
            window.Smooch.sendMessage(
                {
                    type: 'image',
                    mediaUrl: useGetRandomImageUrl(),
                },
                Smooch.getDisplayedConversation().id
            );
        },
    },
    docs: {
        text: 'Dev Docs',
        type: 'button',
        click() {
            window.open(
                'https://github.com/zendesk/sunshine-conversations-web',
                '_blank'
            );
        },
    },
};

const zendeskButtons = {
    openMessaging: {
        text: 'Open',
        type: 'button',
        click() {
            window.zE('messenger', 'open');
        },
    },
    closeMessaging: {
        text: 'Close',
        type: 'button',
        click() {
            window.zE('messenger', 'close');
        },
    },
    leftSide: {
        text: 'Left Side',
        type: 'button',
        click() {
            zE('messenger:set', 'customization', {
                common: {
                    position: {
                        side: 'left',
                    },
                },
            });
        },
    },
    rightSide: {
        text: 'Right Side',
        type: 'button',
        click() {
            zE('messenger:set', 'customization', {
                common: {
                    position: {
                        side: 'right',
                    },
                },
            });
        },
    },
    showMessaging: {
        text: 'Show',
        type: 'button',
        click() {
            window.zE('messenger', 'show');
        },
    },
    hideMessaging: {
        text: 'Hide',
        type: 'button',
        click() {
            window.zE('messenger', 'hide');
        },
    },
    loginMessaging: {
        text: 'Login',
        type: 'button',
        click() {
            if (sessionToken && sessionExternalId) {
                loginWidgets('zendesk');
            } else {
                useShowWarningToast(
                    `No JWT in sessionStorage. Please login via the form`,
                    1500
                );
            }
        },
    },
    logoutMessaging: {
        text: 'Logout',
        type: 'button',
        click() {
            window.zE('messenger', 'logoutUser');
            userStore.$reset();
            changeAuthenticationStatus(false);
            window.zE('messenger', 'close');
        },
    },
    hideHeader: {
        text: 'Hide header',
        type: 'button',
        get isVisible() {
            return userHasConversations.value;
        },
        click() {
            zE('messenger:set', 'customization', {
                common: {
                    hideHeader: true,
                },
            });
        },
    },
    showHeader: {
        text: 'Show header',
        type: 'button',
        get isVisible() {
            return userHasConversations.value;
        },
        click() {
            zE('messenger:set', 'customization', {
                common: {
                    hideHeader: false,
                },
            });
        },
    },
    embeddedMode: {
        text: 'Embedded Mode Sidebar',
        type: 'button',
        click() {
            openSidebar(sidebarRight);
            if (!isWidgetEmbedded.value) {
                isWidgetEmbedded.value = true;
                window.zE('messenger', 'render', {
                    mode: 'embedded',
                    widget: { targetElement: '#messenger-widget' },
                });
            }
        },
    },
    openSidebar: {
        text: 'Open sidebar',
        type: 'button',
        click() {
            openSidebar(sidebarRight);
        },
    },
    createConversationUI: {
        text: 'Create Conversation UI',
        type: 'button',
        click() {
            window.zE('messenger', 'open');
            createConversationUI(
                'Support Request',
                'https://upload.wikimedia.org/wikipedia/fr/6/6d/Looney_Tunes_Logo.png',
                {
                    priority: 'high',
                    'zen:ticket:tags':
                        'newConversation, important, supportRequest',
                    'zen:ticket_field:17826865089553': 'test',
                }
            );
        },
    },
    createConversationProgrammatic: {
        text: 'Create Conversation Programmatically',
        type: 'button',
        click() {
            zE(
                'messenger',
                'newConversation',
                {
                    displayName: 'VIP Support',
                    description: 'Order #13377430',
                    metadata: {
                        orderId: '13377430',
                        priority: 'high',
                        vip: true,
                    },
                    message: {
                        content: {
                            type: 'text',
                            text: 'I have a question about my order.',
                        },
                        metadata: {
                            intent: 'order_inquiry',
                            source: 'checkout',
                        },
                    },
                },
                (error, conversation) => {
                    if (error) {
                        console.error('Error type:', error.type);
                        console.error('Reason:', error.reason);
                        console.error('Message:', error.message);
                        return;
                    }
                    console.log('Conversation ID:', conversation.id);
                    window.zE('messenger', 'open');
                    window.zE('messenger:ui', 'navigation', {
                        screen: 'Conversation',
                        options: {
                            conversationId: conversation.id,
                        },
                    });
                }
            );
        },
    },
    createConversationFromApi: {
        text: 'Create Conversation From API',
        type: 'button',
        async click() {
            const userId = localStorage.getItem(
                '60a38972b203a100d3e29c51.appUserId'
            );
            if (!userId) {
                useShowWarningToast('User ID not found, open the widget first');
                return;
            }
            const conversationId = await createConversationApi({
                userId: userId,
                displayName: 'Api Conversation',
                description: 'Conversation with SB integration',
                metadata: {
                    conversationOrigin: 'api',
                },
            });
            useShowSuccessToast(
                `Conversation created with ID: ${conversationId}`
            );
            window.zE('messenger', 'open');
            window.zE('messenger:ui', 'navigation', {
                screen: 'Conversation',
                options: {
                    conversationId: conversationId,
                },
            });
        },
    },
    setMetadata: {
        text: 'Set Metadata',
        type: 'button',
        code: `window.zE('messenger:set', 'conversationFields', [{ id: 17826865089553, value: 'test'}, { id: 44803962172689, value: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImFwcF82MDY0MzU2ODA4OWRlYzAwZDJjMzZhNDMifQ.eyJzY29wZSI6InVzZXIiLCJleHRlcm5hbF9pZCI6InRlc3QiLCJuYW1lIjoidGVzdCIsImVtYWlsIjoidGVzdEB0ZXN0LmNvbSIsImlhdCI6MTc3MzY0OTA3OCwiZXhwIjoxNzc0MjUzODc4fQ.sav-L5-PrrddBaq24yArzFoep9Ca5Y5yXsOkltLV9vI'}])\n\nwindow.zE("messenger:set", "conversationTags", ["sales","computer_accessories",]);`,
        click() {
            window.zE('messenger:set', 'conversationFields', [
                { id: 17826865089553, value: 'test' },
                {
                    id: 44803962172689,
                    value: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6ImFwcF82MDY0MzU2ODA4OWRlYzAwZDJjMzZhNDMifQ.eyJzY29wZSI6InVzZXIiLCJleHRlcm5hbF9pZCI6InRlc3QiLCJuYW1lIjoidGVzdCIsImVtYWlsIjoidGVzdEB0ZXN0LmNvbSIsImlhdCI6MTc3MzY0OTA3OCwiZXhwIjoxNzc0MjUzODc4fQ.sav-L5-PrrddBaq24yArzFoep9Ca5Y5yXsOkltLV9vI',
                },
            ]);
            window.zE('messenger:set', 'conversationTags', [
                'sales',
                'computer_accessories',
            ]);
        },
    },
    setConversationFields: {
        text: 'Set Conversation Fields value',
        type: 'button',
        code: `window.zE('messenger:set', 'conversationFields', [{ id: 46876067499281, value: 'v2c_borne'}])`,
        click() {
            window.zE('messenger:set', 'conversationFields', [
                { id: 46876067499281, value: 'v2c_borne' },
            ]);
        },
    },
    setConversationTags: {
        text: 'Set Conversation Tags',
        type: 'button',
        code: `window.zE('messenger:set', 'conversationTags', ['sales','computer_accessories']);`,
        click() {
            window.zE('messenger:set', 'conversationTags', [
                'sales',
                'computer_accessories',
            ]);
        },
    },
    callUs: {
        text: 'Call us',
        type: 'button',
        get isVisible() {
            return userHasConversations.value;
        },
        click() {
            window.zE(
                'messenger:open',
                'voice',
                import.meta.env.VITE_ZENDESK_VOICE_LINE_ID
            );
        },
    },
    customization: {
        text: 'Customization - Dark Theme',
        type: 'button',
        click() {
            changeColors();
        },
    },
    navToConversationList: {
        text: 'Navigate to Convo List',
        type: 'button',
        get isVisible() {
            return userHasConversations.value;
        },
        click() {
            zE('messenger:ui', 'navigation', {
                screen: 'ConversationList',
            });
            zE('messenger', 'open');
        },
    },
    navToMostRecentConversation: {
        text: 'Navigate to Most Recent Conversation',
        type: 'button',
        get isVisible() {
            return userHasConversations.value;
        },
        click() {
            zE('messenger:ui', 'navigation', {
                screen: 'MostRecentActiveConversation',
            });
            zE('messenger', 'open');
        },
    },
    sendMessage: {
        text: 'Send Message',
        type: 'button',
        get isVisible() {
            return userHasConversations.value;
        },
        click() {
            sendMessage();
        },
    },

    minimalisticMode: {
        text: 'Toggle Minimalistic Mode',
        type: 'button',
        click() {
            togglePreset();
            zE('messenger:set', 'customization', {
                common: {
                    stylingPreset: presetValue.value,
                },
            });
        },
    },
    applyPreset: {
        text: 'Apply Defined Preset',
        type: 'button',
        click() {
            applyPreset();
        },
    },
    changeOffsetWeb: {
        text: 'Toggle Offset',
        type: 'button',
        click() {
            toggleOffset();
            zE('messenger:set', 'customization', {
                position: {
                    offset: {
                        web: {
                            horizontal: offsetValue.value,
                            vertical: offsetValue.value,
                        },
                    },
                },
            });
        },
    },
    endConversationOptionHeaderRight: {
        text: 'End Conversation headerRight',
        type: 'button',
        click() {
            window.zE('messenger:set', 'customization', {
                messageLog: {
                    endConversationOption: {
                        position: 'headerRight',
                    },
                },
            });
        },
    },
    endConversationOptionOverflowMenu: {
        text: 'End Conversation overflowMenu',
        type: 'button',
        click() {
            window.zE('messenger:set', 'customization', {
                messageLog: {
                    endConversationOption: {
                        position: 'overflowMenu',
                    },
                },
            });
        },
    },
    aiDisclaimerPositionAuthor: {
        text: 'AI Disclaimer Position Author',
        type: 'button',
        click() {
            window.zE('messenger:set', 'customization', {
                messageLog: {
                    aiDisclaimerPosition: 'author',
                },
            });
        },
    },
    aiDisclaimerPositionFooter: {
        text: 'AI Disclaimer Position Footer',
        type: 'button',
        click() {
            window.zE('messenger:set', 'customization', {
                messageLog: {
                    aiDisclaimerPosition: 'footer',
                },
            });
        },
    },
    privacyNoticePositionTop: {
        text: 'Privacy Notice Position Top',
        type: 'button',
        click() {
            window.zE('messenger:set', 'customization', {
                messageLog: {
                    privacyNotice: 'top',
                },
            });
        },
    },
    privacyNoticePositionBottom: {
        text: 'Privacy Notice Position Bottom',
        type: 'button',
        click() {
            window.zE('messenger:set', 'customization', {
                messageLog: {
                    privacyNotice: 'bottom',
                },
            });
        },
    },
    preConversationUI: {
        text: 'Pre-Conversation UI',
        type: 'button',
        click() {
            window.zE('messenger:set', 'behavior', {
                messageLog: {
                    preConversation: {
                        enabled: true,
                        settings: {
                            title: 'Technical Support',
                            subtitle: 'Ask us about your order',
                            icon: 'https://seeklogo.com/images/B/bugs-bunny-logo-707C5BAE2F-seeklogo.com.png',
                            prompts: [
                                'Where is my order?',
                                'I need help with my order [order number]',
                                'I want to change my order',
                                'I want to cancel my order',
                                'I have a question about my order',
                                'I need technical support',
                                'Other',
                            ],
                        },
                    },
                },
            });
        },
    },
    resetWidget: {
        text: 'Reset Widget',
        type: 'button',
        className: 'btn-outline-danger btn-sm mx-2 px-2 pt-1 pb-1',
        click() {
            window.zE('messenger', 'resetWidget', function () {
                console.log(`You have reset the messaging Web Widget`);
            });
        },
    },
    getConfig: {
        text: 'Get Config',
        type: 'button',
        className: 'btn-outline-secondary btn-sm mx-2 px-2 pt-1 pb-1',
        click() {
            getConfigData();
        },
    },
    setLastminuteTheme: {
        text: 'Set Lastminute Theme',
        type: 'button',
        click() {
            zE('messenger:set', 'customization', {
                theme: {
                    primary: '#F2007E',
                    onPrimary: '#FFFFFF',

                    message: '#D5006D',
                    onMessage: '#FFFFFF',
                    businessMessage: '#F4F4F4',
                    onBusinessMessage: '#222222',

                    action: '#FFFFFF',
                    onAction: '#f2007e',
                    onSecondaryAction: '#D5006D',

                    card: '#FFFFFF',
                    onCard: '#222222',
                    background: '#FFFFFF',
                    onBackground: '#222222',
                    input: '#F9F9F9',
                    onInput: '#222222',
                    elevated: '#FFFFFF',
                    onElevated: '#222222',
                },
            });
        },
    },
};

const zendeskDocs = {
    authentication: {
        text: 'Authentication Docs',
        type: 'button',
        className: 'btn-outline-secondary btn-sm mx-2 px-2 pt-1 pb-1',
        click() {
            window.open(
                'https://developer.zendesk.com/api-reference/widget-messaging/web/authentication/',
                '_blank'
            );
        },
    },
    coreApi: {
        text: 'Core API Docs',
        type: 'button',
        className: 'btn-outline-secondary btn-sm mx-2 px-2 pt-1 pb-1',
        click() {
            window.open(
                'https://developer.zendesk.com/api-reference/widget-messaging/web/core/',
                '_blank'
            );
        },
    },
    eventsApi: {
        text: 'Events API Docs',
        type: 'button',
        className: 'btn-outline-secondary btn-sm mx-2 px-2 pt-1 pb-1',
        click() {
            window.open(
                'https://developer.zendesk.com/api-reference/widget-messaging/web/events/',
                '_blank'
            );
        },
    },
};

const updateCitationSourceFormat = (value) => {
    zE('messenger:set', 'customization', {
        messageLog: {
            citations: {
                sources: value,
            },
        },
    });
};

export {
    toolsButtons,
    suncoButtons,
    zendeskButtons,
    zendeskDocs,
    sidebarLeft,
    sidebarRight,
    openSidebar,
    isWidgetEmbedded,
    updateWidgetLocale,
    widgetContentScale,
    updateWidgetContentScale,
    updateCookieConsent,
    isSuncoWidgetVisible,
    toggleSuncoWidget,
    updateCitationSourceFormat,
};
