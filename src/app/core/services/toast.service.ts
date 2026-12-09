import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastAction {
  label: string;
  run: () => void;
}

export interface Toast {
  id: number;
  type: ToastType;
  text: string;
  /** Acción opcional junto al mensaje, p. ej. "Deshacer" (Nielsen #3). */
  action?: ToastAction;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private seq = 0;
  readonly toasts = signal<Toast[]>([]);

  success(text: string, action?: ToastAction) {
    this.push('success', text, action);
  }
  error(text: string) {
    this.push('error', text);
  }
  info(text: string, action?: ToastAction) {
    this.push('info', text, action);
  }
  warning(text: string) {
    this.push('warning', text);
  }

  dismiss(id: number) {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private push(type: ToastType, text: string, action?: ToastAction) {
    const id = ++this.seq;
    this.toasts.update((list) => [...list, { id, type, text, action }]);
    // Con "Avisos visuales reforzados" (panel de accesibilidad) la notificación
    // queda hasta que el usuario la cierra: quien no oye depende solo de la
    // vista y puede no estar mirando la pantalla en ese momento (WCAG 2.2.1).
    if (document.documentElement.hasAttribute('data-visual-alerts')) {
      return;
    }
    // Con acción se deja más tiempo para que el usuario alcance a usarla
    setTimeout(() => this.dismiss(id), type === 'error' || action ? 8000 : 5000);
  }
}
