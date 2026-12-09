# Accesibilidad en SmartBusiness IA (Entrega 3 · PA3)

Este documento registra la revisión de accesibilidad del sistema y los cambios de diseño que se hicieron a partir de ella. Para la revisión se usaron como lista de verificación las sesiones 10, 11 y 12 del curso: accesibilidad y diseño universal, discapacidades sensoriales, y discapacidades motoras y cognitivas. La referencia técnica es WCAG 2.2, nivel AA.

## 1. Cómo se revisó

| Técnica | Herramienta | Alcance |
| --- | --- | --- |
| Análisis automático | axe-core 4.10.2 (reglas WCAG 2.0, 2.1 y 2.2 A/AA) en Microsoft Edge sin interfaz | 14 pantallas × tema claro y oscuro × paleta original, 3 paletas para daltonismo y alto contraste = 140 combinaciones |
| Contraste | Fórmula de luminancia relativa de WCAG (la misma de WebAIM Contrast Checker) | Todos los tokens de color de `styles.css` |
| Reflujo y zoom | Ancho de 320 px, 390 px con texto al 150 % y 1280 px con texto al 200 % | 11 pantallas por cada configuración; se mide el desplazamiento horizontal de la página |
| Teclado | Recorrido con Tab, Shift+Tab, Enter y Esc; estilo del foco en cada elemento | Inicio de sesión, panel de accesibilidad y diálogos |
| Tamaño de objetivos | Medición de cada control interactivo (mínimo 24 × 24 px, criterio 2.5.8) | Todas las pantallas |
| Daltonismo | Simulación de protanopía, deuteranopía y tritanopía de Chromium (`Emulation.setEmulatedVisionDeficiency`) | Panel y catálogo |

**Resultado inicial:** axe detectó 25 incumplimientos que afectaban a 56 elementos solo en la paleta original (tema claro y oscuro). Al probar las paletas para daltonismo en tema oscuro aparecieron más. Las pruebas manuales encontraron problemas de foco, de reflujo y de tamaño de objetivos que axe no detecta.

**Resultado final:** 0 incumplimientos de axe en las 140 combinaciones. No hay desplazamiento horizontal de la página en ninguna de las 33 combinaciones de ancho y tamaño de texto. Todos los elementos que reciben foco muestran un contorno visible.

## 2. Hallazgos y correcciones

Severidad según la escala de Nielsen (1 = cosmético … 4 = catastrófico). P = perceptible, O = operable, C = comprensible, R = robusto.

| ID | POUR | Criterio WCAG | Hallazgo (antes) | Corrección (después) | Sev. |
| --- | --- | --- | --- | --- | --- |
| A01 | P | 1.4.3 Contraste | Botones verdes «Nueva venta» y «+ Nuevo negocio»: texto blanco sobre `#12b76a`, **2,62:1** | Verde `#0a7d48`, **5,20:1** | 3 |
| A02 | P | 1.4.3 Contraste | Etiquetas de estado: verde **3,17:1**, rojo **3,97:1**, azul **4,35:1** | `#067a46` 4,89:1 · `#c01c1c` 5,04:1 · `#1d4ed8` 5,64:1 | 3 |
| A03 | P | 1.4.3 Contraste | Tema oscuro: botones rojos «Desactivar» y «Quitar» con texto blanco sobre `#f0716f`, **2,88:1** | Nuevo token `--c-on-accent`: texto oscuro `#12142a`, **6,29:1** | 3 |
| A04 | P | 1.4.3 Contraste | Paletas para daltonismo en tema oscuro: acentos oscuros sobre fondo oscuro (p. ej., `#2449a0` sobre `#10121f`, **2,25:1**) | Variantes oscuras propias de cada paleta (p. ej., `#7fa8ff`, **7,93:1**) | 3 |
| A05 | P | 1.4.3 Contraste | Tema oscuro: burbuja del usuario en el chat con texto blanco sobre `#8286ef`, **3,18:1** | Texto `--c-primary-contrast`, **5,70:1** | 2 |
| A06 | P | 1.4.1 Uso del color | Enlace «Regístrate» distinguido del texto solo por el color (**1,1:1** frente al texto que lo rodea) | Los enlaces dentro de un párrafo van subrayados | 2 |
| A07 | P | 1.4.1 Uso del color | Estados que dependían del color: ALERTA/CRÍTICO, cambio de demanda (verde/rojo), tipo de movimiento, punto de color de las notificaciones y borde rojo de los campos con error | Cada estado lleva un ícono de forma distinta y un texto («Sube», «Baja», «CRÍTICO», «Stock bajo», «⚠ Ingresa…»), además del color | 3 |
| A08 | O | 2.4.7 Foco visible · 1.4.11 | Campos de texto con `outline: none` y un halo `#eceeff` sobre blanco (**1,15:1**): el foco era casi invisible | Contorno índigo de 3 px (5,98:1). Opción «Foco reforzado» con anillo negro y amarillo | 3 |
| A09 | P | 1.4.10 Reflujo | Productos se desplazaba horizontalmente 343 px a 320 px de ancho y 394 px con texto al 200 %. Personal (58 px) y Mis negocios (32 px) también, con texto al 150 % | La tabla se desplaza dentro de su marco; las acciones y la barra superior pasan a otra línea. Desplazamiento de la página: 0 px | 3 |
| A10 | O | 2.5.8 Tamaño del objetivo | Casillas «Solo stock bajo» y «Mostrar contraseñas» con 22 px de alto | Área de 44 px de alto (casilla de 22 px) | 1 |
| A11 | P · R | 1.3.1 Información y relaciones | Sabi (Gemini) mostraba el Markdown sin procesar (`###`, `**`). El lector de pantalla leía «asterisco asterisco» | La respuesta se convierte en `h3`, `ol`/`ul` y `strong` sin usar `innerHTML` | 2 |
| A12 | O | 2.2.1 Tiempo ajustable | Las notificaciones se cerraban solas a los 4 s. Una persona sorda depende solo de la vista y puede no estar mirando en ese momento | 5 s y 8 s por defecto. Opción «Avisos visuales reforzados»: no se cierran solas, son más grandes y destellan una vez | 2 |
| A13 | P | Sesión 11: más de un canal | Las respuestas largas de Sabi solo podían leerse | Botón «Escuchar respuesta» y opción para leer cada respuesta automáticamente (voz del navegador). El texto sigue visible | 1 |
| A14 | O | 2.1.1 Teclado | El panel de accesibilidad solo se abría buscándolo con Tab al final de la página | Atajo Alt + 0 desde cualquier pantalla. Esc lo cierra y devuelve el foco | 1 |
| A15 | P · R | 1.3.1 Información y relaciones | Las tablas que devuelve Gemini se mostraban como texto con barras verticales («\| Producto \| Stock \|») | Se convierten en una tabla HTML con encabezados de columna (`th scope="col"`), con desplazamiento propio en móvil; también se quitan las líneas `---` y los asteriscos de cursiva | 2 |

## 3. Qué ofrece el sistema a cada grupo de usuarios

### Discapacidad visual: visión baja
- Tamaño de texto al 100, 125, 150 y 200 %. Toda la tipografía usa `rem`, así que la interfaz crece completa y no aparece desplazamiento horizontal.
- Modo de alto contraste (texto `#111` sobre blanco y bordes `#555`) y tema oscuro.
- Foco siempre visible y opción de foco reforzado de dos colores (2.4.13).
- Lectura en voz alta de las respuestas de Sabi.
- Etiquetas visibles en todos los campos, encabezados jerárquicos, enlace para saltar al contenido y nombres accesibles en los botones de solo ícono.

### Discapacidad visual: daltonismo
- No se usa solo el color: cada estado combina color, ícono de forma distinta y texto.
- Tres paletas alternativas (protanopía, deuteranopía y tritanopía), en tema claro y en tema oscuro, con contraste de al menos 4,5:1.
- Se verificó con la simulación de deficiencias de color del navegador: los estados se siguen distinguiendo por el ícono y el texto.

### Discapacidad auditiva
- SmartBusiness no emite sonidos: toda la información se presenta por escrito.
- Avisos visuales reforzados: notificaciones grandes, que destellan una vez (salvo que se reduzcan las animaciones) y que permanecen hasta que el usuario las cierra.
- Cada notificación indica su tipo con texto («Completado:», «Error:», «Atención:», «Información:») e ícono, y se anuncia a las tecnologías de apoyo (`role="alert"`).
- La lectura en voz alta de Sabi es opcional y nunca reemplaza al texto: lo que se oye es lo mismo que se ve, como un subtítulo permanente.
- Lenguaje claro en los mensajes de error («Solo hay 33 en stock…»).

### Discapacidades motoras y cognitivas (sesión 12)
- Objetivos táctiles de 44 px de alto como mínimo.
- Todo se opera con teclado, con atajos documentados (tecla ?).
- No hay gestos de arrastre ni menús que dependan del cursor.
- Confirmación y «Deshacer» ante acciones destructivas.
- Opciones para reducir animaciones y aumentar el espaciado de lectura.

## 4. Archivos modificados

| Archivo | Cambio |
| --- | --- |
| `src/styles.css` | Tokens de color accesibles, `--c-on-accent`, variantes oscuras de las paletas, foco de campos, foco reforzado, avisos visuales, reflujo de tablas y cuadrículas, subrayado de enlaces en texto, ícono en los errores |
| `src/app/shared/components/accessibility/accessibility.ts` | Opciones nuevas (foco reforzado, avisos visuales, lectura en voz alta), agrupadas por necesidad; atajo Alt + 0 |
| `src/app/core/services/toast.service.ts` y `shared/components/toast/toast.ts` | Notificaciones persistentes en modo de avisos visuales e ícono por tipo |
| `src/app/features/asistente/*` | Respuesta estructurada (`formato-respuesta.ts`: títulos, listas, negritas y tablas), lectura en voz alta y contraste de la burbuja |
| `src/app/features/dashboard/dashboard.html`, `productos/producto-list/*`, `inventario/inventario.html` | Íconos y texto en los estados |
| `src/app/features/empleados/empleado-list/empleado-list.css`, `negocios/negocio-list/negocio-list.css`, `cuenta/cuenta.css` | Reflujo y tamaño de los objetivos |
| `src/app/core/icons.ts`, `shared/components/shortcuts-help/shortcuts-help.ts` | Íconos nuevos y atajo Alt + 0 en la ayuda |

## 5. Comparación antes y después

Para documentar el diseño anterior se reconstruyó la versión recibida (commit `da4618b` sin las mejoras de la entrega 3); axe repitió exactamente el resultado inicial (25 incumplimientos, 56 elementos). Las capturas comparativas de ambas versiones están en la sección 10.16 del Informe 3.

## 6. Cómo repetir la verificación

1. Levanta el backend y el frontend.
2. Abre el panel **Accesibilidad** con Alt + 0 y prueba cada opción. Recarga la página para comprobar que la preferencia se guarda; pulsa «Restablecer».
3. Con axe DevTools o Lighthouse, analiza cada pantalla en tema claro y oscuro y con cada paleta.
4. Con el zoom del navegador al 200 % y con una ventana de 320 px de ancho, recorre todas las pantallas: no debe aparecer barra de desplazamiento horizontal en la página.
5. En las herramientas de desarrollo de Chrome o Edge, ve a *Rendering* → *Emulate vision deficiencies* y revisa el panel y el catálogo.
6. Recorre el inicio de sesión, el punto de venta y el panel de accesibilidad solo con el teclado.

## 7. Limitaciones

- No se probó con lectores de pantalla reales (NVDA, VoiceOver) ni con personas con discapacidad. Las herramientas automáticas detectan solo una parte de los problemas, por lo que estas pruebas siguen pendientes.
- La voz de la lectura en voz alta depende de las voces instaladas en el navegador y el sistema operativo.
- El sistema no incluye videos, así que no se requieren subtítulos ni interpretación en lengua de señas. Si en el futuro se agregan tutoriales en video, deberán llevar subtítulos revisados y, de ser posible, interpretación en lengua de señas peruana (Ley 29535).
- El contenido que genera Gemini puede variar. Se estructura en la interfaz, pero su claridad depende del modelo.
