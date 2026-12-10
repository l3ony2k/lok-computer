import { toast as sonner } from 'sonner';

/**
 * lok's one way to raise a toast. Every theme draws them with sonner except Glass, whose kit
 * (src/themes/glass/kit.tsx) registers Liquid Glass UI's toaster as the backend while it is
 * mounted. Call sites keep sonner's shape; `controls.test.ts` rejects importing sonner elsewhere.
 */
export type ToastButton = { label: string; onClick: () => void };
export type ToastOptions = {
  id?: string | number;
  description?: string;
  duration?: number;
  action?: ToastButton;
  cancel?: ToastButton;
};
export type ToastKind = 'default' | 'success' | 'error' | 'loading';

export type ToastBackend = {
  show: (kind: ToastKind, title: string, options?: ToastOptions) => string | number;
  dismiss: (id?: string | number) => void;
};

const sonnerBackend: ToastBackend = {
  show: (kind, title, options) => (kind === 'default' ? sonner(title, options) : sonner[kind](title, options)),
  dismiss: (id) => { sonner.dismiss(id); },
};

let backend = sonnerBackend;

/** Glass's toaster takes over while it is mounted; pass null to hand toasts back to sonner. */
export function setToastBackend(next: ToastBackend | null) {
  backend = next ?? sonnerBackend;
}

const show = (kind: ToastKind) => (title: string, options?: ToastOptions) => backend.show(kind, title, options);

export const toast = Object.assign(show('default'), {
  success: show('success'),
  error: show('error'),
  loading: show('loading'),
  dismiss: (id?: string | number) => backend.dismiss(id),
});
