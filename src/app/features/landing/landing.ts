import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { SabiAvatar } from '../../shared/components/sabi-avatar/sabi-avatar';
import { ThemeToggle } from '../../shared/components/theme-toggle/theme-toggle';

@Component({
  selector: 'app-landing',
  imports: [RouterLink, SabiAvatar, ThemeToggle],
  templateUrl: './landing.html',
  styleUrl: './landing.css',
})
export class Landing {
  protected readonly auth = inject(AuthService);
  protected readonly demo = environment.demo;
  protected readonly selected = signal(0);
  protected readonly examples = [
    { question: '¿Qué debería reabastecer primero?', answer: 'Empieza por los productos con poco stock y mayor rotación. Revisa cuántos días de inventario quedan antes de decidir tu próxima compra.', label: 'Compras con criterio' },
    { question: 'Estoy empezando. ¿Qué productos puedo ofrecer?', answer: 'Prueba un surtido pequeño acorde al rubro de tu negocio. Registra qué se vende, mide su margen y amplía los productos que funcionen. Son ideas para validar, no ventas garantizadas.', label: 'Ideas para crecer' },
    { question: '¿Cómo puedo mejorar mis ventas?', answer: 'Compara los productos con más ingresos y sus márgenes actuales. Prueba una promoción acotada y mide si aumenta las unidades vendidas sin sacrificar demasiado margen.', label: 'Decisiones con datos' },
  ];
}
