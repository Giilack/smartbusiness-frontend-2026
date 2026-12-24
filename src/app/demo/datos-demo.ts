// Productos ficticios, los mismos de DatosDemo.java en el backend.

/** nombre, categoría, venta, compra, stock, mínimo, semana anterior, semana actual, unidad, contenido, unidad del contenido */
export type Item = [string, string, number, number, number, number, number, number, string, number, string];

export const BODEGA: Item[] = [
  ['Arroz extra 5 kg', 'Abarrotes', 24.9, 20.5, 38, 10, 18, 20, 'bolsa', 5, 'kg'],
  ['Aceite vegetal 900 ml', 'Abarrotes', 9.8, 7.9, 6, 12, 21, 24, 'botella', 900, 'ml'],
  ['Azúcar rubia 1 kg', 'Abarrotes', 4.2, 3.3, 11, 15, 19, 20, 'bolsa', 1, 'kg'],
  ['Leche evaporada 400 g', 'Lácteos', 4.5, 3.7, 72, 24, 34, 36, 'lata', 400, 'g'],
  ['Gaseosa 1.5 L', 'Bebidas', 7.5, 5.6, 48, 12, 18, 31, 'botella', 1.5, 'L'],
  ['Agua sin gas 625 ml', 'Bebidas', 1.8, 1, 90, 24, 30, 33, 'botella', 625, 'ml'],
  ['Fideos spaghetti 500 g', 'Abarrotes', 3.6, 2.7, 55, 15, 16, 17, 'paquete', 500, 'g'],
  ['Atún en trozos 170 g', 'Conservas', 6.9, 5.2, 40, 12, 14, 15, 'lata', 170, 'g'],
  ['Papel higiénico x 4', 'Limpieza', 7.9, 6.1, 33, 10, 17, 9, 'paquete', 4, 'unidades'],
  ['Detergente 750 g', 'Limpieza', 10.5, 8.4, 24, 8, 9, 10, 'bolsa', 750, 'g'],
  ['Galletas de vainilla x 6', 'Snacks', 4.8, 3.5, 60, 18, 20, 22, 'paquete', 6, 'unidades'],
  ['Jabón de tocador 125 g', 'Limpieza', 3.4, 2.4, 45, 12, 11, 12, 'unidad', 125, 'g'],
];

export const FERRETERIA: Item[] = [
  ['Cemento 42.5 kg', 'Construcción', 31.5, 27, 64, 20, 22, 24, 'bolsa', 42.5, 'kg'],
  ['Clavos de 2 pulgadas 1 kg', 'Fijación', 8.5, 6, 5, 8, 12, 14, 'kg', 1, 'kg'],
  ['Pintura látex blanca 4 L', 'Pinturas', 46, 36.5, 18, 6, 6, 9, 'balde', 4, 'L'],
  ['Cinta aislante 18 m', 'Electricidad', 4.5, 2.8, 40, 10, 9, 10, 'rollo', 18, 'm'],
  ['Foco LED 9 W', 'Electricidad', 8.9, 5.7, 52, 15, 14, 15, 'unidad', 1, 'unidades'],
  ['Martillo de carpintero', 'Herramientas', 32, 23, 12, 4, 3, 3, 'unidad', 1, 'unidades'],
];
