import { useSyncExternalStore } from 'react';
import { uid } from '../utils/id';

export interface Toast {
  id: string;
  message: string;
  kind: 'success' | 'error' | 'info';
}

type Listener = () => void;

let toasts: Toast[] = [];
const listeners = new Set<Listener>();

function emit(): void {
  listeners.forEach((fn) => fn());
}

export function showToast(message: string, kind: Toast['kind'] = 'success'): void {
  const toast: Toast = { id: uid(), message, kind };
  toasts = [...toasts, toast];
  emit();
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== toast.id);
    emit();
  }, 3500);
}

export function dismissToast(id: string): void {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => toasts,
  );
}
