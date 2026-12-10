/* eslint-disable react-refresh/only-export-components -- the group and the context its buttons read share one module */
import { createContext, type ReactNode } from 'react';
import { useGlassKit } from '@/lib/glassKit';
import { cn } from '@/lib/utils';

/** True inside a ControlGroup that the Glass theme draws as one body: its RetroButtons are the group's items. */
export const InGlassButtonGroup = createContext(false);

interface ControlGroupProps {
  children: ReactNode;
  /** The group's accessible name. */
  label?: string;
  className?: string;
}

/**
 * Related actions side by side (transport, zoom, back and forward): `.app-control-group`,
 * which each theme draws as joined buttons. Glass draws it as Liquid Glass UI's button group,
 * one body of glass the buttons share (separate glass buttons closer than 6 px would melt into
 * each other). Build button groups with this, never by hand (controls.test.ts).
 */
export const ControlGroup = ({ children, label, className }: ControlGroupProps) => {
  const kit = useGlassKit();
  if (kit) {
    return (
      <kit.KitButtonGroup label={label} className={className}>
        <InGlassButtonGroup.Provider value>{children}</InGlassButtonGroup.Provider>
      </kit.KitButtonGroup>
    );
  }
  return (
    <div className={cn('app-control-group', className)} role="group" aria-label={label}>
      {children}
    </div>
  );
};
