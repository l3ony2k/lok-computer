import * as React from "react"
import * as HoverCardPrimitive from "@radix-ui/react-hover-card"

import { cn } from "@/lib/utils"
import { getOverlayRoot } from "@/lib/overlayRoot"

const HoverCard = HoverCardPrimitive.Root

const HoverCardTrigger = HoverCardPrimitive.Trigger

const HoverCardContent = React.forwardRef<
  React.ElementRef<typeof HoverCardPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Content>
>(({ className, align = "center", sideOffset = 4, collisionPadding = 8, side, ...props }, ref) => {
  // In the overlay root, like menus: inside the window its scrolling pane cut the card off.
  // Palm's framed desktop is the root there, and the card must stay inside the frame.
  const root = getOverlayRoot()
  // Too narrow for a card beside its item (a phone, Palm's frame): it opens below, where it can
  // slide sideways to stay on screen.
  const narrow = root.getBoundingClientRect().width < 640
  return (
  <HoverCardPrimitive.Portal container={root}>
    <HoverCardPrimitive.Content
      ref={ref}
      align={align}
      side={narrow ? "bottom" : side}
      sideOffset={sideOffset}
      collisionPadding={collisionPadding}
      collisionBoundary={root === document.body ? undefined : root}
      className={cn(
        "menu-surface hover-card z-[var(--z-menu)] w-64 p-4 text-popover-foreground outline-none",
        className
      )}
      {...props}
    />
  </HoverCardPrimitive.Portal>
  )
})
HoverCardContent.displayName = HoverCardPrimitive.Content.displayName

export { HoverCard, HoverCardTrigger, HoverCardContent }
