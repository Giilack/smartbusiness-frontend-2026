import { Component, ElementRef, Service, effect, inject, signal, viewChild } from '@angular/core';
import { DOCUMENT } from '@angular/common';

type ColorMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia';
const colorModes: readonly string[] = ['normal', 'protanopia', 'deuteranopia', 'tritanopia'];
const sizes: readonly number[] = [100, 125, 150, 200];

type Toggle = 'contrast' | 'spacing' | 'motion' | 'links' | 'strongFocus' | 'visualAlerts' | 'readAloud';
const toggles: readonly Toggle[] = ['contrast', 'spacing', 'motion', 'links', 'strongFocus', 'visualAlerts', 'readAloud'];

interface Preferences {
  size: number;
  contrast: boolean;
  spacing: boolean;
  motion: boolean;
  links: boolean;
  /** Visión baja: anillo de foco grueso de dos colores. */
  strongFocus: boolean;
  /** Discapacidad auditiva: notificaciones que no desaparecen solas y destellan. */
  visualAlerts: boolean;
  /** Visión baja o ceguera: Sabi lee en voz alta cada respuesta nueva. */
  readAloud: boolean;
  colorMode: ColorMode;
}

const defaults: Preferences = {
  size: 100, contrast: false, spacing: false, motion: false, links: false,
  strongFocus: false, visualAlerts: false, readAloud: false, colorMode: 'normal',
};

const STORAGE_KEY = 'sb_accessibility';

@Service()
export class AccessibilityService {
  private readonly document = inject(DOCUMENT);
  readonly preferences = signal<Preferences>(this.read());

  constructor() {
    effect(() => {
      const p = this.preferences();
      const root = this.document.documentElement;
      root.style.fontSize = `${p.size}%`;
      root.setAttribute('data-text-size', String(p.size));
      root.toggleAttribute('data-high-contrast', p.contrast);
      root.toggleAttribute('data-reading-spacing', p.spacing);
      root.toggleAttribute('data-reduce-motion', p.motion);
      root.toggleAttribute('data-highlight-links', p.links);
      root.toggleAttribute('data-strong-focus', p.strongFocus);
      root.toggleAttribute('data-visual-alerts', p.visualAlerts);
      root.setAttribute('data-color-mode', p.colorMode);
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch { /* Sesión sin almacenamiento. */ }
    });
  }

  setSize(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);
    if (sizes.includes(size)) this.preferences.update(p => ({ ...p, size }));
  }

  setColorMode(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (colorModes.includes(value)) this.preferences.update(p => ({ ...p, colorMode: value as ColorMode }));
  }

  toggle(key: Toggle, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.preferences.update(p => ({ ...p, [key]: checked }));
  }

  reset(): void { this.preferences.set({ ...defaults }); }

  private read(): Preferences {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
      if (raw && typeof raw === 'object') {
        const p = raw as Record<string, unknown>;
        const result: Preferences = { ...defaults };
        if (typeof p['size'] === 'number' && sizes.includes(p['size'])) result.size = p['size'];
        if (typeof p['colorMode'] === 'string' && colorModes.includes(p['colorMode'])) {
          result.colorMode = p['colorMode'] as ColorMode;
        }
        for (const k of toggles) result[k] = p[k] === true;
        return result;
      }
    } catch { /* Se usan los valores predeterminados. */ }
    return { ...defaults };
  }
}

@Component({
  selector: 'app-accessibility',
  host: { '(document:keydown)': 'onKeydown($event)' },
  template: `
    <details class="accessibility" #panel (keydown.escape)="close()">
      <summary #trigger aria-keyshortcuts="Alt+0">
        <span aria-hidden="true">⚙</span> Accesibilidad
      </summary>
      <section aria-labelledby="a11y-title" class="accessibility__panel">
        <h2 id="a11y-title">Adapta tu experiencia</h2>
        <p>Se aplican a todas las pantallas y se guardan en este navegador. Abre este panel desde cualquier lugar con <kbd>Alt</kbd> + <kbd>0</kbd>.</p>

        <fieldset>
          <legend>Visión baja</legend>
          <label for="accessible-size" class="block">Tamaño del texto</label>
          <select id="accessible-size" #first [value]="settings.preferences().size" (change)="settings.setSize($event)">
            <option value="100">Normal (100 %)</option><option value="125">Grande (125 %)</option>
            <option value="150">Muy grande (150 %)</option><option value="200">Máximo (200 %)</option>
          </select>
          <label><input type="checkbox" [checked]="settings.preferences().contrast" (change)="settings.toggle('contrast', $event)" /> Alto contraste</label>
          <label><input type="checkbox" [checked]="settings.preferences().strongFocus" (change)="settings.toggle('strongFocus', $event)" aria-describedby="help-focus" /> Foco reforzado</label>
          <small id="help-focus">Marca con un borde negro y amarillo el elemento activo al usar Tab.</small>
          <label><input type="checkbox" [checked]="settings.preferences().readAloud" (change)="settings.toggle('readAloud', $event)" aria-describedby="help-read" /> Sabi lee sus respuestas en voz alta</label>
          <small id="help-read">Usa la voz del navegador. El texto sigue visible en pantalla.</small>
        </fieldset>

        <fieldset>
          <legend>Daltonismo</legend>
          <label for="accessible-colors" class="block">Paleta de colores</label>
          <select id="accessible-colors" aria-describedby="color-mode-help" [value]="settings.preferences().colorMode" (change)="settings.setColorMode($event)">
            <option value="normal">Paleta original</option>
            <option value="protanopia">Protanopía · alternativa rojo-verde</option>
            <option value="deuteranopia">Deuteranopía · alternativa rojo-verde</option>
            <option value="tritanopia">Tritanopía · alternativa azul-amarillo</option>
          </select>
          <small id="color-mode-help">Cambia los colores de botones y estados. Todos los estados llevan además ícono y texto. Alto contraste tiene prioridad.</small>
        </fieldset>

        <fieldset>
          <legend>Audición</legend>
          <label><input type="checkbox" [checked]="settings.preferences().visualAlerts" (change)="settings.toggle('visualAlerts', $event)" aria-describedby="help-alerts" /> Avisos visuales reforzados</label>
          <small id="help-alerts">Las notificaciones son más grandes, destellan al llegar y no se cierran solas. SmartBusiness no usa sonidos: todo aviso es visual y escrito.</small>
        </fieldset>

        <fieldset>
          <legend>Lectura y movimiento</legend>
          <label><input type="checkbox" [checked]="settings.preferences().spacing" (change)="settings.toggle('spacing', $event)" /> Más espacio para leer</label>
          <label><input type="checkbox" [checked]="settings.preferences().links" (change)="settings.toggle('links', $event)" /> Subrayar todos los enlaces</label>
          <label><input type="checkbox" [checked]="settings.preferences().motion" (change)="settings.toggle('motion', $event)" /> Reducir animaciones</label>
        </fieldset>

        <div class="accessibility__actions">
          <button type="button" class="btn btn--ghost" (click)="settings.reset()">Restablecer</button>
          <button type="button" class="btn" (click)="close()">Cerrar</button>
        </div>
      </section>
    </details>
  `,
  styles: `
    :host { position: fixed; bottom: max(12px, env(safe-area-inset-bottom)); right: 12px; z-index: 70; }
    summary { cursor: pointer; border: 1px solid var(--c-border); border-radius: 24px; background: var(--c-surface); color: var(--c-text); padding: 10px 16px; min-height: 44px; display: flex; align-items: center; gap: .4rem; box-shadow: var(--shadow-md); font-weight: 600; font-size: .85rem; }
    .accessibility__panel { position: absolute; bottom: calc(100% + 10px); right: 0; width: min(360px, calc(100vw - 24px)); max-height: calc(100dvh - 100px); overflow-y: auto; padding: 1.25rem; border: 2px solid var(--c-border); border-radius: 16px; background: var(--c-surface); color: var(--c-text); box-shadow: var(--shadow-lg); }
    h2 { font-size: 1.15rem; margin-bottom: .5rem; }
    p, small { font-size: .85rem; color: var(--c-text-soft); line-height: 1.5; }
    p { margin: .25rem 0 .75rem; }
    small { display: block; margin: -.35rem 0 .5rem 2rem; }
    fieldset { border: 1px solid var(--c-border); border-radius: 12px; padding: .5rem .85rem .6rem; margin: 0 0 .75rem; }
    legend { font-weight: 700; font-size: .9rem; padding: 0 .35rem; }
    label { display: flex; align-items: center; gap: .75rem; min-height: 44px; font-size: .9rem; cursor: pointer; }
    label.block { min-height: auto; margin-top: .35rem; font-weight: 600; }
    input { width: 20px; height: 20px; flex-shrink: 0; accent-color: var(--c-primary); }
    select { width: 100%; min-height: 44px; background: var(--c-surface); color: var(--c-text); border: 1px solid var(--c-border); border-radius: 8px; font: inherit; margin: .35rem 0 .5rem; }
    kbd { font: inherit; font-weight: 700; border: 1px solid var(--c-border); border-radius: 4px; padding: 0 .3rem; }
    .accessibility__actions { display: flex; flex-wrap: wrap; gap: .5rem; }
  `,
})
export class Accessibility {
  protected readonly settings = inject(AccessibilityService);
  private readonly panel = viewChild.required<ElementRef<HTMLDetailsElement>>('panel');
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  private readonly first = viewChild.required<ElementRef<HTMLSelectElement>>('first');

  protected close(): void {
    this.panel().nativeElement.open = false;
    this.trigger().nativeElement.focus();
  }

  /** Alt + 0 abre el panel desde cualquier pantalla y enfoca la primera opción. */
  protected onKeydown(ev: KeyboardEvent): void {
    if (ev.altKey && !ev.ctrlKey && !ev.metaKey && ev.code === 'Digit0') {
      ev.preventDefault();
      this.panel().nativeElement.open = true;
      queueMicrotask(() => this.first().nativeElement.focus());
    }
  }
}
