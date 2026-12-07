import { computed } from 'vue';
import { useAsyncState } from '@vueuse/core';
import { requestJson } from '@/services/apiClient';

export function useBrandOptions() {
    const { state, isLoading, error } = useAsyncState(
        () => requestJson('/zendesk/brands'),
        { brands: [], stale: false }
    );

    const brands = computed(() => state.value.brands);
    const brandStatus = computed(() => {
        if (isLoading.value) return 'Loading brands…';
        if (error.value) return 'Brand options unavailable.';
        if (state.value.stale) return 'Showing previously loaded brands.';
        return '';
    });

    return { brands, brandStatus };
}
