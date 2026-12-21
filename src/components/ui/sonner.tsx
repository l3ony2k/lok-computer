import { useEffect } from "react"
import { useTheme } from "@/hooks/useTheme"
import { useGlassKit, type GlassKit } from "@/lib/glassKit"
import { setToastBackend, type ToastButton, type ToastOptions } from "@/lib/toast"
import { Toaster as Sonner, toast as sonner } from "sonner"
import lokIcon from "@/assets/icons/lok-computer.png"

type ToasterProps = React.ComponentProps<typeof Sonner>

/**
 * Glass's notifications, a Mac's: the system's icon, a title over up to three lines of text, the
 * actions at the right, and a close mark at the corner while the pointer is over the card. sonner
 * stacks and times them; each is lok's own card over a glass layer, top right under the menu bar.
 */
function GlassToast({ kit, id, title, options }: { kit: GlassKit; id: string | number; title: string; options?: ToastOptions }) {
  const press = (button: ToastButton) => () => { button.onClick(); sonner.dismiss(id) }
  return (
    <div className="glass-svg-card glass-svg-toast" role="status">
      <kit.KitGlassBack />
      <button type="button" className="glass-svg-toast-close" aria-label="Dismiss" onClick={() => sonner.dismiss(id)}>
        <svg viewBox="0 0 10 10" width="8" height="8" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
      </button>
      <img className="glass-svg-toast-icon" src={lokIcon} alt="" width={32} height={32} draggable={false} />
      <div className="glass-svg-toast-text">
        <div className="glass-svg-toast-title">{title}</div>
        {options?.description && <div className="glass-svg-toast-description">{options.description}</div>}
      </div>
      {(options?.action || options?.cancel) && (
        <div className="glass-svg-toast-actions">
          {options.action && <button type="button" data-primary="" onClick={press(options.action)}>{options.action.label}</button>}
          {options.cancel && <button type="button" onClick={press(options.cancel)}>{options.cancel.label}</button>}
        </div>
      )}
    </div>
  )
}

function GlassToasts({ kit }: { kit: GlassKit }) {
  const { colorScheme } = useTheme()
  useEffect(() => {
    setToastBackend({
      show: (_kind, title, options) => sonner.custom(
        (id) => <GlassToast kit={kit} id={id} title={title} options={options} />,
        { id: options?.id, duration: options?.duration },
      ),
      dismiss: (id) => { sonner.dismiss(id) },
    })
    return () => setToastBackend(null)
  }, [kit])
  return <Sonner theme={colorScheme} position="top-right" offset={{ top: 40, right: 12 }} mobileOffset={{ top: 40, left: 12, right: 12 }} className="glass-svg-toaster" expand visibleToasts={4} gap={8} />
}

/**
 * Toast frame and type come from the `[data-sonner-toast]` rules in index.css, so every theme
 * restyles them. Glass draws its own card on its live glass instead (raise toasts through src/lib/toast.ts).
 */
const Toaster = (props: ToasterProps) => {
  const { colorScheme } = useTheme()
  const kit = useGlassKit()
  if (kit) return <GlassToasts kit={kit} />
  return <Sonner theme={colorScheme} {...props} />
}

export { Toaster }
