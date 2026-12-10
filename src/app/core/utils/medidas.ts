/**
 * Unidades de venta y de medida según el rubro del negocio.
 *
 * Se guardan dentro de `atributosExtra` del producto (columna JSON), así que
 * no requieren cambios en la base de datos local ni en la de la nube:
 *   - unidadVenta:        cómo se vende (lata, paquete, metro, tableta…)
 *   - contenido:          cantidad que trae cada unidad (400, 1.5, 100…)
 *   - unidadContenido:    unidad de ese contenido (g, L, m, tabletas…)
 *   - concentracion:      solo farmacia (500, 250…)
 *   - unidadConcentracion solo farmacia (mg, mg/5 ml, %…)
 */
export type TipoNegocio = 'BODEGA' | 'FERRETERIA' | 'FARMACIA';

export interface ConfigMedidas {
  /** Cómo se vende cada unidad del producto. */
  unidadesVenta: string[];
  /** Unidades para el contenido o la medida de cada unidad. */
  unidadesContenido: string[];
  /** Texto de ayuda del contenido, con un ejemplo propio del rubro. */
  ayudaContenido: string;
  /** Etiqueta del campo de contenido. */
  etiquetaContenido: string;
  /** Solo farmacia: unidades de concentración del principio activo. */
  unidadesConcentracion?: string[];
}

export const MEDIDAS: Record<TipoNegocio, ConfigMedidas> = {
  BODEGA: {
    unidadesVenta: [
      'Unidad', 'Paquete', 'Lata', 'Botella', 'Caja', 'Bolsa', 'Sachet',
      'Six pack', 'Docena', 'Kilogramo', 'Litro', 'Frasco',
    ],
    unidadesContenido: ['ml', 'L', 'g', 'kg', 'unidades'],
    etiquetaContenido: 'Contenido de cada unidad',
    ayudaContenido: 'Ejemplos: lata de 400 g, botella de 1.5 L, paquete de 6 unidades.',
  },
  FERRETERIA: {
    unidadesVenta: [
      'Unidad', 'Metro', 'Kilogramo', 'Caja', 'Bolsa', 'Saco', 'Rollo',
      'Galón', 'Litro', 'Plancha', 'Varilla', 'Par', 'Juego', 'Ciento',
    ],
    unidadesContenido: ['mm', 'cm', 'm', 'pulgadas', 'g', 'kg', 'ml', 'L', 'galones', 'unidades'],
    etiquetaContenido: 'Medida o contenido',
    ayudaContenido: 'Ejemplos: clavo de 2 pulgadas, saco de 42.5 kg, rollo de 100 m.',
  },
  FARMACIA: {
    unidadesVenta: [
      'Tableta', 'Cápsula', 'Blíster', 'Caja', 'Frasco', 'Ampolla',
      'Sobre', 'Tubo', 'Gotero', 'Inhalador', 'Unidad',
    ],
    unidadesContenido: ['tabletas', 'cápsulas', 'ml', 'g', 'ampollas', 'sobres', 'unidades'],
    etiquetaContenido: 'Contenido del envase',
    ayudaContenido: 'Ejemplos: caja de 100 tabletas, frasco de 120 ml, tubo de 30 g.',
    unidadesConcentracion: ['mg', 'g', 'mcg', 'mg/ml', 'mg/5 ml', '%', 'UI'],
  },
};

export function configMedidas(tipo: string | null | undefined): ConfigMedidas {
  return MEDIDAS[(tipo as TipoNegocio) ?? 'BODEGA'] ?? MEDIDAS.BODEGA;
}

/** Número legible en español: 1.5 → «1.5», 400 → «400». */
function numero(v: unknown): string | null {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) && n > 0 ? String(n) : null;
}

/**
 * Descripción corta de la presentación de un producto, para listas y el
 * punto de venta. Ejemplos:
 *   «Lata · 400 g», «Saco · 42.5 kg», «Tableta · 500 mg · envase de 100 tabletas».
 * Devuelve null si el producto no tiene datos de medida.
 */
export function describirPresentacion(extra: Record<string, unknown> | null | undefined): string | null {
  if (!extra) {
    return null;
  }
  // Productos de ferretería anteriores guardaban «unidadMedida» como texto libre.
  const venta = (extra['unidadVenta'] ?? extra['unidadMedida']) as string | undefined;
  const contenido = numero(extra['contenido']);
  const uContenido = extra['unidadContenido'] as string | undefined;
  const conc = numero(extra['concentracion']);
  const uConc = extra['unidadConcentracion'] as string | undefined;

  const partes: string[] = [];
  if (venta) {
    partes.push(venta);
  }
  if (conc && uConc) {
    partes.push(`${conc} ${uConc}`);
  }
  if (contenido && uContenido) {
    // En farmacia el contenido describe el envase («envase de 100 tabletas»);
    // en los demás rubros, el contenido de la unidad («400 g»).
    partes.push(conc ? `envase de ${contenido} ${uContenido}` : `${contenido} ${uContenido}`);
  }
  return partes.length ? partes.join(' · ') : null;
}

/**
 * Propone la presentación a partir del nombre del producto, para no dejar el
 * formulario vacío en productos antiguos. Ejemplos:
 *   «Arroz Costeño 5 kg»        → Bolsa · 5 kg
 *   «Leche Gloria lata 400 g»   → Lata · 400 g
 *   «Paracetamol 500 mg x 100»  → Tableta · 500 mg · envase de 100 tabletas
 * Solo devuelve lo que puede deducir; el usuario lo revisa antes de guardar.
 */
export function sugerirDesdeNombre(nombre: string, tipo: string | null | undefined): Record<string, unknown> {
  const cfg = configMedidas(tipo);
  const t = ` ${nombre.toLowerCase()} `;
  const r: Record<string, unknown> = {};

  // Cómo se vende: la primera palabra del nombre que coincida con una unidad del rubro
  const palabras: [RegExp, string][] = [
    [/\blatas?\b/, 'Lata'], [/\bbotellas?\b/, 'Botella'], [/\bbolsas?\b/, 'Bolsa'], [/\bpaquetes?\b/, 'Paquete'],
    [/\bcajas?\b/, 'Caja'], [/\bsachets?\b/, 'Sachet'], [/\bsacos?\b/, 'Saco'], [/\brollos?\b/, 'Rollo'],
    [/\bgal[oó]n(es)?\b/, 'Galón'], [/\bfrascos?\b/, 'Frasco'], [/\bsobres?\b/, 'Sobre'], [/\btubos?\b/, 'Tubo'],
    [/\btabletas?\b/, 'Tableta'], [/\bc[aá]psulas?\b/, 'Cápsula'], [/\bampollas?\b/, 'Ampolla'], [/\bjarabe\b/, 'Frasco'],
    [/\bvarillas?\b/, 'Varilla'], [/\bplanchas?\b/, 'Plancha'],
  ];
  const palabra = palabras.find(([re, u]) => re.test(t) && cfg.unidadesVenta.includes(u));
  if (palabra) {
    r['unidadVenta'] = palabra[1];
  }

  const num = (s: string) => Number(s.replace(',', '.'));
  const medida = /(\d+(?:[.,]\d+)?)\s*(kg|g|mg|mcg|ml|l|lt|litros?|m|cm|mm|pulgadas?|"|gal(?:ones)?)\b/.exec(t);
  const porCantidad = /\bx\s*(\d+)\b/.exec(t);

  if (tipo === 'FARMACIA') {
    const conc = /(\d+(?:[.,]\d+)?)\s*(mg\/ml|mg|mcg|g|ui|%)(?![a-z])/.exec(t);
    if (conc) {
      const u = conc[2] === 'ui' ? 'UI' : conc[2];
      r['concentracion'] = num(conc[1]);
      r['unidadConcentracion'] = u;
      r['unidadVenta'] ??= 'Tableta';
    }
    if (porCantidad) {
      const venta = r['unidadVenta'] as string | undefined;
      r['contenido'] = Number(porCantidad[1]);
      r['unidadContenido'] = venta === 'Cápsula' ? 'cápsulas' : venta === 'Tableta' || !venta ? 'tabletas' : 'unidades';
    } else if (medida && /^(ml|l|lt|litros?)$/.test(medida[2])) {
      const ml = /^(l|lt|litros?)$/.test(medida[2]) ? num(medida[1]) * 1000 : num(medida[1]);
      r['contenido'] = ml;
      r['unidadContenido'] = 'ml';
      r['unidadVenta'] ??= 'Frasco';
    }
    return r;
  }

  if (medida) {
    const mapa: Record<string, string> = { l: 'L', lt: 'L', litro: 'L', litros: 'L', '"': 'pulgadas', pulgada: 'pulgadas', gal: 'galones', galones: 'galones' };
    const u = mapa[medida[2]] ?? medida[2];
    if (cfg.unidadesContenido.includes(u)) {
      r['contenido'] = num(medida[1]);
      r['unidadContenido'] = u;
      if (!r['unidadVenta'] && tipo !== 'FERRETERIA') {
        r['unidadVenta'] = u === 'L' || u === 'ml' ? 'Botella' : u === 'kg' || u === 'g' ? 'Bolsa' : 'Unidad';
      }
    }
  } else if (porCantidad && cfg.unidadesContenido.includes('unidades')) {
    r['contenido'] = Number(porCantidad[1]);
    r['unidadContenido'] = 'unidades';
    r['unidadVenta'] ??= 'Paquete';
  }
  return r;
}
