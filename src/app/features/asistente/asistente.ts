import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { NgIcon } from '@ng-icons/core';
import { SabiAvatar } from '../../shared/components/sabi-avatar/sabi-avatar';
import { AccessibilityService } from '../../shared/components/accessibility/accessibility';
import { environment } from '../../../environments/environment';
import { IaService } from '../../core/services/ia.service';
import { Bloque, formatearRespuesta, textoPlano } from './formato-respuesta';

interface Mensaje {
  autor: 'usuario' | 'asistente';
  texto: string;
  /** Respuesta de Sabi ya estructurada en títulos, párrafos y listas. */
  bloques?: Bloque[];
}

const SUGERENCIAS = [
  '¿Qué productos nuevos podría probar en mi negocio y cómo validar si funcionan?',
  'Analiza mi negocio y recomienda 3 decisiones prioritarias con sus motivos.',
  '¿Qué productos tienen mejor margen y cuáles debería promocionar?',
  '¿Qué productos están en riesgo de agotarse?',
  '¿Cómo van mis ventas esta semana?',
  '¿Qué debería reabastecer pronto?',
];

@Component({
  selector: 'app-asistente',
  imports: [FormsModule, SabiAvatar, NgIcon],
  templateUrl: './asistente.html',
  styleUrl: './asistente.css',
})
export class Asistente {
  private readonly iaSvc = inject(IaService);
  private readonly accesibilidad = inject(AccessibilityService);

  /** Lectura en voz alta (visión baja): solo si el navegador tiene síntesis de voz. */
  protected readonly vozDisponible = typeof speechSynthesis !== 'undefined';
  /** Índice del mensaje que se está leyendo, o null. */
  protected readonly leyendo = signal<number | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.detenerVoz());
  }

  protected readonly demo = environment.demo;
  protected readonly sugerencias = SUGERENCIAS;
  protected readonly mensajes = signal<Mensaje[]>([]);
  protected readonly pregunta = signal('');
  protected readonly enviando = signal(false);

  preguntar(texto?: string): void {
    const q = (texto ?? this.pregunta()).trim();
    if (!q || q.length > 2000 || this.enviando()) {
      return;
    }
    this.mensajes.update((m) => [...m, { autor: 'usuario', texto: q }]);
    this.pregunta.set('');
    this.enviando.set(true);

    this.iaSvc.preguntar(q).subscribe({
      next: (respuesta) => {
        this.mensajes.update((m) => [
          ...m,
          { autor: 'asistente', texto: respuesta, bloques: formatearRespuesta(respuesta) },
        ]);
        this.enviando.set(false);
        if (this.accesibilidad.preferences().readAloud) {
          this.leer(this.mensajes().length - 1);
        }
      },
      error: (error: HttpErrorResponse) => {
        const body: unknown = error.error;
        const mensaje = body && typeof body === 'object' && 'mensaje' in body
          && typeof body.mensaje === 'string' ? body.mensaje
          : 'No pude responder en este momento. Intenta nuevamente.';
        this.mensajes.update((m) => [
          ...m,
          { autor: 'asistente', texto: mensaje },
        ]);
        this.enviando.set(false);
      },
    });
  }

  /** Lee o detiene la lectura de un mensaje de Sabi. */
  alternarLectura(indice: number): void {
    if (this.leyendo() === indice) {
      this.detenerVoz();
    } else {
      this.leer(indice);
    }
  }

  private leer(indice: number): void {
    const mensaje = this.mensajes()[indice];
    if (!this.vozDisponible || !mensaje) {
      return;
    }
    speechSynthesis.cancel();
    const voz = new SpeechSynthesisUtterance(textoPlano(mensaje.texto));
    voz.lang = 'es-PE';
    voz.rate = 0.95;
    voz.onend = () => this.leyendo.set(null);
    voz.onerror = () => this.leyendo.set(null);
    this.leyendo.set(indice);
    speechSynthesis.speak(voz);
  }

  private detenerVoz(): void {
    if (this.vozDisponible) {
      speechSynthesis.cancel();
    }
    this.leyendo.set(null);
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.preguntar();
    }
  }
}
