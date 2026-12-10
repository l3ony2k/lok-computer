import type { CSSProperties } from 'react';
import { useGlassKit } from '@/lib/glassKit';

interface RangeInputProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  /** The accessible name, when no <label> around the input gives one. */
  'aria-label'?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * A slider for a setting: a native range input, which every theme skins. Glass draws Liquid
 * Glass UI's RangeSlider, a small pill that opens into a lens while held. Build setting
 * sliders with this, never with a bare range input (controls.test.ts); a seek bar that shows
 * more than its value (Media's buffering) stays a native input.
 */
export const RangeInput = ({ value, onChange, min = 0, max = 100, step = 1, disabled, className, style, 'aria-label': ariaLabel }: RangeInputProps) => {
  const kit = useGlassKit();
  if (kit) return <kit.KitRange value={value} onChange={onChange} min={min} max={max} step={step} disabled={disabled} className={className} label={ariaLabel} />;
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      disabled={disabled}
      aria-label={ariaLabel}
      className={className}
      style={style}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  );
};
