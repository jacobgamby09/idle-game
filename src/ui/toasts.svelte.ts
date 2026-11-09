// Korte beskeder nederst på skærmen. Højst tre ad gangen.
export interface Toast { id: number; html: string }

export const toasts = $state<Toast[]>([]);
let next = 1;

export function toast(html: string, ms = 3200) {
  const id = next++;
  toasts.push({ id, html });
  while (toasts.length > 3) toasts.shift();
  setTimeout(() => {
    const i = toasts.findIndex(t => t.id === id);
    if (i >= 0) toasts.splice(i, 1);
  }, ms);
}
