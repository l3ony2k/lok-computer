import { useEffect } from "react"
import { useTheme } from "@/hooks/useTheme"
import { useGlassKit, type GlassKit } from "@/lib/glassKit"
import { setToastBackend, type ToastButton, type ToastOptions } from "@/lib/toast"
import { Toaster as Sonner, toast as sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

/**
 * PROTOTYPE (glass-svg-dock): Glass's notifications on the SVG glass. sonner stacks and times
 * them; each is lok's own card over a glass layer, at the top right under the menu bar.
 */
function SvgToast({ kit, id, title, options }: { kit: GlassKit; id: string | number; title: string; options?: ToastOptions }) {
  const press = (button: ToastButton) => () => { button.onClick(); sonner.dismiss(id) }
  return (
    <div className="glass-svg-card glass-svg-toast" role="status">
      <kit.KitGlassBack />
      <div className="glass-svg-toast-text">
        <div className="glass-svg-toast-title">{title}</div>
        {options?.description && <div className="glass-svg-toast-description">{options.description}</div>}
      </div>
      {(options?.action || options?.cancel) && (
        <div className="glass-svg-toast-actions">
          {options.cancel && <button type="button" onClick={press(options.cancel)}>{options.cancel.label}</button>}
          {options.action && <button type="button" data-primary="" onClick={press(options.action)}>{options.action.label}</button>}
        </div>
      )}
    </div>
  )
}

function SvgToaster({ kit }: { kit: GlassKit }) {
  const { colorScheme } = useTheme()
  useEffect(() => {
    setToastBackend({
      show: (_kind, title, options) => sonner.custom(
        (id) => <SvgToast kit={kit} id={id} title={title} options={options} />,
        { id: options?.id, duration: options?.duration },
      ),
      dismiss: (id) => { sonner.dismiss(id) },
    })
    return () => setToastBackend(null)
  }, [kit])
  return <Sonner theme={colorScheme} position="top-right" offset={{ top: 40, right: 12 }} className="glass-svg-toaster" />
}

/**
 * Toast frame and type come from the `[data-sonner-toast]` rules in index.css, so every theme
 * restyles them. Glass draws the kit's glass toaster instead (raise toasts through src/lib/toast.ts).
 */
const Toaster = (props: ToasterProps) => {
  const { colorScheme } = useTheme()
  const kit = useGlassKit()
  if (kit?.svgSurfaces()) return <SvgToaster kit={kit} />
  if (kit) return <kit.KitToaster />
  return <Sonner theme={colorScheme} {...props} />
}

export { Toaster }
