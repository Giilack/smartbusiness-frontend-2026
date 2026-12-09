import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toast } from './shared/components/toast/toast';
import { ConfirmDialog } from './shared/components/confirm-dialog/confirm-dialog';
import { ThemeService } from './core/services/theme.service';
import { Accessibility } from './shared/components/accessibility/accessibility';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Toast, ConfirmDialog, Accessibility],
  template: `
    <router-outlet />
    <app-toast />
    <app-confirm-dialog />
    <app-accessibility />
  `,
  styles: `
    :host {
      display: block;
      min-height: 100dvh;
    }
  `,
})
export class App {
  // Aplica el tema (claro / oscuro) desde el arranque
  private readonly tema = inject(ThemeService);
}
