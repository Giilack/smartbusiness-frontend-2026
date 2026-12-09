/**
 * Convierte el Markdown básico que devuelve Gemini (###, **negrita**, listas)
 * en bloques estructurados que la plantilla pinta con etiquetas semánticas
 * (h3, ul/ol, li, strong). Así el lector de pantalla anuncia encabezados y
 * listas en lugar de leer «asterisco asterisco», y quien tiene visión baja no
 * ve símbolos sueltos. No se usa innerHTML: todo el texto se interpola.
 */
export interface Parte {
  texto: string;
  negrita: boolean;
}

export type Bloque =
  | { tipo: 'titulo'; partes: Parte[] }
  | { tipo: 'parrafo'; partes: Parte[] }
  | { tipo: 'lista'; ordenada: boolean; items: Parte[][] }
  | { tipo: 'tabla'; cabecera: Parte[][]; filas: Parte[][][] };

/** Celdas de una fila Markdown «| a | b |». */
function celdas(linea: string): Parte[][] {
  return linea
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => partesEnLinea(c.trim()));
}

const SEPARADOR = /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/;

export function partesEnLinea(linea: string): Parte[] {
  const partes: Parte[] = [];
  const re = /\*\*(.+?)\*\*/g;
  let ultimo = 0;
  for (let m = re.exec(linea); m; m = re.exec(linea)) {
    if (m.index > ultimo) partes.push({ texto: linea.slice(ultimo, m.index), negrita: false });
    partes.push({ texto: m[1], negrita: true });
    ultimo = m.index + m[0].length;
  }
  if (ultimo < linea.length) partes.push({ texto: linea.slice(ultimo), negrita: false });
  // Los asteriscos sueltos (cursiva *x*, también cuando la cursiva abarca
  // varias negritas) se quitan para que no se vean ni se lean en voz alta.
  return partes.map((p) => ({ ...p, texto: p.texto.replace(/\*/g, '') })).filter((p) => p.texto !== '');
}

export function formatearRespuesta(texto: string): Bloque[] {
  const bloques: Bloque[] = [];
  let parrafo: string[] = [];

  const cerrarParrafo = () => {
    if (parrafo.length) {
      bloques.push({ tipo: 'parrafo', partes: partesEnLinea(parrafo.join(' ')) });
      parrafo = [];
    }
  };

  for (const cruda of texto.split(/\r?\n/)) {
    // Gemini a veces escapa símbolos (\*, \_, \#): se quita la barra invertida
    const linea = cruda.trim().replace(/\\([*_#|`~-])/g, '$1');
    if (!linea) {
      cerrarParrafo();
      continue;
    }
    // Líneas horizontales (---, ***, ___) no aportan contenido
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(linea)) {
      cerrarParrafo();
      continue;
    }
    // Tablas Markdown: la primera fila es la cabecera y se ignora la fila «|---|»
    if (linea.startsWith('|')) {
      cerrarParrafo();
      if (SEPARADOR.test(linea)) continue;
      const previo = bloques.at(-1);
      if (previo?.tipo === 'tabla') {
        previo.filas.push(celdas(linea));
      } else {
        bloques.push({ tipo: 'tabla', cabecera: celdas(linea), filas: [] });
      }
      continue;
    }
    const titulo = /^#{1,6}\s+(.*)$/.exec(linea);
    const vineta = /^[*\-•]\s+(.*)$/.exec(linea);
    const numero = /^\d+[.)]\s+(.*)$/.exec(linea);
    if (titulo) {
      cerrarParrafo();
      bloques.push({ tipo: 'titulo', partes: partesEnLinea(titulo[1].replace(/\*\*/g, '')) });
    } else if (vineta || numero) {
      cerrarParrafo();
      const ordenada = !!numero;
      const item = partesEnLinea((vineta ?? numero)![1]);
      const previo = bloques.at(-1);
      if (previo?.tipo === 'lista' && previo.ordenada === ordenada) {
        previo.items.push(item);
      } else {
        bloques.push({ tipo: 'lista', ordenada, items: [item] });
      }
    } else {
      parrafo.push(linea);
    }
  }
  cerrarParrafo();
  return bloques;
}

/** Texto limpio, sin símbolos de Markdown, para la lectura en voz alta. */
export function textoPlano(texto: string): string {
  return formatearRespuesta(texto)
    .map((b) =>
      b.tipo === 'lista'
        ? b.items.map((i) => i.map((p) => p.texto).join('')).join('. ')
        : b.tipo === 'tabla'
          ? b.filas.map((f) => f.map((c, k) => (b.cabecera[k] ?? []).map((p) => p.texto).join('') + ': ' + c.map((p) => p.texto).join('')).join(', ')).join('. ')
          : b.partes.map((p) => p.texto).join(''),
    )
    .join('. ');
}
