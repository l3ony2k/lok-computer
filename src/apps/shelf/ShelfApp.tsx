import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { WindowLayout } from '@/components/window/WindowLayout';
import { RetroButton } from '@/components/ui/RetroButton';
import { TabStrip } from '@/components/ui/TabStrip';
import { ControlGroup } from '@/components/ui/ControlGroup';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { StateMessage } from '@/components/ui/StateMessage';
import { LoadFailure } from '@/components/ui/LoadFailure';
import { useApplicationLauncher } from '@/hooks/useApplicationLauncher';
import { APP_CONFIG } from '@/config/constants';
import { CACHE_TTL } from '@/lib/storage';
import { usePersistedState } from '@/hooks/useStorage';
import { cachedRequest } from '@/lib/cachedRequest';
import { ShelfCategoryIcon } from './categoryIcons';
import { useShelfReviews } from './reviews';
import { SHELF_ITEM_TYPE, getCategoryLabel, type ShelfItem } from './shelfItem';
import { ShelfItemDetail } from './ShelfItemDetail';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import './shelf.css';

type ShelfType = 'wishlist' | 'progress' | 'complete' | 'dropped';
const SHELF_TYPES: ShelfType[] = ['wishlist', 'progress', 'complete', 'dropped'];

interface ShelfResponse {
    data: ShelfItem[];
    pages: number;
    count: number;
}

const SHELF_TABS: { id: ShelfType; label: string }[] = SHELF_TYPES.map((value) => ({
    id: value,
    label: value[0].toUpperCase() + value.slice(1),
}));

const PAGE_SIZE = 50;

interface ShelfContentProps {
    type: ShelfType;
    page: number;
    onDataLoaded: (type: ShelfType, pages: number, count: number) => void;
    selectedId: number | null;
    /** A click: show the entry in the preview pane. */
    onSelect: (entry: ShelfItem, grid: HTMLElement | null) => void;
}

const ShelfContent: React.FC<ShelfContentProps> = ({ type, page, onDataLoaded, selectedId, onSelect }) => {
    const openApplication = useApplicationLauncher();
    const reviews = useShelfReviews().data;

    const { data, isLoading, isError, error, refetch } = useQuery({
        queryKey: ['neodbShelf', type, page],
        queryFn: async () => {
            const cacheKey = `neodb:shelf:${type}:${page}`;
            return cachedRequest({
                cacheKey,
                ttlMs: CACHE_TTL.NEODB_SHELF,
                source: 'shelf',
                debugLabel: cacheKey,
                load: async () => {
                    console.log(`[API:Shelf] GET ${type} page ${page}`);
                    const response = await fetch(`${APP_CONFIG.NEODB_SHELF_ENDPOINT}?type=${type}&page=${page}&page_size=${PAGE_SIZE}`);
                    if (!response.ok) throw new Error('Failed to fetch shelf');
                    const result = await response.json() as ShelfResponse;
                    console.log(`[App:Shelf] Loaded ${result.data.length} ${type} items`);
                    return result;
                },
            });
        },
        staleTime: CACHE_TTL.NEODB_SHELF,
    });

    React.useEffect(() => {
        if (data) onDataLoaded(type, data.pages, data.count);
    }, [data, onDataLoaded, type]);

    if (isLoading) {
        return (
            <StateMessage minHeight="h-48">
                Loading {type}...
            </StateMessage>
        );
    }

    if (isError) {
        return <LoadFailure error={error} what="the shelf" onRetry={() => void refetch()} />;
    }

    if (!data || data.data.length === 0) {
        return (
            <StateMessage minHeight="h-48">
                No items in {type}
            </StateMessage>
        );
    }

    return (
        <div className="shelf-grid">
            {data.data.map((shelfItem) => {
                const title = shelfItem.item.display_title;
                // A cover says when lok wrote about it: the short note, or a long review.
                const written = Boolean(shelfItem.comment_text || reviews?.[shelfItem.item.uuid]);
                return (
                    <button
                        key={shelfItem.post_id}
                        type="button"
                        className="shelf-cover-button group min-w-0"
                        aria-pressed={selectedId === shelfItem.post_id}
                        onClick={(event) => onSelect(shelfItem, event.currentTarget.closest<HTMLElement>('.shelf-grid'))}
                        onDoubleClick={() => openApplication(SHELF_ITEM_TYPE, { title, props: { entry: shelfItem } })}
                    >
                        <span className="relative block aspect-[2/3] bg-secondary border border-border overflow-hidden mb-1">
                            {shelfItem.item.cover_image_url ? (
                                <img
                                    src={shelfItem.item.cover_image_url}
                                    alt=""
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                />
                            ) : (
                                <span className="shelf-cover-placeholder">
                                    <ShelfCategoryIcon category={shelfItem.item.category} size={36} />
                                </span>
                            )}
                            {/* The shelves mix books, films and TV, so every cover carries its kind */}
                            <span className="shelf-category-tag" title={getCategoryLabel(shelfItem.item.category)}>
                                <ShelfCategoryIcon category={shelfItem.item.category} />
                            </span>
                            {(shelfItem.rating_grade || written) && (
                                <span className="shelf-take-tag" title={written ? 'lok wrote about this' : undefined}>
                                    {shelfItem.rating_grade && <span>{shelfItem.rating_grade}</span>}
                                    {written && <ShelfCategoryIcon category="note" />}
                                </span>
                            )}
                        </span>
                        <span className="shelf-caption text-xs text-center group-hover:text-primary transition-colors">
                            {title}
                            <span className="sr-only">
                                , {getCategoryLabel(shelfItem.item.category)}
                                {shelfItem.rating_grade ? `, rated ${shelfItem.rating_grade} of 10` : ''}
                                {written ? ', with notes' : ''}
                            </span>
                        </span>
                    </button>
                );
            })}
        </div>
    );
};

// App state interface
type PreviewMode = 'off' | 'horizontal' | 'vertical';
const PREVIEW_MODES: PreviewMode[] = ['off', 'horizontal', 'vertical'];
// Below this width the covers and the preview cannot sit side by side.
const SIDE_BY_SIDE_MIN = 560;

interface ShelfAppState {
    activeTab: ShelfType;
    page: number;
    previewMode: PreviewMode;
}

const APP_STATE_KEY = 'app:shelf';
const DEFAULT_STATE: ShelfAppState = { activeTab: 'wishlist', page: 1, previewMode: 'off' };

interface ShelfAppProps {
    initialTab?: ShelfType;
    initialPage?: number;
    onPropsChange?: (props: Partial<ShelfAppProps>) => void;
}

export const ShelfApp: React.FC<ShelfAppProps> = ({ initialTab, initialPage, onPropsChange }) => {
    // Using usePersistedState hook instead of manual load/save useEffects
    const [persistedState, setPersistedState] = usePersistedState<ShelfAppState>({
        key: APP_STATE_KEY,
        defaultValue: DEFAULT_STATE,
        debounceMs: 150,
        normalize: (stored, fallback) => {
            const saved = (stored && typeof stored === 'object' ? stored : {}) as Partial<ShelfAppState>;
            return {
                activeTab: SHELF_TYPES.includes(saved.activeTab as ShelfType) ? saved.activeTab as ShelfType : fallback.activeTab,
                page: typeof saved.page === 'number' && Number.isInteger(saved.page) && saved.page > 0 ? saved.page : fallback.page,
                previewMode: PREVIEW_MODES.includes(saved.previewMode as PreviewMode) ? saved.previewMode as PreviewMode : fallback.previewMode,
            };
        },
    });
    const [paginationByTab, setPaginationByTab] = useState<Partial<Record<ShelfType, { pages: number; count: number }>>>({});

    // Extract values for convenience
    const activeTab = persistedState.activeTab;
    const page = persistedState.page;
    const paginationInfo = paginationByTab[activeTab] ?? { pages: 1, count: 0 };

    // Deep link priority: if initial props are provided and differ from state, override state on mount
    React.useEffect(() => {
        if (initialTab && initialTab !== activeTab) {
            setPersistedState(prev => ({ ...prev, activeTab: initialTab }));
        }
        if (initialPage && initialPage !== page && initialPage > 0) {
            setPersistedState(prev => ({ ...prev, page: initialPage }));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialTab, initialPage]);

    // Reset page when tab changes
    const handleTabChange = (tab: ShelfType) => {
        setPersistedState((prev) => ({ ...prev, activeTab: tab, page: 1 }));
        // Sync to window props for share URL
        if (onPropsChange) {
            onPropsChange({ initialTab: tab, initialPage: 1 });
        }
    };

    const setPage = (pageOrUpdater: number | ((prev: number) => number)) => {
        setPersistedState(prev => {
            const newPage = typeof pageOrUpdater === 'function' ? pageOrUpdater(prev.page) : pageOrUpdater;
            // Sync to window props for share URL
            if (onPropsChange) {
                onPropsChange({ initialTab: prev.activeTab, initialPage: newPage });
            }
            return { ...prev, page: newPage };
        });
    };

    // The previewed entry: a click on a cover picks it, and opens the pane if it was closed.
    const [selected, setSelected] = useState<ShelfItem | null>(null);
    const previewMode = persistedState.previewMode;
    const setPreviewMode = (mode: PreviewMode) => setPersistedState((prev) => ({ ...prev, previewMode: mode }));
    const handleSelect = (entry: ShelfItem, grid: HTMLElement | null) => {
        setSelected(entry);
        if (previewMode === 'off') setPreviewMode((grid?.clientWidth ?? 0) >= SIDE_BY_SIDE_MIN ? 'horizontal' : 'vertical');
    };
    const cyclePreview = () => setPreviewMode(PREVIEW_MODES[(PREVIEW_MODES.indexOf(previewMode) + 1) % PREVIEW_MODES.length]);

    const handleDataLoaded = React.useCallback((type: ShelfType, pages: number, count: number) => {
        setPaginationByTab((current) => {
            const existing = current[type];
            if (existing?.pages === pages && existing.count === count) return current;
            return { ...current, [type]: { pages, count } };
        });
    }, []);

    const covers = (
        <ShelfContent
            type={activeTab}
            page={page}
            onDataLoaded={handleDataLoaded}
            selectedId={selected?.post_id ?? null}
            onSelect={handleSelect}
        />
    );

    return (
        <WindowLayout
            toolbar={
                <TabStrip tabs={SHELF_TABS} selected={activeTab} onSelect={handleTabChange} label="Shelf" />
            }
            footer={
                <div className="app-footer-row">
                    <div className="flex items-center space-x-2">
                        <RetroButton
                            size="sm"
                            active={previewMode !== 'off'}
                            onClick={cyclePreview}
                            title={previewMode === 'off' ? 'Show the preview beside the covers' : previewMode === 'horizontal' ? 'Move the preview below the covers' : 'Hide the preview'}
                        >
                            Preview
                        </RetroButton>
                        {paginationByTab[activeTab] && (
                            <span className="text-xs text-muted-foreground">Total: {paginationInfo.count} items</span>
                        )}
                    </div>
                    {paginationInfo.pages > 1 && (
                        <ControlGroup label="Pages">
                            <RetroButton size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} title="Previous page" aria-label="Previous page"><ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" /></RetroButton>
                            <span className="app-readout" aria-live="polite">Page {page} of {paginationInfo.pages}</span>
                            <RetroButton size="sm" onClick={() => setPage((p) => Math.min(paginationInfo.pages, p + 1))} disabled={page === paginationInfo.pages} title="Next page" aria-label="Next page"><ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /></RetroButton>
                        </ControlGroup>
                    )}
                </div>
            }
            hasPadding={false}
            isScrollable={previewMode === 'off'}
        >
            {previewMode === 'off' ? covers : (
                <ResizablePanelGroup direction={previewMode} className="h-full w-full">
                    <ResizablePanel defaultSize={50} minSize={20}>
                        <div className="shelf-split-pane scrollable-area">{covers}</div>
                    </ResizablePanel>
                    <ResizableHandle className="arena-preview-resize-handle" />
                    <ResizablePanel defaultSize={50} minSize={25}>
                        <div className="shelf-split-pane shelf-preview-pane scrollable-area">
                            {selected
                                ? <ShelfItemDetail key={selected.post_id} entry={selected} />
                                : <StateMessage>Select a cover to preview it</StateMessage>}
                        </div>
                    </ResizablePanel>
                </ResizablePanelGroup>
            )}
        </WindowLayout>
    );
};

export default ShelfApp;
