import type { ReactNode } from 'react';
import { useGlassKit } from '@/lib/glassKit';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** The setting's words, beside the control. */
  children: ReactNode;
  /** `switch` for a setting that is on or off (the default); `checkbox` for one of several picks. */
  kind?: 'switch' | 'checkbox';
  disabled?: boolean;
  /** Classes of the row (the <label>). */
  className?: string;
}

/**
 * A labelled on/off control: a native checkbox inside its <label>, which every theme skins.
 * Glass draws Liquid Glass UI's Switch (a knob that swells into a lens as it crosses) or its
 * Checkbox (the box under a cap of clear glass), with the words on the row's leading edge and
 * the control on its trailing edge, as macOS Settings does. Build toggles with this, never
 * with a bare checkbox (controls.test.ts).
 */
export const Toggle = ({ checked, onChange, children, kind = 'switch', disabled, className }: ToggleProps) => {
  const kit = useGlassKit();
  if (kit) return <kit.KitToggle checked={checked} onChange={onChange} kind={kind} disabled={disabled} className={className}>{children}</kit.KitToggle>;
  return (
    <label className={className}>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      {children}
    </label>
  );
};
