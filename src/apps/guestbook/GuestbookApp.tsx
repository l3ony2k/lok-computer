import React, { useEffect, useRef, useState } from 'react';
import { WindowLayout } from '@/components/window/WindowLayout';
import { StateMessage } from '@/components/ui/StateMessage';
import { RetroButton } from '@/components/ui/RetroButton';
import { LoadFailure } from '@/components/ui/LoadFailure';
import { APP_CONFIG } from '@/config/constants';

const MESSAGES_ID = 'guestbooks___guestbook-messages-container';

/** What the embed script is doing, read from the controls it adds after the message list. */
interface MessageLoadState {
  /** Fetching a page (or the script has not started yet). */
  loading: boolean;
  /** The last fetch failed; the script's button now retries. */
  failed: boolean;
  /** At least one message is on screen. */
  hasMessages: boolean;
  /** The script wrote its "no messages" line. */
  empty: boolean;
  /** Another page can be asked for. */
  hasMore: boolean;
}

const INITIAL_LOAD_STATE: MessageLoadState = { loading: true, failed: false, hasMessages: false, empty: false, hasMore: false };

function readLoadState(pane: HTMLElement): MessageLoadState {
  const more = pane.querySelector<HTMLButtonElement>('#guestbooks___load-more');
  const status = pane.querySelector('#guestbooks___message-load-status')?.textContent?.trim() ?? '';
  const list = pane.querySelector(`#${MESSAGES_ID}`);
  if (!more) return INITIAL_LOAD_STATE;
  const loading = more.disabled;
  return {
    loading,
    // The script clears its status line on success and leaves its error there.
    failed: !loading && status !== '',
    hasMessages: Boolean(list?.querySelector(':scope > div')),
    empty: Boolean(list?.querySelector(':scope > p')),
    hasMore: !more.hidden,
  };
}

/**
 * The embed script adds its own status line and "Load more" button as bare,
 * unstyled elements. They stay in the page, hidden (the script watches its
 * button to load the next page on scroll), and this draws their state with
 * the shared components so every theme styles it.
 */
const MessageLoadControls: React.FC<{ paneRef: React.RefObject<HTMLDivElement | null> }> = ({ paneRef }) => {
  const [state, setState] = useState(INITIAL_LOAD_STATE);

  useEffect(() => {
    const pane = paneRef.current;
    if (!pane) return;
    const update = () => {
      const next = readLoadState(pane);
      setState((prev) => (
        prev.loading === next.loading && prev.failed === next.failed && prev.hasMessages === next.hasMessages &&
        prev.empty === next.empty && prev.hasMore === next.hasMore ? prev : next
      ));
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(pane, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'hidden'] });
    return () => observer.disconnect();
  }, [paneRef]);

  const loadMore = () => paneRef.current?.querySelector<HTMLButtonElement>('#guestbooks___load-more')?.click();

  if (state.failed) {
    return <LoadFailure error={null} what={state.hasMessages ? 'more messages' : 'the messages'} onRetry={loadMore} />;
  }
  if (state.loading) {
    return <StateMessage minHeight={state.hasMessages ? 'h-12' : 'h-24'}>Loading messages...</StateMessage>;
  }
  if (state.hasMore) {
    return (
      <div className="guestbook-load-more">
        <RetroButton onClick={loadMore}>Load more messages</RetroButton>
      </div>
    );
  }
  return null;
};

export const GuestbookApp: React.FC = () => {
  const messagesPaneRef = useRef<HTMLDivElement>(null);
  const [scriptFailed, setScriptFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    console.log('[App:Guestbook] Loading script...');

    // Create and load the guestbook script
    const script = document.createElement('script');
    script.src = APP_CONFIG.GUESTBOOK_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      console.log('[App:Guestbook] Script loaded');
    };
    script.onerror = () => {
      console.error('[App:Guestbook] Failed to load script');
      setScriptFailed(true);
    };

    // Add script to document head
    document.head.appendChild(script);

    return () => {
      console.log('[App:Guestbook] Cleanup');
      // Clean up the script when component unmounts
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, [attempt]);

  return (
    <WindowLayout
      className="guestbook-window-layout"
      hasPadding={false}
      isScrollable={false}
      footer={
        <div className="app-footer-row justify-end">
          <span id="guestbooks___guestbook-made-with" className="text-xs text-muted-foreground select-none">
            Lovingly made with <a target="_blank" rel="noopener noreferrer" href={APP_CONFIG.GUESTBOOK_URL} className="underline hover:opacity-80">Guestbooks</a>
          </span>
        </div>
      }
    >
      <div className="guestbook-layout">
        <section className="guestbook-composer-pane scrollable-area" aria-label="Sign the guestbook">
          <div className="guestbook-pane-inner">
            <div id="guestbooks___guestbook-form-container">
              <form id="guestbooks___guestbook-form" action={APP_CONFIG.GUESTBOOK_SUBMIT_URL} method="post" className="space-y-3">
                <div className="guestbooks___input-container">
                  <input
                    placeholder="Name"
                    type="text"
                    id="name"
                    name="name"
                    required
                    className="search-input w-full"
                  />
                </div>
                <div className="guestbooks___input-container">
                  <input
                    placeholder="Website (optional)"
                    type="url"
                    id="website"
                    name="website"
                    className="search-input w-full"
                  />
                </div>
                <div id="guestbooks___challenge-answer-container"></div>
                <div className="guestbooks___input-container">
                  <textarea
                    placeholder="Message (plain text only)..."
                    id="text"
                    name="text"
                    className="search-input guestbook-message-input w-full"
                    required
                  ></textarea>
                </div>
                <RetroButton type="submit" variant="primary">Submit</RetroButton>
                <div id="guestbooks___error-message" className="text-sm text-destructive"></div>
              </form>
            </div>
          </div>
        </section>

        <section className="guestbook-messages-pane scrollable-area" aria-label="Guestbook messages">
          <div className="guestbook-pane-inner" ref={messagesPaneRef}>
            {/* The script owns this list's children; React never puts any there. */}
            <div id={MESSAGES_ID}></div>
            {scriptFailed ? (
              <LoadFailure
                error={null}
                what="the guestbook"
                onRetry={() => { setScriptFailed(false); setAttempt((n) => n + 1); }}
              />
            ) : (
              <MessageLoadControls paneRef={messagesPaneRef} />
            )}
          </div>
        </section>
      </div>
    </WindowLayout>
  );
};

export default GuestbookApp; 
