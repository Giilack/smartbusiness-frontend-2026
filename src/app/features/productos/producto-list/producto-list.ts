import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { ProductoService } from '../../../core/services/producto.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { NegocioService } from '../../../core/services/negocio.service';
import { ProductoResponse } from '../../../core/models';
import { Spinner } from '../../../shared/components/spinner/spinner';
import { EmptyState } from '../../../shared/components/empty-state/empty-state';
import { MoneyPipe } from '../../../shared/pipes/money.pipe';
import { describirPresentacion } from '../../../core/utils/medidas';

@Component({
  selector: 'app-producto-list',
  imports: [RouterLink, FormsModule, DecimalPipe, MoneyPipe, Spinner, EmptyState, NgIcon],
  templateUrl: './producto-list.html',
  styleUrl: './producto-list.css',
})
export class ProductoList {
  private readonly productoSvc = inject(ProductoService);
  private readonly toast = inject(ToastService);
  private readonly confirmar = inject(ConfirmService);

  /** Crear, editar y desactivar productos es exclusivo del dueño. */
  protected readonly esDueno = inject(NegocioService).esDueno;

  protected readonly loading = signal(true);
  protected readonly productos = signal<ProductoResponse[]>([]);
  protected readonly busqueda = signal('');
  protected readonly soloStockBajo = signal(false);
  protected readonly eliminandoId = signal<number | null>(null);

  /** «activos»: catálogo en uso; «desactivados»: productos retirados que se pueden reactivar. */
  protected readonly vista = signal<'activos' | 'desactivados'>('activos');
  protected readonly inactivos = signal<ProductoResponse[]>([]);
  protected readonly cargandoInactivos = signal(false);
  protected readonly reactivandoId = signal<number | null>(null);
  protected readonly presentacion = (p: ProductoResponse) => describirPresentacion(p.atributosExtra);

  protected readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    const lista = this.vista() === 'activos' ? this.productos() : this.inactivos();
    return lista.filter((p) => {
      const coincide =
        !q ||
        p.nombre.toLowerCase().includes(q) ||
        (p.categoria ?? '').toLowerCase().includes(q);
      const bajo = this.vista() === 'desactivados' || !this.soloStockBajo() || this.esStockBajo(p);
      return coincide && bajo;
    });
  });

  constructor() {
    this.cargar();
  }

  private cargar(): void {
    this.loading.set(true);
    this.productoSvc.listar().subscribe({
      next: (list) => {
        this.productos.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    if (this.esDueno()) {
      this.cargarInactivos();
    }
  }

  private cargarInactivos(): void {
    this.cargandoInactivos.set(true);
    this.productoSvc.listarInactivos().subscribe({
      next: (list) => {
        this.inactivos.set(list);
        this.cargandoInactivos.set(false);
      },
      error: () => this.cargandoInactivos.set(false),
    });
  }

  /** Sin unidades: el producto sigue en el catálogo, pero no se puede vender. */
  esAgotado(p: ProductoResponse): boolean {
    return p.stockActual <= 0;
  }

  esStockBajo(p: ProductoResponse): boolean {
    return !this.esAgotado(p) && (p.stockMinimo ?? 0) > 0 && p.stockActual <= (p.stockMinimo ?? 0);
  }

  private reactivarSinConfirmar(p: ProductoResponse): void {
    this.productoSvc.reactivar(p.idProducto).subscribe({
      next: (actualizado) => {
        this.toast.info(`"${p.nombre}" volvió al catálogo.`);
        this.inactivos.update((list) => list.filter((x) => x.idProducto !== p.idProducto));
        this.productos.update((list) => [...list, actualizado]);
      },
    });
  }

  async reactivar(p: ProductoResponse): Promise<void> {
    const ok = await this.confirmar.ask({
      title: `¿Reactivar "${p.nombre}"?`,
      message: 'Volverá al catálogo, al punto de venta y al inventario con el mismo stock e historial que tenía.',
      confirmLabel: 'Reactivar',
    });
    if (!ok) {
      return;
    }
    this.reactivandoId.set(p.idProducto);
    this.productoSvc.reactivar(p.idProducto).subscribe({
      next: (actualizado) => {
        this.toast.success(`"${p.nombre}" se reactivó y volvió al catálogo.`);
        this.inactivos.update((list) => list.filter((x) => x.idProducto !== p.idProducto));
        this.productos.update((list) => [...list, actualizado]);
        this.reactivandoId.set(null);
      },
      error: () => this.reactivandoId.set(null),
    });
  }

  async eliminar(p: ProductoResponse): Promise<void> {
    const ok = await this.confirmar.ask({
      title: `¿Desactivar "${p.nombre}"?`,
      message: 'Dejará de aparecer en el catálogo y en el punto de venta, pero no se borra: el historial se conserva y podrás reactivarlo desde la pestaña «Desactivados».',
      confirmLabel: 'Desactivar',
      danger: true,
    });
    if (!ok) {
      return;
    }
    this.eliminandoId.set(p.idProducto);
    this.productoSvc.eliminar(p.idProducto).subscribe({
      next: () => {
        this.productos.update((list) => list.filter((x) => x.idProducto !== p.idProducto));
        this.inactivos.update((list) => [...list, { ...p, activo: false }]);
        this.eliminandoId.set(null);
        // Deshacer en la misma notificación (Nielsen #3: control y libertad)
        this.toast.success(`"${p.nombre}" se desactivó.`, { label: 'Deshacer', run: () => void this.reactivarSinConfirmar(p) });
      },
      error: () => this.eliminandoId.set(null),
    });
  }
}
