/** One entry on a NeoDB shelf, as the proxy returns it, and the few things both Shelf windows say about it. */
export interface ShelfItem {
    shelf_type: string;
    visibility: number;
    post_id: number;
    item: {
        type: string;
        title: string;
        description: string;
        cover_image_url: string | null;
        rating: number | null;
        rating_count: number;
        tags: string[];
        brief: string;
        uuid: string;
        url: string;
        category: string;
        display_title: string;
        external_resources?: { url: string }[];
    };
    created_time: string;
    comment_text: string | null;
    rating_grade: number | null;
    tags: string[];
}

export const SHELF_ITEM_TYPE = 'ShelfItem';

const CATEGORY_LABELS: Record<string, string> = {
    movie: 'Film',
    book: 'Book',
    tv: 'TV',
    music: 'Music',
    game: 'Game',
    podcast: 'Podcast',
    performance: 'Performance',
};

/** Spoken name of a category mark. */
export const getCategoryLabel = (category: string): string => CATEGORY_LABELS[category] || 'Item';

/** The item's page on NeoDB, then the catalogues it is linked to. */
export const getExternalLinks = (item: ShelfItem['item']): { label: string; url: string }[] => {
    const links = [{ label: 'neodb', url: `https://neodb.social${item.url}` }];
    for (const { url } of item.external_resources ?? []) {
        if (url.includes('imdb.com')) links.push({ label: 'imdb', url });
        else if (url.includes('themoviedb.org') || url.includes('tmdb.org')) links.push({ label: 'tmdb', url });
        else if (url.includes('douban.com')) links.push({ label: 'douban', url });
    }
    return links;
};

export const formatShelfDate = (dateString: string) => new Date(dateString).toLocaleDateString();
