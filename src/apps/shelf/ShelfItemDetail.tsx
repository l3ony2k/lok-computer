import React from 'react';
import { RetroButton } from '@/components/ui/RetroButton';
import { useApplicationLauncher } from '@/hooks/useApplicationLauncher';
import { renderMarkdown } from '@/apps/notepad/markdown';
import { ShelfCategoryIcon } from './categoryIcons';
import { useShelfReviews } from './reviews';
import { formatShelfDate, getCategoryLabel, getExternalLinks, type ShelfItem } from './shelfItem';

// A blurb longer than this is folded to a few lines behind a More button.
const BRIEF_FOLD = 180;

/**
 * One shelf entry, for the Shelf's preview pane and for its own window. The work comes first
 * (cover, title, kind, public score, blurb, links); lok's part follows under a rule: the rating,
 * the short note, and the long review when there is one.
 */
export const ShelfItemDetail: React.FC<{ entry: ShelfItem }> = ({ entry }) => {
    const openApplication = useApplicationLauncher();
    const reviews = useShelfReviews();
    const [briefOpen, setBriefOpen] = React.useState(false);
    const { item } = entry;
    const review = reviews.data?.[item.uuid];
    const hasTake = Boolean(entry.rating_grade || entry.comment_text || review);

    return (
        <div className="shelf-item-pane">
            <article className="shelf-item">
                <header className="shelf-item-about">
                    {item.cover_image_url ? (
                        <button
                            type="button"
                            className="shelf-item-cover"
                            title="Open the cover"
                            onClick={() => openApplication('ImageViewer', {
                                title: item.display_title,
                                width: 600,
                                height: 800,
                                props: { imageUrl: item.cover_image_url },
                            })}
                        >
                            <img src={item.cover_image_url} alt={`Cover of ${item.display_title}`} />
                        </button>
                    ) : (
                        <div className="shelf-item-cover shelf-cover-placeholder">
                            <ShelfCategoryIcon category={item.category} size={36} />
                        </div>
                    )}
                    <div className="shelf-item-facts">
                        <h2 className="shelf-item-title font-bold">{item.display_title}</h2>
                        <p className="shelf-card-kind text-xs text-muted-foreground">
                            <ShelfCategoryIcon category={item.category} />
                            <span>{getCategoryLabel(item.category)}</span>
                        </p>
                        {item.rating && (
                            <p className="text-xs">
                                <span className="text-yellow-500">★</span> {item.rating.toFixed(1)}
                                <span className="text-muted-foreground ml-1">({item.rating_count} on NeoDB)</span>
                            </p>
                        )}
                        {item.brief && (
                            <>
                                <p className="shelf-item-brief text-xs text-muted-foreground" data-open={briefOpen || undefined}>{item.brief}</p>
                                {item.brief.length > BRIEF_FOLD && (
                                    <button type="button" className="shelf-item-more text-xs" aria-expanded={briefOpen} onClick={() => setBriefOpen((open) => !open)}>
                                        {briefOpen ? 'Less' : 'More'}
                                    </button>
                                )}
                            </>
                        )}
                        <div className="flex flex-wrap gap-1">
                            {getExternalLinks(item).map((link) => (
                                <RetroButton key={link.label} size="sm" className="text-xs" onClick={() => window.open(link.url, '_blank')}>
                                    {link.label}
                                </RetroButton>
                            ))}
                        </div>
                    </div>
                </header>

                <section className="shelf-item-mine" aria-label="lok's take">
                    <h3 className="shelf-item-mine-head text-xs">
                        <span className="font-bold">
                            {entry.rating_grade ? `My rating: ${entry.rating_grade}/10` : 'My notes'}
                        </span>
                        <span className="text-muted-foreground">Added {formatShelfDate(entry.created_time)}</span>
                    </h3>
                    {entry.comment_text && <p className="shelf-item-comment text-sm">{entry.comment_text}</p>}
                    {review && (
                        <div className="shelf-item-review">
                            {review.title && <h4 className="font-bold text-sm">{review.title}</h4>}
                            <div className="shelf-review-body text-sm" dangerouslySetInnerHTML={{ __html: renderMarkdown(review.body) }} />
                        </div>
                    )}
                    {!hasTake && (
                        <p className="text-xs text-muted-foreground">
                            {reviews.isLoading ? 'Looking for a review…' : 'No rating or note yet.'}
                        </p>
                    )}
                </section>
            </article>
        </div>
    );
};
