import { Component, input } from '@angular/core';

@Component({
  selector: 'app-sabi-avatar',
  host: { '[class.is-thinking]': 'thinking()', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 120 120" fill="none" focusable="false" aria-hidden="true">
      <circle cx="60" cy="60" r="58" fill="#ECEEFF" />
      <path d="M15 76h7m-3-4v8M99 25h8m-4-4v8" stroke="#A6ACEF" stroke-width="2" stroke-linecap="round" />
      <ellipse cx="61" cy="110" rx="34" ry="4" fill="#D3D6F5" />
      <!-- Antena de inteligencia: un pequeño destello de datos. -->
      <path d="M60 24V16" stroke="#4F52D6" stroke-width="4" />
      <path d="m60 5 3 5 5 3-5 3-3 5-3-5-5-3 5-3Z" fill="#12B76A" />
      <!-- Cabeza y visor, reconocibles incluso en el avatar pequeño. -->
      <rect x="21" y="39" width="9" height="19" rx="4" fill="#797DE7" />
      <rect x="90" y="39" width="9" height="19" rx="4" fill="#797DE7" />
      <rect x="27" y="23" width="66" height="49" rx="18" fill="#4F52D6" />
      <path d="M42 28h34" stroke="#9297F1" stroke-width="3" stroke-linecap="round" />
      <rect x="33" y="33" width="54" height="31" rx="12" fill="#202650" />
      <g class="sabi-eyes" stroke="#A3FFE0" stroke-width="5" stroke-linecap="round">
        <path d="M43 45v5M76 45v5" />
      </g>
      <path d="M54 55q6 5 12 0" stroke="#A3FFE0" stroke-width="2.5" stroke-linecap="round" />
      <!-- Traje ejecutivo con solapas y corbata esmeralda. -->
      <rect x="54" y="70" width="12" height="7" rx="3" fill="#797DE7" />
      <path d="M42 75h36q10 0 12 14l2 16H28l2-16q2-14 12-14Z" fill="#393CA2" />
      <path d="m48 75 12 7 12-7-5 27H53Z" fill="#F8FAFF" />
      <path d="m46 75 10 27-16-14 5-4-5-4ZM74 75l-10 27 16-14-5-4 5-4Z" fill="#656AE0" />
      <path d="m56 82 4-3 4 3-2 5h-4ZM58 88h4l2 11-4 4-4-4Z" fill="#12B76A" />
      <!-- Insignia S de SmartBusiness. -->
      <rect x="73" y="88" width="11" height="11" rx="3" fill="#202650" />
      <path d="M80 91h-3v2h3v3h-4" stroke="#A3FFE0" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
      <path d="M43 105v4m34-4v4" stroke="#202650" stroke-width="6" stroke-linecap="round" />
      <!-- Una tablet con crecimiento: decisiones con datos. -->
      <g class="sabi-tablet">
        <rect x="9" y="82" width="28" height="23" rx="5" fill="#202650" stroke="#8E95ED" stroke-width="2" />
        <path d="M15 98v-4m6 4v-7m6 7V88" stroke="#A3FFE0" stroke-width="3" stroke-linecap="round" />
        <circle cx="36" cy="94" r="4" fill="#797DE7" />
      </g>
    </svg>
  `,
  styles: `
    :host { display: inline-flex; width: 42px; height: 42px; flex: 0 0 auto; }
    svg { width: 100%; height: 100%; overflow: visible; }
    :host(.is-thinking) svg { animation: sabi-think 1.8s ease-in-out infinite; }
    @keyframes sabi-think { 50% { transform: translateY(-3px) rotate(-4deg); } }
    @media (prefers-reduced-motion: reduce) { :host(.is-thinking) svg { animation: none; } }
  `,
})
export class SabiAvatar {
  readonly thinking = input(false);
}
