import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { catchError, forkJoin, of } from 'rxjs';
import { VentaService } from '../../../core/services/venta.service';
import { ProductoService } from '../../../core/services/producto.service';
import { ProductoResponse, VentaResponse } from '../../../core/models';
import { Spinner } from '../../../shared/components/spinner/spinner';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';

type Periodo = 'hoy' | 'semana' | 'quincena' | 'mes' | 'todo';

/** Fecha desde la que empieza cada período, en la hora local del navegador. */
function inicioPeriodo(p: Periodo, ahora = new Date()): Date | null {
  const d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  switch (p) {
    case 'hoy':
      return d;
    case 'semana': {
      // La semana empieza el lunes
      const dia = (d.getDay() + 6) % 7;
      d.setDate(d.getDate() - dia);
      return d;
    }
    case 'quincena':
      // Primera quincena: del 1 al 15; segunda: del 16 a fin de mes
      d.setDate(d.getDate() <= 15 ? 1 : 16);
      return d;
    case 'mes':
      d.setDate(1);
      return d;
    default:
      return null;
  }
}

@Component({
  selector: 'app-venta-list',
  imports: [RouterLink, DatePipe, DecimalPipe, MoneyPipe, Spinner, EmptyState, NgIcon],
  templateUrl: './venta-list.html',
  styleUrl: './venta-list.css',
})
export class VentaList {
  private readonly ventaSvc = inject(VentaService);
  private readonly productoSvc = inject(ProductoService);

  protected readonly loading = signal(true);
  protected readonly loadError = signal(false);
  protected readonly ventas = signal<VentaResponse[]>([]);
  protected readonly expandida = signal<number | null>(null);
  private readonly nombres = signal<Map<number, string>>(new Map());

  protected readonly totalGeneral = computed(() =>
    this.ventas().reduce((acc, v) => acc + Number(v.total), 0),
  );

  protected readonly periodo = signal<Periodo>('todo');

  /** Número de ventas e ingreso acumulado de cada período. */
  protected readonly resumen = computed(() => {
    const ahora = new Date();
    const etiquetas: [Periodo, string, string][] = [
      ['hoy', 'Hoy', ahora.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' })],
      ['semana', 'Esta semana', 'desde el lunes'],
      ['quincena', 'Esta quincena', ahora.getDate() <= 15 ? 'del 1 al 15' : 'del 16 a fin de mes'],
      ['mes', 'Este mes', ahora.toLocaleDateString('es-PE', { month: 'long', year: 'numeric' })],
      ['todo', 'Total', 'desde la primera venta'],
    ];
    return etiquetas.map(([clave, titulo, detalle]) => {
      const desde = inicioPeriodo(clave, ahora);
      const lista = desde ? this.ventas().filter((v) => new Date(v.fechaVenta) >= desde) : this.ventas();
      return { clave, titulo, detalle, cantidad: lista.length, ingreso: lista.reduce((a, v) => a + Number(v.total), 0) };
    });
  });

  protected readonly ventasFiltradas = computed(() => {
    const desde = inicioPeriodo(this.periodo());
    return desde ? this.ventas().filter((v) => new Date(v.fechaVenta) >= desde) : this.ventas();
  });

  protected readonly resumenActual = computed(() => this.resumen().find((r) => r.clave === this.periodo())!);

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.loading.set(true);
    this.loadError.set(false);
    forkJoin({
      ventas: this.ventaSvc.listar(),
      productos: this.productoSvc.listar().pipe(catchError(() => of([] as ProductoResponse[]))),
    }).subscribe({
      next: ({ ventas, productos }) => {
        this.ventas.set(ventas);
        this.nombres.set(new Map(productos.map((p) => [p.idProducto, p.nombre])));
        this.loading.set(false);
      },
      error: () => {
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  nombreProducto(id: number): string {
    return this.nombres().get(id) ?? `Producto #${id}`;
  }

  toggle(id: number): void {
    this.expandida.update((cur) => (cur === id ? null : id));
  }
}
