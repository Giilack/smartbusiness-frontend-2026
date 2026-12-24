/**
 * API simulada en el navegador, con las mismas reglas que el backend. Los datos son ficticios y se guardan solo en
 * este equipo (localStorage); cada entrada a la demostración empieza de nuevo.
 */
import {
  AlertaDemanda,
  AlertaStock,
  EmpleadoResponse,
  MovimientoRequest,
  MovimientoResponse,
  NegocioResponse,
  ProductoRequest,
  ProductoResponse,
  TipoMovimiento,
  TipoNegocio,
  VentaRequest,
  VentaResponse,
} from '../core/models';
import { BODEGA, FERRETERIA, Item } from './datos-demo';

type DeNegocio<T> = T & { idNegocio: number };

interface BD {
  serie: number;
  negocios: NegocioResponse[];
  productos: DeNegocio<ProductoResponse>[];
  ventas: DeNegocio<VentaResponse>[];
  movimientos: DeNegocio<MovimientoResponse>[];
  empleados: EmpleadoResponse[];
}

const CLAVE = 'sb_demo';
const DIA = 86_400_000;
const DUENA = { idUsuario: 1, nombre: 'Rosa Quispe', email: 'rosa@smartbusiness.example' };

class Fallo extends Error {
  constructor(
    readonly status: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

let bd: BD | null = null;

function base(): BD {
  if (!bd) {
    try {
      bd = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as BD | null;
    } catch {
      bd = null;
    }
  }
  if (!bd) {
    throw new Fallo(401, 'Entra de nuevo a la demostración');
  }
  return bd;
}

function guardar(): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(bd));
  } catch {
    // Sin espacio: la demostración sigue en memoria.
  }
}

const redondear = (n: number) => Math.round(n * 100) / 100;

/** Fecha y hora local sin zona, como la envía el backend. */
function fechaLocal(ms: number): string {
  const d = new Date(ms);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 19);
}

// --- Datos iniciales ---------------------------------------------------------------------------------------

function crear(): BD {
  bd = { serie: 0, negocios: [], productos: [], ventas: [], movimientos: [], empleados: [] };
  cargar(negocio('Bodega Santa Rosa', 'BODEGA', 'Av. Los Olivos 123, Lima', 'PEQUENO'), BODEGA);
  bd.empleados.push({
    idUsuario: 2,
    nombre: 'Luis Ramos',
    email: 'luis@smartbusiness.example',
    rol: 'EMPLEADO',
    idNegocio: 1,
  });
  cargar(negocio('Ferretería El Tornillo', 'FERRETERIA', 'Jr. Las Palmas 456, Lima', 'MEDIANO'), FERRETERIA);
  return bd;
}

function negocio(
  nombre: string,
  tipoNegocio: TipoNegocio,
  ubicacion: string | null,
  tamano: NegocioResponse['tamano'],
  horarioApertura: string | null = '08:00:00',
  horarioCierre: string | null = '21:00:00',
): NegocioResponse {
  const b = base();
  const n: NegocioResponse = {
    idNegocio: Math.max(0, ...b.negocios.map((x) => x.idNegocio)) + 1,
    nombre,
    tipoNegocio,
    ubicacion,
    tamano,
    horarioApertura,
    horarioCierre,
    fechaCreacion: fechaLocal(Date.now()),
    rolUsuario: 'DUENO',
  };
  b.negocios.push(n);
  b.empleados.push({ ...DUENA, rol: 'DUENO', idNegocio: n.idNegocio });
  return n;
}

function movimiento(
  p: DeNegocio<ProductoResponse>,
  tipoMovimiento: TipoMovimiento,
  cantidad: number,
  stockResultante: number,
  motivo: string | null,
  ms: number,
): DeNegocio<MovimientoResponse> {
  const m = {
    idMovimiento: ++base().serie,
    idNegocio: p.idNegocio,
    idProducto: p.idProducto,
    tipoMovimiento,
    cantidad,
    stockResultante,
    motivo,
    fechaMovimiento: fechaLocal(ms),
  };
  base().movimientos.push(m);
  return m;
}

/** Dos semanas de ventas, repartidas para que aparezcan las alertas de stock y de demanda. */
function cargar({ idNegocio }: NegocioResponse, items: Item[]): void {
  const b = base();
  const ahora = Date.now();
  const stock = items.map((i) => i[4] + i[6] + i[7]);
  const productos = items.map((i, n) => {
    const p: DeNegocio<ProductoResponse> = {
      idProducto: ++b.serie,
      idNegocio,
      nombre: i[0],
      descripcion: null,
      precioVenta: i[2],
      precioCompra: i[3],
      stockActual: i[4],
      stockMinimo: i[5],
      categoria: i[1],
      atributosExtra: { unidadVenta: i[8], contenido: i[9], unidadContenido: i[10] },
      activo: true,
    };
    b.productos.push(p);
    movimiento(p, 'ENTRADA', stock[n], stock[n], 'Stock inicial', ahora - 14 * DIA);
    return p;
  });

  for (let dia = 13; dia >= 0; dia--) {
    const lineas: [number, number][] = [];
    items.forEach((item, i) => {
      for (let u = unidadesDelDia(item, dia, i); u > 0; u -= 2) {
        lineas.push([i, Math.min(u, 2)]);
      }
    });
    const tickets = Math.max(1, Math.ceil(lineas.length / 3));
    const fecha = new Date(ahora - dia * DIA);
    let desde = new Date(fecha).setHours(8, 0, 0, 0);
    let hasta = new Date(fecha).setHours(20, 45, 0, 0);
    if (dia === 0) {
      // Hoy solo hay ventas hasta este momento.
      hasta = Math.min(hasta, ahora);
      if (hasta <= desde) {
        desde = new Date(fecha).setHours(0, 0, 0, 0);
      }
    }
    for (let t = 0; t < tickets; t++) {
      const ms = desde + ((hasta - desde) / tickets) * (t + 0.5);
      const detalles = lineas
        .filter((_, l) => l % tickets === t)
        .map(([i, cantidad]) => {
          stock[i] -= cantidad;
          movimiento(productos[i], 'SALIDA', cantidad, stock[i], 'Venta', ms);
          return detalle(productos[i], cantidad);
        });
      if (detalles.length) {
        vender(idNegocio, detalles, ms);
      }
    }
  }
}

/** Reparte las unidades de la semana entre sus días (los 6 previos en la anterior y los 7 últimos). */
function unidadesDelDia(item: Item, dia: number, desfase: number): number {
  if (dia === 7) {
    return 0; // queda a caballo entre las dos semanas que se comparan
  }
  const actual = dia < 7;
  const total = actual ? item[7] : item[6];
  const dias = actual ? 7 : 6;
  const posicion = ((actual ? dia : dia - 8) + desfase) % dias;
  return Math.floor(total / dias) + (posicion < total % dias ? 1 : 0);
}

const detalle = (p: ProductoResponse, cantidad: number) => ({
  idProducto: p.idProducto,
  cantidad,
  precioUnitario: p.precioVenta,
  subtotal: redondear(p.precioVenta * cantidad),
});

function vender(idNegocio: number, detalles: VentaResponse['detalles'], ms: number): VentaResponse {
  const b = base();
  const v = {
    idVenta: b.ventas.length + 1,
    idNegocio,
    total: redondear(detalles.reduce((t, d) => t + d.subtotal, 0)),
    fechaVenta: fechaLocal(ms),
    detalles,
  };
  b.ventas.push(v);
  return v;
}

// --- Reglas ------------------------------------------------------------------------------------------------

const productosDe = (id: number, activo = true) =>
  base().productos.filter((p) => p.idNegocio === id && p.activo === activo);

function producto(idProducto: number, idNegocio: number): DeNegocio<ProductoResponse> {
  const p = base().productos.find((x) => x.idProducto === idProducto && x.idNegocio === idNegocio);
  if (!p) {
    throw new Fallo(404, 'Producto no encontrado');
  }
  return p;
}

function registrarMovimiento(r: MovimientoRequest, idNegocio: number): MovimientoResponse {
  const p = producto(r.idProducto, idNegocio);
  if (!p.activo) {
    throw new Fallo(
      409,
      `El producto "${p.nombre}" está desactivado. Reactívalo desde Productos para registrar movimientos.`,
    );
  }
  if (r.tipoMovimiento === 'SALIDA' && r.cantidad > p.stockActual) {
    throw new Fallo(
      409,
      `Stock insuficiente para "${p.nombre}": hay ${p.stockActual} y se intentó retirar ${r.cantidad}.`,
    );
  }
  p.stockActual =
    r.tipoMovimiento === 'ENTRADA'
      ? p.stockActual + r.cantidad
      : r.tipoMovimiento === 'SALIDA'
        ? p.stockActual - r.cantidad
        : r.cantidad;
  return movimiento(p, r.tipoMovimiento, r.cantidad, p.stockActual, r.motivo ?? null, Date.now());
}

function registrarVenta(r: VentaRequest, idNegocio: number): VentaResponse {
  // Se valida todo antes de descontar: una venta se registra completa o no se registra.
  const pedidos = new Map<number, number>();
  for (const d of r.detalles) {
    pedidos.set(d.idProducto, (pedidos.get(d.idProducto) ?? 0) + d.cantidad);
  }
  for (const [id, cantidad] of pedidos) {
    const p = producto(id, idNegocio);
    if (!p.activo) {
      throw new Fallo(
        409,
        `El producto "${p.nombre}" está desactivado. Reactívalo desde Productos para poder venderlo.`,
      );
    }
    if (p.stockActual < cantidad) {
      throw new Fallo(409, `Stock insuficiente para el producto: ${p.nombre}`);
    }
  }
  const detalles = r.detalles.map((d) => {
    registrarMovimiento({ ...d, tipoMovimiento: 'SALIDA', motivo: 'Venta' }, idNegocio);
    return detalle(producto(d.idProducto, idNegocio), d.cantidad);
  });
  return vender(idNegocio, detalles, Date.now());
}

function corregirMotivo(id: number, motivo: string): MovimientoResponse {
  const m = base().movimientos.find((x) => x.idMovimiento === id);
  if (!m) {
    throw new Fallo(404, 'Movimiento no encontrado');
  }
  if (m.motivo === 'Venta') {
    throw new Fallo(
      409,
      'Este movimiento lo generó una venta y no se puede editar. Si la cantidad fue incorrecta, registra un ajuste.',
    );
  }
  const nuevo = (motivo ?? '').replace(/ \(corregido\)$/, '').trim();
  if (!nuevo) {
    throw new Fallo(409, 'Escribe el motivo correcto.');
  }
  m.motivo = `${nuevo} (corregido)`;
  return m;
}

function unidades(idNegocio: number, idProducto: number, dias: number): number {
  const desde = fechaLocal(Date.now() - dias * DIA);
  return base()
    .ventas.filter((v) => v.idNegocio === idNegocio && v.fechaVenta >= desde)
    .flatMap((v) => v.detalles)
    .filter((d) => d.idProducto === idProducto)
    .reduce((t, d) => t + d.cantidad, 0);
}

function alertasStock(idNegocio: number): AlertaStock[] {
  return productosDe(idNegocio).flatMap((p) => {
    const promedio = unidades(idNegocio, p.idProducto, 14) / 14;
    const dias = p.stockActual / promedio;
    return promedio > 0 && dias < 5
      ? [
          {
            idProducto: p.idProducto,
            nombreProducto: p.nombre,
            stockActual: p.stockActual,
            promedioVentaDiario: promedio,
            diasRestantesEstimados: dias,
            nivel: dias < 2 ? ('CRITICO' as const) : ('ALERTA' as const),
          },
        ]
      : [];
  });
}

function alertasDemanda(idNegocio: number): AlertaDemanda[] {
  return productosDe(idNegocio).flatMap((p) => {
    const actual = unidades(idNegocio, p.idProducto, 7);
    const anterior = unidades(idNegocio, p.idProducto, 14) - actual;
    const variacion = ((actual - anterior) / anterior) * 100;
    return anterior > 0 && Math.abs(variacion) >= 30
      ? [
          {
            idProducto: p.idProducto,
            nombreProducto: p.nombre,
            unidadesSemanaActual: actual,
            unidadesSemanaAnterior: anterior,
            variacionPorcentual: variacion,
            tipo: variacion > 0 ? ('ALTA_DEMANDA' as const) : ('CAIDA_VENTAS' as const),
          },
        ]
      : [];
  });
}

// --- Sabi: respuestas armadas con los datos del negocio, sin IA ------------------------------------------------

function sabi(pregunta: string, idNegocio: number): string {
  const q = pregunta
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const soles = (n: number) => `S/ ${n.toFixed(2)}`;
  const lista = (l: string[]) => l.map((x) => `- ${x}`).join('\n');
  const stock = alertasStock(idNegocio).sort((a, b) => a.diasRestantesEstimados - b.diasRestantesEstimados);
  const demanda = alertasDemanda(idNegocio);
  const margenes = productosDe(idNegocio)
    .filter((p) => p.precioCompra)
    .map((p) => ({ p, m: ((p.precioVenta - p.precioCompra!) / p.precioVenta) * 100 }))
    .sort((a, b) => b.m - a.m)
    .slice(0, 3);
  const reponer = stock.length
    ? lista(
        stock.map(
          (a) =>
            `${a.nombreProducto}: quedan ${a.stockActual}, alcanza para unos ${Math.max(1, Math.round(a.diasRestantesEstimados))} día(s)`,
        ),
      )
    : 'Ningún producto está por agotarse en los próximos cinco días.';
  const mejores = lista(margenes.map(({ p, m }) => `${p.nombre}: margen de ${m.toFixed(0)} %`));
  const cambio = (d: AlertaDemanda) =>
    `${d.nombreProducto}: ${d.unidadesSemanaAnterior} unidades la semana anterior y ${d.unidadesSemanaActual} en esta`;
  const cambios = lista(demanda.map(cambio));
  const suben = lista(demanda.filter((d) => d.tipo === 'ALTA_DEMANDA').map(cambio));
  const nota = '\n\nRespuesta de ejemplo: en esta demostración Sabi no usa IA, calcula con los datos del negocio.';

  if (/margen|promocion|rentab|gana/.test(q)) {
    return `Estos productos dejan más margen:\n${mejores}\n\nConviene promocionar primero el que además tenga buen stock.${nota}`;
  }
  if (/agot|reabast|repon|stock|compr/.test(q)) {
    return `Productos por reponer:\n${reponer}${nota}`;
  }
  if (/venta|semana|vend/.test(q)) {
    const suma = (desde: number, hasta: number) =>
      base()
        .ventas.filter(
          (v) =>
            v.idNegocio === idNegocio &&
            v.fechaVenta >= fechaLocal(Date.now() - desde * DIA) &&
            v.fechaVenta < fechaLocal(Date.now() - hasta * DIA + 60_000),
        )
        .reduce((t, v) => t + v.total, 0);
    return `En los últimos 7 días vendiste ${soles(suma(7, 0))}; en los 7 anteriores, ${soles(suma(14, 7))}.${cambios ? `\n\nCambios que más se notan:\n${cambios}` : ''}${nota}`;
  }
  if (/nuevo|probar|validar/.test(q)) {
    return `Empieza con algo cercano a lo que ya se vende más:\n${suben || mejores}\n\nPrueba pocas unidades durante dos semanas y compara cuántas se vendieron antes de pedir más.${nota}`;
  }
  if (/decision|analiza|recomiend|prioridad|negocio/.test(q)) {
    return `1. Repón lo que está por agotarse:\n${reponer}\n\n2. Revisa los cambios de demanda:\n${cambios || '- Sin cambios importantes'}\n\n3. Da más visibilidad a lo que deja mejor margen:\n${mejores}${nota}`;
  }
  return `Puedo ayudarte con tus ventas, el stock, los márgenes y qué reponer.${nota}`;
}

// --- Rutas -------------------------------------------------------------------------------------------------

const CONFIG: Record<TipoNegocio, unknown> = {
  BODEGA: {
    tipoNegocio: 'BODEGA',
    camposProductoExtra: [],
    modulosActivos: { proveedores: true, vencimientos: false, lotes: false },
  },
  FERRETERIA: {
    tipoNegocio: 'FERRETERIA',
    camposProductoExtra: [
      { nombre: 'material', tipo: 'text', label: 'Material' },
      { nombre: 'unidadMedida', tipo: 'text', label: 'Unidad de medida' },
    ],
    modulosActivos: { proveedores: true, vencimientos: false, lotes: false },
  },
  FARMACIA: {
    tipoNegocio: 'FARMACIA',
    camposProductoExtra: [
      { nombre: 'fechaVencimiento', tipo: 'date', label: 'Fecha de vencimiento' },
      { nombre: 'lote', tipo: 'text', label: 'Lote' },
      { nombre: 'requiereReceta', tipo: 'boolean', label: 'Requiere receta' },
    ],
    modulosActivos: { proveedores: true, vencimientos: true, lotes: true },
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Manejador = (ids: string[], cuerpo: any, idNegocio: number) => unknown;

const sinCuentas = () => {
  throw new Fallo(409, 'En la demostración no hay cuentas: usa «Entrar con datos de ejemplo».');
};
const sinClaves = () => {
  throw new Fallo(409, 'En la demostración las cuentas no tienen contraseña.');
};

const RUTAS: Record<string, Manejador> = {
  'POST /auth/demo': () => {
    crear();
    return { token: 'demostracion', ...DUENA };
  },
  'POST /auth/login': sinCuentas,
  'POST /auth/registro': sinCuentas,
  'PUT /usuarios/me/password': sinClaves,

  'GET /negocios': () => base().negocios,
  'GET /negocios/config/(\\w+)': ([tipo]) => CONFIG[tipo as TipoNegocio],
  'GET /negocios/#': ([id]) => base().negocios.find((n) => n.idNegocio === Number(id)),
  'POST /negocios/crear': (_, r) =>
    negocio(
      r.nombre,
      r.tipoNegocio,
      r.ubicacion ?? null,
      r.tamano ?? null,
      r.horarioApertura ?? null,
      r.horarioCierre ?? null,
    ),

  'GET /negocios/#/empleados': ([id]) => base().empleados.filter((e) => e.idNegocio === Number(id)),
  'POST /negocios/#/empleados': ([id], r) => {
    const b = base();
    const previo = b.empleados.find((e) => e.email === r.email);
    if (b.empleados.some((e) => e.email === r.email && e.idNegocio === Number(id))) {
      throw new Fallo(409, 'Ese usuario ya está asignado a este negocio');
    }
    const e: EmpleadoResponse = {
      idUsuario: previo?.idUsuario ?? 1000 + ++b.serie,
      nombre: previo?.nombre ?? r.nombre,
      email: r.email,
      rol: 'EMPLEADO',
      idNegocio: Number(id),
    };
    b.empleados.push(e);
    return e;
  },
  'PUT /negocios/#/empleados/#/password': sinClaves,
  'DELETE /negocios/#/empleados/#': ([id, usuario]) => {
    const b = base();
    const e = b.empleados.find((x) => x.idNegocio === Number(id) && x.idUsuario === Number(usuario));
    if (e?.rol === 'DUENO') {
      throw new Fallo(403, 'No se puede eliminar al dueño del negocio');
    }
    b.empleados = b.empleados.filter((x) => x !== e);
    return null;
  },

  'GET /productos': (_, __, n) => productosDe(n),
  'GET /productos/inactivos': (_, __, n) => productosDe(n, false),
  'GET /productos/stock-bajo': (_, __, n) =>
    productosDe(n).filter((p) => p.stockActual <= (p.stockMinimo ?? 0)),
  'GET /productos/#': ([id], _, n) => producto(Number(id), n),
  'POST /productos': (_, r: ProductoRequest, n) => {
    const p = { ...r, idProducto: ++base().serie, idNegocio: n, activo: true };
    base().productos.push(p);
    return p;
  },
  'PUT /productos/#': ([id], r: ProductoRequest, n) => Object.assign(producto(Number(id), n), r),
  'DELETE /productos/#': ([id], _, n) => {
    producto(Number(id), n).activo = false;
    return null;
  },
  'PUT /productos/#/reactivar': ([id], _, n) => Object.assign(producto(Number(id), n), { activo: true }),

  'GET /ventas': (_, __, n) =>
    base()
      .ventas.filter((v) => v.idNegocio === n)
      .sort((a, b) => b.fechaVenta.localeCompare(a.fechaVenta) || b.idVenta - a.idVenta),
  'POST /ventas': (_, r, n) => registrarVenta(r, n),

  'POST /inventario/movimientos': (_, r, n) => registrarMovimiento(r, n),
  'PUT /inventario/movimientos/#/motivo': ([id], r) => corregirMotivo(Number(id), r.motivo),
  'GET /inventario/movimientos/producto/#': ([id], _, n) =>
    base()
      .movimientos.filter((m) => m.idNegocio === n && m.idProducto === Number(id))
      .sort(
        (a, b) =>
          b.fechaMovimiento.localeCompare(a.fechaMovimiento) || b.idMovimiento - a.idMovimiento,
      ),

  'GET /ia/alertas/stock': (_, __, n) => alertasStock(n),
  'GET /ia/alertas/demanda': (_, __, n) => alertasDemanda(n),
  'POST /ia/asistente': (_, r, n) => ({ respuesta: sabi(String(r.pregunta), n) }),
};

const TABLA = Object.entries(RUTAS).map(([clave, manejar]) => {
  const [metodo, ruta] = clave.split(' ');
  return { metodo, patron: new RegExp(`^${ruta.replaceAll('#', '(\\d+)')}$`), manejar };
});

export function responder(
  metodo: string,
  ruta: string,
  cuerpo: unknown,
  idNegocio: number,
): { status: number; body: unknown } {
  try {
    for (const r of TABLA) {
      const m = r.metodo === metodo ? r.patron.exec(ruta) : null;
      if (m) {
        const res = r.manejar(m.slice(1), cuerpo, idNegocio);
        if (metodo !== 'GET') {
          guardar();
        }
        // Copia: las pantallas no deben compartir objetos con la «base de datos».
        return { status: 200, body: res == null ? null : structuredClone(res) };
      }
    }
    throw new Fallo(404, 'Esta función no está en la demostración.');
  } catch (e) {
    if (e instanceof Fallo) {
      return { status: e.status, body: { mensaje: e.message } };
    }
    throw e;
  }
}
