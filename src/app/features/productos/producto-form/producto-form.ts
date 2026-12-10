import { Component, computed, inject, input, signal } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { ProductoService } from '../../../core/services/producto.service';
import { NegocioService } from '../../../core/services/negocio.service';
import { ToastService } from '../../../core/services/toast.service';
import { CampoProductoExtra, ProductoRequest } from '../../../core/models';
import { ConCambiosPendientes } from '../../../core/guards/pending-changes.guard';
import { Spinner } from '../../../shared/components/spinner/spinner';
import { configMedidas, describirPresentacion, sugerirDesdeNombre } from '../../../core/utils/medidas';

@Component({
  selector: 'app-producto-form',
  imports: [ReactiveFormsModule, RouterLink, Spinner, NgIcon],
  templateUrl: './producto-form.html',
  styleUrl: './producto-form.css',
})
export class ProductoForm implements ConCambiosPendientes {
  private readonly fb = inject(FormBuilder);
  private readonly productoSvc = inject(ProductoService);
  private readonly negocioSvc = inject(NegocioService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  /** Route param (producto-form se reutiliza para "nuevo" y "editar"). */
  readonly id = input<string>();

  protected readonly editando = computed(() => !!this.id());
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly campos = signal<CampoProductoExtra[]>([]);

  /** Unidades de venta y de medida propias del rubro del negocio activo. */
  protected readonly medidas = configMedidas(this.negocioSvc.activo()?.tipoNegocio);
  protected readonly esFarmacia = this.negocioSvc.activo()?.tipoNegocio === 'FARMACIA';
  /** Opciones de «Se vende por»; incluye un valor antiguo si no está en la lista. */
  protected readonly opcionesVenta = signal<string[]>([...this.medidas.unidadesVenta]);

  protected readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    descripcion: [''],
    precioVenta: [null as number | null, [Validators.required, Validators.min(0)]],
    precioCompra: [null as number | null, [Validators.min(0)]],
    stockActual: [0, [Validators.required, Validators.min(0)]],
    stockMinimo: [0 as number | null, [Validators.min(0)]],
    categoria: [''],
    atributosExtra: this.fb.group({} as Record<string, FormControl>),
    // Presentación y medida: se guardan dentro de atributosExtra
    medidas: this.fb.nonNullable.group({
      unidadVenta: [this.medidas.unidadesVenta[0], [Validators.required]],
      contenido: [null as number | null, [Validators.min(0.001)]],
      unidadContenido: [this.medidas.unidadesContenido[0]],
      concentracion: [null as number | null, [Validators.min(0.001)]],
      unidadConcentracion: [this.medidas.unidadesConcentracion?.[0] ?? ''],
    }),
  });

  /** Categorías que ya usa el negocio, para elegir en lugar de escribir. */
  protected readonly categorias = signal<string[]>([]);
  /** true: el usuario eligió «Agregar categoría nueva» y la escribe. */
  protected readonly categoriaNueva = signal(false);
  /** Aviso cuando la presentación se completó a partir del nombre. */
  protected readonly presentacionSugerida = signal(false);

  /** Vista previa de cómo se verá la presentación en listas y en la venta. */
  protected readonly vistaPrevia = signal<string | null>(null);

  tieneCambiosPendientes(): boolean {
    return this.form.dirty && !this.saving();
  }

  protected get extraGroup(): FormGroup {
    return this.form.controls.atributosExtra as FormGroup;
  }

  constructor() {
    this.init();
    this.form.controls.medidas.valueChanges.subscribe(() => this.vistaPrevia.set(describirPresentacion(this.medidasComoAtributos())));
    this.vistaPrevia.set(describirPresentacion(this.medidasComoAtributos()));
  }

  /** Atributos de medida listos para guardar; omite los campos vacíos. */
  private medidasComoAtributos(): Record<string, unknown> {
    const m = this.form.controls.medidas.getRawValue();
    const r: Record<string, unknown> = { unidadVenta: m.unidadVenta };
    if (m.contenido != null && Number(m.contenido) > 0) {
      r['contenido'] = Number(m.contenido);
      r['unidadContenido'] = m.unidadContenido;
    }
    if (this.esFarmacia && m.concentracion != null && Number(m.concentracion) > 0) {
      r['concentracion'] = Number(m.concentracion);
      r['unidadConcentracion'] = m.unidadConcentracion;
    }
    return r;
  }

  private init(): void {
    const negocio = this.negocioSvc.activo();
    if (!negocio) {
      void this.router.navigate(['/negocios']);
      return;
    }

    this.productoSvc.listar().subscribe({
      next: (list) => {
        const unicas = [...new Set(list.map((p) => (p.categoria ?? '').trim()).filter((c) => c))];
        this.categorias.set(unicas.sort((a, b) => a.localeCompare(b, 'es')));
      },
    });

    this.negocioSvc.obtenerConfig(negocio.tipoNegocio).subscribe({
      next: (cfg) => {
        const campos = (cfg.camposProductoExtra ?? []).filter((c) => c.nombre !== 'unidadMedida');
        this.campos.set(campos);
        for (const campo of campos) {
          this.extraGroup.addControl(
            campo.nombre,
            new FormControl(campo.tipo === 'boolean' ? false : ''),
          );
        }
        if (this.editando()) {
          this.cargarProducto(Number(this.id()));
        } else {
          this.loading.set(false);
        }
      },
      error: () => {
        // Sin config: seguimos con los campos base
        if (this.editando()) {
          this.cargarProducto(Number(this.id()));
        } else {
          this.loading.set(false);
        }
      },
    });
  }

  private cargarProducto(idProducto: number): void {
    this.productoSvc.obtener(idProducto).subscribe({
      next: (p) => {
        this.form.patchValue({
          nombre: p.nombre,
          descripcion: p.descripcion ?? '',
          precioVenta: p.precioVenta,
          precioCompra: p.precioCompra ?? null,
          stockActual: p.stockActual,
          stockMinimo: p.stockMinimo ?? 0,
          categoria: p.categoria ?? '',
        });
        const extra = p.atributosExtra ?? {};
        const venta = (extra['unidadVenta'] ?? extra['unidadMedida']) as string | undefined;
        if (venta && !this.opcionesVenta().includes(venta)) {
          this.opcionesVenta.update((o) => [...o, venta]);
        }
        // Producto antiguo sin presentación guardada: se propone a partir del nombre
        if (!venta) {
          const sug = sugerirDesdeNombre(p.nombre, this.negocioSvc.activo()?.tipoNegocio);
          if (Object.keys(sug).length) {
            Object.assign(extra, sug);
            this.presentacionSugerida.set(true);
          }
        }
        const ventaFinal = (extra['unidadVenta'] as string | undefined) || venta;
        if (ventaFinal && !this.opcionesVenta().includes(ventaFinal)) {
          this.opcionesVenta.update((o) => [...o, ventaFinal]);
        }
        this.form.controls.medidas.patchValue({
          unidadVenta: ventaFinal || this.medidas.unidadesVenta[0],
          contenido: (extra['contenido'] as number | undefined) ?? null,
          unidadContenido: (extra['unidadContenido'] as string | undefined) || this.medidas.unidadesContenido[0],
          concentracion: (extra['concentracion'] as number | undefined) ?? null,
          unidadConcentracion: (extra['unidadConcentracion'] as string | undefined) || (this.medidas.unidadesConcentracion?.[0] ?? ''),
        });
        for (const campo of this.campos()) {
          const ctrl = this.extraGroup.get(campo.nombre);
          if (ctrl && extra[campo.nombre] != null) {
            ctrl.setValue(extra[campo.nombre]);
          }
        }
        this.loading.set(false);
      },
      error: () => {
        this.toast.error('No se encontró el producto.');
        void this.router.navigate(['/app/productos']);
      },
    });
  }

  /** Al salir del campo «Nombre» de un producto nuevo, propone la presentación. */
  sugerirPresentacion(): void {
    if (this.editando() || this.form.controls.medidas.dirty) {
      return;
    }
    const sug = sugerirDesdeNombre(this.form.controls.nombre.value, this.negocioSvc.activo()?.tipoNegocio);
    if (!Object.keys(sug).length) {
      return;
    }
    this.form.controls.medidas.patchValue({
      unidadVenta: (sug['unidadVenta'] as string) ?? this.form.controls.medidas.controls.unidadVenta.value,
      contenido: (sug['contenido'] as number) ?? null,
      unidadContenido: (sug['unidadContenido'] as string) ?? this.form.controls.medidas.controls.unidadContenido.value,
      concentracion: (sug['concentracion'] as number) ?? null,
      unidadConcentracion: (sug['unidadConcentracion'] as string) ?? this.form.controls.medidas.controls.unidadConcentracion.value,
    });
    this.presentacionSugerida.set(true);
  }

  elegirCategoria(valor: string): void {
    if (valor === '__nueva__') {
      this.categoriaNueva.set(true);
      this.form.controls.categoria.setValue('');
      setTimeout(() => document.getElementById('categoria-nueva')?.focus());
    } else {
      this.categoriaNueva.set(false);
      this.form.controls.categoria.setValue(valor);
    }
    this.form.controls.categoria.markAsDirty();
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.getRawValue();

    const atributosExtra: Record<string, unknown> = {};
    for (const campo of this.campos()) {
      const val = this.extraGroup.get(campo.nombre)?.value;
      if (val !== '' && val !== null && val !== undefined) {
        atributosExtra[campo.nombre] = campo.tipo === 'number' ? Number(val) : val;
      }
    }

    Object.assign(atributosExtra, this.medidasComoAtributos());

    const body: ProductoRequest = {
      nombre: raw.nombre.trim(),
      descripcion: raw.descripcion?.trim() || null,
      precioVenta: Number(raw.precioVenta),
      precioCompra: raw.precioCompra != null ? Number(raw.precioCompra) : null,
      stockActual: Number(raw.stockActual),
      stockMinimo: raw.stockMinimo != null ? Number(raw.stockMinimo) : null,
      categoria: raw.categoria?.trim() || null,
      atributosExtra,
    };

    this.saving.set(true);
    const req$ = this.editando()
      ? this.productoSvc.actualizar(Number(this.id()), body)
      : this.productoSvc.crear(body);

    req$.subscribe({
      next: () => {
        this.toast.success(this.editando() ? 'Producto actualizado.' : 'Producto creado.');
        this.form.markAsPristine();
        void this.router.navigate(['/app/productos']);
      },
      error: () => this.saving.set(false),
    });
  }
}
