import { getAccessToken } from './zendeskOAuth.js';

const subdomain = process.env.ZENDESK_SUBDOMAIN;

export interface BrandOption {
    id: string;
    name: string;
}

interface BrandsPage {
    brands?: ({ id?: unknown; name?: unknown } | null)[];
    meta?: { has_more?: boolean; after_cursor?: string };
}

export async function getBrands(instance: string): Promise<BrandOption[]> {
    const token = await getAccessToken();
    const url = new URL(`https://${instance}.zendesk.com/api/v2/brands`);
    url.searchParams.set('page[size]', '50');
    const signal = AbortSignal.timeout(10_000);
    const brands: BrandOption[] = [];
    const seenCursors = new Set<string>();

    while (true) {
        const response = await fetch(url, {
            headers: { Authorization: `Bearer ${token}` },
            signal,
        });
        if (!response.ok) {
            throw new Error(`Zendesk Brands API failed (${response.status})`);
        }

        const page = await response.json() as BrandsPage | null;
        if (!Array.isArray(page?.brands) || typeof page.meta?.has_more !== 'boolean') {
            throw new Error('Zendesk returned an invalid brands page');
        }

        for (const brand of page.brands) {
            const { id, name } = brand ?? {};
            const validId = typeof id === 'string'
                ? id.length > 0
                : typeof id === 'number' && Number.isSafeInteger(id);
            if (!validId || typeof name !== 'string') {
                throw new Error('Zendesk returned an invalid brand');
            }
            brands.push({ id: String(id), name });
        }

        if (!page.meta.has_more) {
            return brands;
        }

        const cursor = page.meta.after_cursor;
        if (typeof cursor !== 'string' || !cursor || seenCursors.has(cursor)) {
            throw new Error('Zendesk returned an invalid brands pagination cursor');
        }
        seenCursors.add(cursor);
        url.searchParams.set('page[after]', cursor);
    }
}

export async function getTickets() {
    const token: string = await getAccessToken();

    const response = await fetch(
        `https://${subdomain}.zendesk.com/api/v2/tickets.json`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (!response.ok) {
        throw new Error(`Zendesk API failed (${response.status})`);
    }

    return response.json();
}

export async function searchUser(externalId: string) {
    const token: string = await getAccessToken();

    const response = await fetch(
        `https://${subdomain}.zendesk.com/api/v2/users/search?query=external_id:${externalId}`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
    );

    if (!response.ok) {
        throw new Error(`Zendesk API failed (${response.status})`);
    }

    return await response.json();
}
