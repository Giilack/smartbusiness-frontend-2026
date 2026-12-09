import { Component, inject } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { ToastService, ToastType } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast',
  imports: [NgIcon],
  template: `
    <div class="toast-region" role="region" aria-label="Notificaciones">
      @for (t of toast.toasts(); track t.id) {
        <div class="toast" [class]="'toast--' + t.type" role="alert">
          <ng-icon class="ico" [name]="iconos[t.type]" aria-hidden="true" />
          <p>
            <strong>{{ t.type === 'success' ? 'Completado: ' : t.type === 'error' ? 'Error: ' : t.type === 'warning' ? 'Atención: ' : 'Información: ' }}</strong>
            {{ t.text }}
            @if (t.action; as a) {
              <button type="button" class="action" (click)="a.run(); toast.dismiss(t.id)">{{ a.label }}</button>
            }
          </p>
          <button type="button" class="close" (click)="toast.dismiss(t.id)" aria-label="Cerrar notificación">
            <ng-icon name="lucideX" aria-hidden="true" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toast-region {
      position: fixed;
      z-index: 1000;
      right: 1rem;
      bottom: 5rem;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
      max-width: min(92vw, 380px);
    }
    .toast {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: start;
      gap: 0.6rem;
      padding: 0.85rem 1rem;
      border-radius: var(--radius-sm);
      background: var(--c-surface);
      border: 1px solid var(--c-border);
      box-shadow: var(--shadow-lg);
      animation: toast-in 0.2s ease;
    }
    .toast p {
      font-size: 0.9rem;
      color: var(--c-text);
    }
    /* Cada tipo tiene su propia forma de ícono, no solo su color (daltonismo) */
    .ico {
      font-size: 1.15rem;
      margin-top: 0.05rem;
    }
    .toast--success .ico { color: var(--c-success); }
    .toast--error .ico { color: var(--c-danger); }
    .toast--warning .ico { color: var(--c-warning); }
    .toast--info .ico { color: var(--c-info); }
    .toast--success { border-left: 4px solid var(--c-success); }
    .toast--error { border-left: 4px solid var(--c-danger); }
    .toast--warning { border-left: 4px solid var(--c-warning); }
    .toast--info { border-left: 4px solid var(--c-info); }
    .action {
      margin-left: 0.4rem;
      border: 0;
      background: transparent;
      padding: 0;
      font-weight: 700;
      color: var(--c-primary);
      text-decoration: underline;
      cursor: pointer;
    }
    .close {
      display: inline-flex;
      border: 0;
      background: transparent;
      cursor: pointer;
      color: var(--c-text-faint);
      font-size: 0.9rem;
      padding: 0.2rem;
      border-radius: 4px;
    }
    .close:hover {
      color: var(--c-text);
      background: var(--c-surface-2);
    }
    @keyframes toast-in {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `,
})
export class Toast {
  protected readonly toast = inject(ToastService);
  protected readonly iconos: Record<ToastType, string> = {
    success: 'lucideCircleCheck',
    error: 'lucideCircleX',
    warning: 'lucideTriangleAlert',
    info: 'lucideInfo',
  };
}
