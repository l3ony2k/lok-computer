import React from 'react';
import { WindowLayout } from '@/components/window/WindowLayout';
import { StateMessage } from '@/components/ui/StateMessage';
import { ShelfItemDetail } from './ShelfItemDetail';
import type { ShelfItem } from './shelfItem';
import './shelf.css';

interface ShelfItemAppProps {
    /** The shelf entry this window shows; it is saved with the window, so a restore needs no fetch. */
    entry?: ShelfItem;
}

/** One shelf entry in its own window: a double-click on a cover in the Shelf opens it. */
export const ShelfItemApp: React.FC<ShelfItemAppProps> = ({ entry }) => (
    <WindowLayout>
        {entry
            ? <ShelfItemDetail entry={entry} />
            : <StateMessage minHeight="h-48">Open an item from the Shelf to see it here.</StateMessage>}
    </WindowLayout>
);

export default ShelfItemApp;
