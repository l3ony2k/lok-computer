import { useTheme } from "@/hooks/useTheme"
import { useGlassKit } from "@/lib/glassKit"
import { Toaster as Sonner } from "sonner"

type ToasterProps = React.ComponentProps<typeof Sonner>

/**
 * Toast frame and type come from the `[data-sonner-toast]` rules in index.css, so every theme
 * restyles them. Glass draws the kit's glass toaster instead (raise toasts through src/lib/toast.ts).
 */
const Toaster = (props: ToasterProps) => {
  const { colorScheme } = useTheme()
  const kit = useGlassKit()
  if (kit) return <kit.KitToaster />
  return <Sonner theme={colorScheme} {...props} />
}

export { Toaster }
