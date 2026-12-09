import { Component, Service, effect, inject, signal } from '@angular/core';
import { DOCUMENT } from '@angular/common';

type ColorMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia';
const colorModes: readonly string[] = ['normal', 'protanopia', 'deuteranopia', 'tritanopia'];
interface Preferences { size: number; contrast: boolean; spacing: boolean; motion: boolean; links: boolean; colorMode: ColorMode; }
const defaults: Preferences = { size: 100, contrast: false, spacing: false, motion: false, links: false, colorMode: 'normal' };

@Service()
export class AccessibilityService {
  private readonly document = inject(DOCUMENT);
  readonly preferences = signal<Preferences>(this.read());

  constructor() {
    effect(() => {
      const p = this.preferences();
      const root = this.document.documentElement;
      root.style.fontSize = `${p.size}%`;
      root.toggleAttribute('data-high-contrast', p.contrast);
      root.toggleAttribute('data-reading-spacing', p.spacing);
      root.toggleAttribute('data-reduce-motion', p.motion);
      root.toggleAttribute('data-highlight-links', p.links);
      root.setAttribute('data-color-mode', p.colorMode);
      try { localStorage.setItem('sb_accessibility', JSON.stringify(p)); } catch { /* Sesión sin almacenamiento. */ }
    });
  }

  setSize(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);
    if ([100, 125, 150, 200].includes(size)) this.preferences.update(p => ({ ...p, size }));
  }

  setColorMode(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    if (colorModes.includes(value)) this.preferences.update(p => ({ ...p, colorMode: value as ColorMode }));
  }

  toggle(key: 'contrast' | 'spacing' | 'motion' | 'links', event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.preferences.update(p => ({ ...p, [key]: checked }));
  }

  reset(): void { this.preferences.set({ ...defaults }); }

  private read(): Preferences {
    try {
      const p: unknown = JSON.parse(localStorage.getItem('sb_accessibility') ?? 'null');
      if (p && typeof p === 'object') {
        return {
          size: 'size' in p && typeof p.size === 'number' && [100, 125, 150, 200].includes(p.size) ? p.size : 100,
          contrast: 'contrast' in p && p.contrast === true,
          spacing: 'spacing' in p && p.spacing === true,
          motion: 'motion' in p && p.motion === true,
          links: 'links' in p && p.links === true,
          colorMode: 'colorMode' in p && typeof p.colorMode === 'string' && colorModes.includes(p.colorMode)
            ? p.colorMode as ColorMode : 'normal',
        };
      }
    } catch { /* Se usan los valores predeterminados. */ }
    return { ...defaults };
  }
}

@Component({
  selector: 'app-accessibility',
  template: `
    <details class="accessibility" #panel (keydown.escape)="close(panel, trigger)">
      <summary #trigger aria-label="Opciones de accesibilidad"><span aria-hidden="true">⚙</span> Accesibilidad</summary>
      <section aria-label="Preferencias de accesibilidad" class="accessibility__panel">
        <h2>Adapta tu experiencia</h2>
        <p>Estas opciones se aplican a todas las pantallas y se guardan en este navegador.</p>
        <label for="accessible-size">Tamaño del texto</label>
        <select id="accessible-size" [value]="settings.preferences().size" (change)="settings.setSize($event)">
          <option value="100">Normal (100 %)</option><option value="125">Grande (125 %)</option>
          <option value="150">Muy grande (150 %)</option><option value="200">Máximo (200 %)</option>
        </select>
        <label for="accessible-colors">Colores para daltonismo</label>
        <select id="accessible-colors" aria-describedby="color-mode-help" [value]="settings.preferences().colorMode" (change)="settings.setColorMode($event)">
          <option value="normal">Paleta original</option>
          <option value="protanopia">Protanopía · alternativa rojo-verde</option>
          <option value="deuteranopia">Deuteranopía · alternativa rojo-verde</option>
          <option value="tritanopia">Tritanopía · alternativa azul-amarillo</option>
        </select>
        <p id="color-mode-help">Cambia los colores de botones y estados. Elige la paleta que mejor distingas. Las etiquetas de texto se mantienen. Alto contraste tiene prioridad sobre estas paletas.</p>
        <label><input type="checkbox" [checked]="settings.preferences().contrast" (change)="settings.toggle('contrast', $event)" /> Alto contraste</label>
        <label><input type="checkbox" [checked]="settings.preferences().spacing" (change)="settings.toggle('spacing', $event)" /> Más espacio para leer</label>
        <label><input type="checkbox" [checked]="settings.preferences().motion" (change)="settings.toggle('motion', $event)" /> Reducir animaciones</label>
        <label><input type="checkbox" [checked]="settings.preferences().links" (change)="settings.toggle('links', $event)" /> Subrayar enlaces</label>
        <p>Usa Tab para avanzar y Enter para activar. El zoom del navegador también está disponible.</p>
        <div class="accessibility__actions"><button type="button" class="btn btn--ghost" (click)="settings.reset()">Restablecer</button>
        <button type="button" class="btn" (click)="close(panel, trigger)">Cerrar</button></div>
      </section>
    </details>
  `,
  styles: `
    :host { position: fixed; bottom: max(12px, env(safe-area-inset-bottom)); right: 12px; z-index: 70; }
    summary { cursor: pointer; border: 1px solid var(--c-border); border-radius: 24px; background: var(--c-surface); color: var(--c-text); padding: 10px 16px; min-height: 44px; box-shadow: var(--shadow-md); font-weight: 600; font-size: .85rem; }
    .accessibility__panel { position: absolute; bottom: calc(100% + 10px); right: 0; width: min(350px, calc(100vw - 24px)); max-height: calc(100dvh - 100px); overflow-y: auto; padding: 1.25rem; border: 2px solid var(--c-border); border-radius: 16px; background: var(--c-surface); color: var(--c-text); box-shadow: var(--shadow-lg); }
    h2 { font-size: 1.15rem; margin-bottom: .5rem; }
    p { font-size: .85rem; color: var(--c-text-soft); margin: .5rem 0 1rem; line-height: 1.6; }
    label { display: flex; align-items: center; gap: .75rem; min-height: 44px; font-size: .9rem; cursor: pointer; }
    input { width: 20px; height: 20px; flex-shrink: 0; accent-color: var(--c-primary); }
    select { width: 100%; min-height: 44px; background: var(--c-surface); color: var(--c-text); border: 1px solid var(--c-border); border-radius: 8px; font: inherit; margin-bottom: .5rem; }
    .accessibility__actions { display: flex; flex-wrap: wrap; gap: .5rem; }
  `,
})
export class Accessibility {
  protected readonly settings = inject(AccessibilityService);
  protected close(panel: HTMLDetailsElement, trigger: HTMLElement): void { panel.open = false; trigger.focus(); }
}
