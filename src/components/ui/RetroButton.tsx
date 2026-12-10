import React from "react";
import { cn } from "@/lib/utils";
import { useGlassKit } from "@/lib/glassKit";
import { InGlassButtonGroup } from "@/components/ui/ControlGroup";

interface RetroButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    /** `sm` and `md` share one height (--control-height); `icon` is a square padded button. */
    size?: 'sm' | 'md' | 'icon';
    active?: boolean;
    variant?: 'default' | 'primary';
}

const LIST_ROLES = new Set(['tab', 'option', 'menuitem', 'menuitemradio', 'menuitemcheckbox', 'treeitem', 'row']);

export const RetroButton = React.forwardRef<HTMLButtonElement, RetroButtonProps>(
    ({ className, size = 'md', active, variant = 'default', ...props }, ref) => {
        // Glass: Liquid Glass UI's button (src/themes/glass/kit.tsx). Rows that only borrow the
        // button (a sidebar's tabs, a list's options) stay plain: the kit keeps glass for actions.
        const kit = useGlassKit();
        const grouped = React.useContext(InGlassButtonGroup);
        if (kit && grouped) return <kit.KitGroupItem className={className} size={size} active={active} variant={variant} {...props} />;
        if (kit && !(props.role && LIST_ROLES.has(props.role))) return <kit.KitButton ref={ref} className={className} size={size} active={active} variant={variant} {...props} />;
        return (
        <button
            ref={ref}
            className={cn(
                "retro-button flex items-center justify-center text-sm",
                size === 'icon' && "p-1",
                active && "bg-accent",
                variant === 'primary' && "font-bold",
                className
            )}
            data-active={active || undefined}
            data-variant={variant}
            {...props}
        />
        );
    }
);

RetroButton.displayName = "RetroButton";
