import { useQuery } from '@tanstack/react-query';
import { APP_CONFIG } from '@/config/constants';
import { CACHE_TTL } from '@/lib/storage';
import { cachedRequest } from '@/lib/cachedRequest';

/** A long review, as `/api/neodb/reviews` returns it (public ones only). */
export interface ShelfReview {
    item_uuid: string;
    title: string;
    body: string;
    created_time: string | null;
    url: string | null;
}

interface ReviewPage {
    pages: number;
    data: ShelfReview[];
}

// Reviews are few; this bounds the walk if the count is ever wrong.
const MAX_PAGES = 10;

const loadPage = async (page: number): Promise<ReviewPage> => {
    const response = await fetch(`${APP_CONFIG.NEODB_REVIEWS_ENDPOINT}?page=${page}`);
    if (!response.ok) throw new Error('Failed to fetch reviews');
    return await response.json() as ReviewPage;
};

/**
 * Every public long review, keyed by the uuid of the item it is about. The shelf itself carries
 * only the short note, so both Shelf windows read this to know which items have more to say.
 */
export function useShelfReviews() {
    return useQuery({
        queryKey: ['neodbReviews'],
        queryFn: () => cachedRequest({
            cacheKey: 'neodb:reviews',
            ttlMs: CACHE_TTL.NEODB_SHELF,
            source: 'shelf',
            debugLabel: 'neodb:reviews',
            load: async () => {
                const first = await loadPage(1);
                const reviews = [...first.data];
                for (let page = 2; page <= Math.min(first.pages, MAX_PAGES); page++) {
                    reviews.push(...(await loadPage(page)).data);
                }
                return Object.fromEntries(reviews.map((review) => [review.item_uuid, review])) as Record<string, ShelfReview>;
            },
        }),
        staleTime: CACHE_TTL.NEODB_SHELF,
    });
}
