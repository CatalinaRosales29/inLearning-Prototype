# Prototipo funcional · Gestión Académica multi-institución (inLearning)

Prototipo en **HTML, CSS y JavaScript puro** (sin frameworks ni dependencias) construido a partir del
handoff de Claude Design (`../Gestion Academica v2.dc.html`, `../Login inLearning.dc.html`,
`../Ingreso Zegel.dc.html`, `../PSelect.dc.html`, `../Paginator.dc.html` y `../README.md`).

## Cómo ejecutarlo

No requiere instalación ni compilación.

- **Opción 1:** abrir `index.html` con doble clic (Chrome, Edge o Firefox actualizados).
- **Opción 2 (recomendada):** servir la carpeta con cualquier servidor estático, por ejemplo
  `npx serve .` o la extensión *Live Server* de VS Code, y abrir `http://localhost:…/index.html`.

Las fuentes del Design System (Montserrat, Mulish, Boldonse y Urbanist) se cargan desde Google Fonts:
sin conexión el navegador usará una fuente de sistema.

## Flujo

1. `index.html` · **Login inLearning** (credenciales de demo ya cargadas; valida correo y contraseña). El desplegable
   «Perfil de acceso» elige con cuál de los 4 perfiles se ingresa (ver *Perfiles y permisos*).
2. `seleccion-institucion.html` · **Selección de institución** → transición de marca → el sistema de la
   institución se carga en un iframe (`gestion-academica.html?inst=zegel|idat|ca|its`).
   El botón «Malla» de la barra superior (antes «Volver a la malla» al pie del menú lateral) regresa al selector; «Dashboard de dirección» abre el sistema con el tema Zegel.
   El login, «Dashboard de dirección» y «Configuración» usan la misma transición con la marca inLearning (`js/components/ingreso.js`).
3. `gestion-academica.html` · **Gestión académica**:
   - Dashboard (Inicio): filtros generales Sede y Periodo. Sede actualiza todos los indicadores, gráficos y tablas.
   - Programación: Promociones (filtros, búsqueda, paginación, nueva / editar / duplicar promoción),
     Secciones y Horarios.
   - Matrícula: Registro de permisos (listado, filtros, eliminación y formulario en 5 variantes de diseño),
     Generación de carga hábil (filtros en una fila con periodo bloqueado; pestañas Criterios · Datos a procesar · Lista de alumnos · Resultados del proceso, con proceso simulado), Matrícula Batch › Pre - Matrícula Masiva
     (filtros, promoción de origen, destino por sección, validación y ejecución con resultados), Pre Inscripción / Alumnos Nuevos
     (pantalla «Pre-Matrícula / Alumnos Nuevos»: búsqueda de alumno; ficha del alumno; promoción y sección con buscador; condiciones
     comerciales cuyos checks activan descuentos; pestañas Cursos Preinscritos · Pagante —tarifario y facturación— · Descuentos disponibles;
     validación, confirmación con resumen y toast de éxito) y el resto de opciones como pantalla
     «no forma parte de este prototipo», tal como en el diseño.
   - Interface › Actualización de Interface: Proceso de Unificación de Interface (abre vacía; búsqueda de alumno con
     autocompletado y estado «sin resultados»; la ficha de última matrícula y las cuotas aparecen solo con un alumno válido; cuotas con selección —las cobradas no se pueden marcar—,
     vista previa de la cuota unificada, Grabar y Ejecutar Unificación con confirmación).
   - Matrícula › Distribución entre grupos: promoción con buscador; paneles de origen y destino con aula, cupos, búsqueda y
     selección múltiple; traslado en ambos sentidos (valida los cupos y marca «Nuevo»); barra fija con Descartar y Guardar.
     Con traslados pendientes, la promoción y los grupos quedan bloqueados.
   - Matrícula › Cambio de Horario / Frecuencia: alumno por código, DNI o apellidos; cursos con horario editable desde un panel
     lateral (bloquea los bloques sin vacantes o con cruce de horario); cambio de sección completa; barra fija con Descartar y Guardar.
   - Matrícula › Consultas › Alumnos Matriculados en Extensión: pantalla «Seguimiento de Retiros y Retención por Aula». Filtros en una
     fila (se aplican con «Aplicar filtros»; el rango de fechas filtra por fecha de retiro), tres tarjetas de resumen, tabla ordenada por
     tasa de retiro, panel lateral con los alumnos retirados del aula y exportación a CSV. Los umbrales de alerta (6 % y 12 %) están en
     `NIVELES` de `js/modules/matricula/retiros-aula.js`.
   - Menú lateral único (P3): Dashboard (sin encabezado) y secciones DESCUENTOS (Descuentos y Beneficios),
     MATRÍCULA (Matrícula, GUPTA, R.Académicos, Consultas e Interface) y PROGRAMACIÓN (Programación y Reportes), con submódulos desplegables (› cerrado / ⌄ abierto) y vistas internas
     con círculo (○), relleno en la vista activa.
   - Descuentos, Beneficios y Reportes: submódulos simulados con opciones de ejemplo; cada una abre la pantalla
     «no forma parte de este prototipo».
   - Configuración (desde el desplegable de perfil del navbar; ya no está en el menú lateral, la barra
     de íconos ni las pestañas) › Formularios: estilo de color, estilo de contenedores (con o sin sombras), navegación (P1 / P2 / P3),
     y variante del formulario de permisos. Se guardan en `localStorage`.

- **Modo de visualización** (Configuración › Formularios en cada institución y Configuración general › Visualización; `js/components/vista-modo.js`):
  *Vista mejorada* (por defecto) muestra en el área de contenido un estado vacío «pendiente de estructura funcional», sin tocar
  menú lateral, barra superior ni navegación; *Propuesta UX* muestra todo el flujo construido. Se guarda en `localStorage`
  (`inlearning.ui.vistaModo`) y lo comparten ambas páginas. Excepción: el Dashboard y las vistas de administración
  (Usuarios, Roles y Auditoría) se muestran y funcionan igual en ambos modos.

Los datos son de demostración (`js/data/*.mock.js`) y viven en memoria: al recargar se restauran.

## Perfiles y permisos

Todo se define en [`js/data/accesos.mock.js`](js/data/accesos.mock.js) (sedes por institución y perfiles) y lo
aplica [`js/core/access.js`](js/core/access.js). La interfaz es la misma para todos: solo cambian los datos y las opciones disponibles.

| Perfil | Alcance | Módulos | Acciones restringidas |
|---|---|---|---|
| Administrador general | Todas las instituciones y sedes | Todos | Ninguna |
| Administrador de una sede | Zegel IPAE: Lima Centro | Sin Interface, Matrícula Batch ni Configuración | No crea ni duplica promociones; no elimina permisos |
| Administrador de múltiples sedes | Zegel IPAE: Lima Centro, Lima Norte y Callao | Sin Interface, Matrícula Batch ni Configuración | No elimina permisos |
| Administrador de múltiples instituciones | IDAT y Zegel IPAE completas | Sin Configuración | Ninguna |

- Al abrir el sistema los datos se recortan a las sedes autorizadas (`App.access.abrir`): lo demás no llega a las pantallas.
- `?inst=` con una institución no autorizada abre la primera permitida y avisa. Sin sesión, todo lleva al login.
- Los cambios hacia un módulo, opción o sede sin permiso se revierten (`middleware`), y las acciones se validan antes de ejecutarse (`guard`).
- Es una simulación en el navegador: en producción, el backend debe autenticar, autorizar y filtrar cada petición.

## Estructura

```
prototipo/
├─ index.html                    Login
├─ seleccion-institucion.html    Selector de institución + transición
├─ gestion-academica.html        Sistema (shell + módulos)
├─ assets/img/                   Imágenes y logos del handoff
├─ css/
│  ├─ base/        reset, color, espaciado y tipografía (tokens del Design System), temas por institución (roles --zg-*)
│  ├─ components/  botones, formularios, PSelect, paginador, tablas, modales, mensajes, encabezados
│  ├─ layout/      shell: rail de íconos, menú lateral, navbar, menús, contenido
│  └─ pages/       estilos propios de cada pantalla/módulo
├─ js/
│  ├─ core/        utilidades: DOM + diff (morph), store, eventos declarativos, formato, storage, responsive, íconos (librería Figma «Icon library / Outline»)
│  ├─ data/        datos mock (sustituibles por servicios HTTP)
│  ├─ components/  PSelect (opción `search`: buscador dentro del desplegable), Paginator, feedback (notificaciones: toast, in-line, alert banner),
│  │               studentSearch (búsqueda de alumno + ficha, compartida por Interface y Pre-Matrícula), tooltip, piezas UI
│  ├─ layout/      navegación, rail, sidebar, navbar, notificaciones
│  ├─ modules/     dashboard · programacion · matricula · configuracion · otros
│  ├─ app/         estado inicial y arranque de gestion-academica.html
│  └─ pages/       lógica de login y selector
```

### Cómo funciona (y su equivalente en Angular)

| Prototipo | Angular |
|---|---|
| `App.createStore` (`js/core/store.js`) con el estado de `js/app/gestion-state.js` | Servicio de estado (signals / BehaviorSubject / NgRx) |
| `css/components/surface.css` (`--surface-*`) + `data-sombras`: superficie única de los contenedores de todas las vistas | Mismo CSS global + `HostBinding` |
| Cada módulo expone `render(state)` que devuelve HTML | Componente con su plantilla |
| `data-click="accion:arg"`, `data-input`, … + `App.actions.register` | `(click)="accion(arg)"`, `(input)` … |
| `App.morph` (actualiza solo lo que cambió del DOM) | Detección de cambios de Angular |
| `js/components/pselect.js`, `paginator.js` | `p-select` / `p-paginator` de PrimeNG o componentes propios |
| `js/data/*.mock.js` | Servicios HTTP |
| `js/core/responsive.js` | `BreakpointObserver` (CDK) + directiva para `data-label` / `is-cards` |
| Ruteo por estado (`tab`, `view`, `matItem`, `mview`) en `js/app/gestion-app.js` | `Router` con rutas por módulo |
| `css/base/colors.css` + roles `--zg-*` + `data-theme` / `data-flat` | Mismo CSS global + `HostBinding` de atributos |

Convenciones: un archivo por componente o pantalla, clases CSS con prefijo por módulo
(`.perm-…`, `.ch-…`, `.dash-…`, `.cfg-…`, `.hor-…`), estilos sin `style` en línea salvo valores calculados
(anchos de barras, colores por fila, posiciones de tooltips).

## Responsive

El diseño de escritorio es la base; las media queries solo adaptan hacia abajo. Cada archivo CSS tiene al final su
bloque `Responsive`, junto al componente o pantalla que adapta.

| Corte | Qué cambia |
|---|---|
| ≥ 1200px | Escritorio y laptop: distribución original |
| ≤ 1199px | Contenido a una columna y tablas anchas (`.tbl--ancha`) como tarjetas |
| ≤ 1023px | Tablet: el menú lateral es un panel deslizable con todos los módulos; controles táctiles de 40–44px |
| ≤ 767px | Móvil: distribución vertical, todas las tablas como tarjetas y formularios en modal a pantalla completa |
| ≤ 559px / ≤ 479px / ≤ 359px | Ajustes finos para pantallas estrechas |

Las tarjetas KPI usan `@container` (dependen del ancho de su contenedor, no del de la ventana).

- **`js/core/responsive.js`** (`App.responsive`) comparte los cortes con el JS. Después de cada render copia el título de
  cada columna en `data-label` y pone `is-cards` a las tablas que toca mostrar como tarjetas, manteniendo sus roles ARIA.
- **Tabla nueva:** no requiere nada en móvil. Si no cabe por debajo de 1200px, agregar `tbl--ancha`. Las tablas de pocas
  columnas que se leen bien en móvil llevan `tbl--par` y no se convierten.
- **Navegación:** en ≤ 1023px se muestra siempre el menú único, sin cambiar la preferencia guardada en Configuración.
  Se abre con el botón de menú y se cierra con Escape, el fondo, la «×» o al elegir una opción (`state.navOpen`).
- **Alturas y anchos:** usar `min()`, `max()`, `clamp()` y `minmax(0, 1fr)` en vez de medidas fijas.

## Sistema de color (Design System)

Todos los colores oficiales (`design-tokens.tokens_color.json`) están en
[`css/base/colors.css`](css/base/colors.css), que se carga en las tres páginas antes que el resto.
Ningún otro CSS, JS ni HTML escribe colores: usan esas variables.

| Grupo | Variables |
|---|---|
| Neutros | `--color-white`, `--color-gray-50…900` |
| Marca por institución | `--color-zegel-*`, `--color-idat-*`, `--color-corriente-*`, `--color-its-*`, `--color-cdi-*`, `--color-inlearning-orange-*` / `-violet-*` |
| Estados | `--color-info-*`, `--color-success-*`, `--color-warning-*`, `--color-error-*` (surface · border · main · optional/text) |
| Idioma inLearning | `--color-idioma-primary-*`, `-dark-*`, `-neutral-*`, `-accent-*` |
| Transparencias | `--color-alpha-<grupo>-8/16/24/32` |
| Complementarios y otros | `--color-slate-50/500` … `--color-rose-50/500`, `--color-overlay-56`, `--color-notification` |
| Composiciones | `--gradient-sel-*`: degradados del selector armados solo con los tokens anteriores |

Cada institución asigna sus roles de interfaz (`--zg-primary`, `--zg-accent`, `--zg-tint`…) a sus
propios tokens en [`css/base/themes.css`](css/base/themes.css). Por eso los componentes no cambian
al cambiar de institución. Los roles que definen las cuatro instituciones se usan sin valor de respaldo
(`var(--zg-accent)`); solo llevan respaldo los que Zegel no define (degradados, imagen de portada, logo alterno).

Criterio aplicado (por función, según la descripción de cada token):

| Función | Token |
|---|---|
| Principal, activo y foco | `<institución>-500` |
| Acento de texto y enlaces | `<institución>-600` (500 si la escala no tiene 600) |
| Hover | `<institución>-400` |
| Fondo suave / seleccionado | transparencia `<institución>` 8 % · `<institución>-50` |
| Acento claro (series, anillos) | `<institución>-200` (`-100` en anillos de Corriente e ITS) |
| Títulos y texto activo · texto · secundario · terciario · íconos y ayudas · deshabilitado | gray-900 · 800 · 700 · 600 · 500 · 400 |
| Bordes de campo · divisores y líneas · hover sobre blanco · fondo general | gray-300 · 200 · 100 · 50 |
| Estados: fondo · borde · ícono y relleno · texto oscuro sobre fondo suave | surface · border · main · optional (warning: text) |
| Fondo de modales · velo oscuro de portada | overlay 56 % |
| Sidebar (fondo) | `<institución>-900`: zegel-900 · idat-900 · corriente-900 · its-900 |
| Fondos oscuros (portada, selector) | gray-800 / gray-900 |
| Degradado primario | Zegel e IDAT `500→600` · Corriente e ITS `500→400` |
| Texto y líneas sobre fondo oscuro | white · gray-200/300/400/500 · `alpha-white-8…32` |
| Brillo de modal · sombra de color en gráficos | transparencia `<institución>` 16 % · 32 % |
| Sombras neutras | `alpha-black-8/16/24/32` (opacidad más cercana) |
| Embudo (3 anillos) | Zegel 200/400/500 · IDAT 200/300/400 · Corriente e ITS 100/200/300 |
| Categorías | info · pink-50/500 · success · warning (surface + texto) |
| Login (inLearning) | `inlearning-orange-*` · `idioma-accent-*` |

Si varios tokens encajan en la misma función, se usa el de valor más cercano al original.

No hay colores fuera del sistema: ningún archivo distinto de `colors.css` contiene hexadecimales,
`rgba()` ni tokens `--color-custom-*`. Para comprobarlo:

```bash
grep -rnE "#[0-9a-fA-F]{3,8}\b|rgba?\(|--color-custom-" css js *.html | grep -v base/colors.css
```

## Sistema de espaciado (Design System)

Una sola escala, común a todas las instituciones, en
[`css/base/spacing.css`](css/base/spacing.css) (se carga en las tres páginas justo después de `colors.css`).
Todo `padding`, `margin` y `gap` del proyecto, y los roles de espaciado del tema
(`--zg-navpad`, `--zg-navbp`, `--zg-search-pad`, `--zg-sec-pad`, `--zg-sec-gap`), usan estos tokens.

| N.º | Token | Valor |
|---|---|---|
| 1 | `--spacing-xx-sm` | 4px |
| 2 | `--spacing-x-sm` | 8px |
| 3 | `--spacing-sm` | 12px |
| 4 | `--spacing-md` | 16px |
| 5 | `--spacing-big` | 20px |
| 6 | `--spacing-x-big` | 24px |
| 7 | `--spacing-xx-big` | 28px |
| 8 | `--spacing-xxx-big` | 32px |
| 10 | `--spacing-lg` | 40px |
| 12 | `--spacing-x-lg` | 48px |
| 16 | `--spacing-xx-lg` | 64px |
| 20 | `--spacing-xxx-lg` | 80px |

Reglas:
- Márgenes negativos: `calc(var(--spacing-…) * -1)`.
- Más de 80px: suma de tokens, p. ej. `calc(var(--spacing-xxx-lg) + var(--spacing-md))` = 96px.
- Solo se permiten literales menores a 4px (1–3px): son ajustes ópticos (compensar un borde), no espaciado.
- Los valores que estaban fuera de la escala se llevaron al token más cercano, y los empates hacia arriba
  (5→4, 6→8, 7→8, 9→8, 10→12, 11→12, 13→12, 14→16, 18→20, 19→20, 21→20, 22→24, 30→32, 34→32, 42→40, 46→48, 56→64, 60→64).

Comprobación (no debe devolver nada):

```bash
grep -rnE "(^|[\s{;])(padding|margin|gap|row-gap|column-gap)[a-z-]*\s*:[^;}]*\b([4-9]|[1-9][0-9]+)px" css | grep -v base/spacing.css
```

## Sistema tipográfico (Design System)

Todos los tokens tipográficos oficiales (`design-tokens.tokens.json`) están en
[`css/base/typography.css`](css/base/typography.css), que se carga en las tres páginas. Ningún otro CSS
declara tamaños, pesos, alturas de línea, espaciados ni familias: usan esas variables.

| Grupo | Variables |
|---|---|
| Familias | `--font-family-heading` (Montserrat) · `--font-family-body` (Mulish) · `--font-family-brand-display` (Boldonse) · `--font-family-brand-text` (Urbanist) |
| Pesos | `--font-weight-regular` 400 · `--font-weight-medium` 500 (solo headings) · `--font-weight-semibold` 600 · `--font-weight-bold` 700 |
| Heading desktop | `--font-size-h1…h5`, `--line-height-h1…h5`, `--letter-spacing-h1…h5` (40/32/24/20/16) |
| Heading mobile | `--font-size-h1-mobile…h4-mobile` (32/24/20/16) y sus alturas y espaciados |
| Body | `text-lg` 16 · `text-md` 14 · `text-sm` 12 · `caption` 12 (+0.48) · `tab-label` 10 · `--text-decoration-link` |
| Idioma inLearning | `brand-xl…2xs` (40→14), `brand-paragraph`, `brand-caption`, `brand-tab-label` |
| Estilos compuestos | `--text-h3-bold`, `--text-md-semibold`, `--text-caption`, `--text-brand-header-xl`, … (shorthand `font`) |

Uso:

```css
.mi-titulo { font: var(--text-h5-bold); letter-spacing: var(--letter-spacing-h5); }
.mi-badge.is-on { font-weight: var(--font-weight-semibold); }
```

### Correspondencia aplicada (por función)

| Elemento | Token |
|---|---|
| Título principal de pantalla (Promociones, Configuración, Bienvenid@, Nuevo permiso…) | Heading 3 bold |
| Cifras destacadas grandes (KPI, total de ingresos) | Heading 3 bold |
| Cifras medianas (deuda total, % del embudo) | Heading 4 bold |
| Títulos de modal, panel, tarjeta y sección; marca del menú lateral; cifras pequeñas | Heading 5 bold |
| Nombre destacado en tarjeta (solicitante, tipo de solicitante) | Text large semibold |
| Contenido, celdas, campos, opciones, menús, pestañas, navegación, mensajes | Text primary regular |
| Etiquetas de campo, botones, enlaces de acción, nombres en listas, texto del alert banner | Text primary semibold |
| Descripciones de tarjeta, metadatos, migas de pan, ayudas, errores de campo, paginación | Text secondary regular |
| Chips, contadores, insignias, leyendas destacadas | Text secondary semibold / bold |
| Encabezados de tabla, rótulos en mayúsculas (sección del menú, «PASO 1 DE 4») | Caption |
| Contadores de notificación | Label tab bar |
| Login y selector: titulares | inLearning header (Boldonse): xl en «Hola, Andrea», md en títulos del login |
| Login y selector: rótulos destacados, nombre de institución, «Ingresando a…» | inLearning caption (Urbanist 700) |
| Login y selector: textos pequeños y pie | inLearning paragraph / caption / link |
| Login y selector: formulario y descripciones | Body (Mulish), porque el idioma inLearning no define texto regular de 14–16px |

Reglas de ajuste: los tamaños sin token pasaron al nivel correspondiente según su función
(13px → 14px en contenido y controles, 12px en metadatos; 11px → 12px, o 10px en contadores; 15px → 14px, o 16px en nombres destacados y títulos de sección), el peso 300 pasó a
regular (400) y el 500 a semibold (600).

## Íconos (Design System)

Única librería de íconos: [`js/core/icons.js`](js/core/icons.js), con los SVG originales de
**Icon library / Outline** del archivo de Figma *Design System EVA 2.0* (página «Icons», frame `341:16412`).
No se usan Lucide ni otras librerías.

- Los íconos son de 20×20 y de trazado relleno, tal como en Figma. Se conservan sus nombres
  (`menu-burger`, `angle-small-down`…) y sus trazados. Solo se quitó el `clipPath` del marco 20×20
  y el color fijo `#737373` pasó a `currentColor`, para que el color lo den el CSS y el tema de cada institución.
- Se usan igual que antes: `App.icon('search', 17)` o `<i data-icon="mail" data-size="17">`. El código
  puede usar sus claves de siempre (tabla `ALIAS`) o el nombre original de Figma.
- Para agregar un ícono: exportarlo de Figma como SVG, pegar sus `<path>` en `FIGMA` con su nombre
  original y, si hace falta, añadir su clave en `ALIAS`.

**Sin equivalente en Figma** (se mantienen los íconos anteriores, de trazo, hasta que Diseño los agregue):
doble check · «!» sin círculo (pasos con error) · triángulo de advertencia ·
flecha diagonal ↗ (KPIs) · grupo de personas (Matrícula en la barra, Secciones, Distribución entre grupos) ·
tabla con «+» (Carga Hábil Extensión) · ciclo con play (Proceso de Matrícula) · flechas ⇄ (Traslados internos) ·
calendario con reloj (Pre Matrícula) · columnas (Distribución entre secciones).

## Notificaciones (Design System)

Única vía para los mensajes del sistema: [`js/components/feedback.js`](js/components/feedback.js) y
[`css/components/feedback.css`](css/components/feedback.css), con los tokens de `colors.css`.

| Variante | Cuándo | Uso | Tipos |
|---|---|---|---|
| Toast | Respuesta breve a una acción; 7 s o hasta cerrarlo | `App.feedback.show(tipo, texto, { icon, action })` | neutral · info · success · error |
| In-line | Estado de la vista donde aparece | `App.feedback.inline({ type, title, text, icon, link })` | neutral · info · warning · error |
| Alert banner | Aviso fijo arriba hasta cerrarlo | `App.feedback.showBanner(texto, { label, href })` | — |

Los toast llevan un solo mensaje corto, sin título ni descripción, y como máximo una acción. No existe toast de
advertencia: una acción denegada usa `error` y una prevención sobre la vista usa in-line `warning`.
Los errores de campo y los diálogos de confirmación no son notificaciones y conservan su propio componente.

## Decisiones tomadas donde el material dejaba opciones abiertas

- **Velocidad de la transición** del selector: 1x (~1,5 s), que es el valor que aplica el código del diseño.
  Constante `SPEED` en `js/pages/seleccion.js`.
- **Fondo del selector**: «Hasta la mitad de las cards» (valor por defecto del panel del diseño).
  Constante `BG_HALF` en `js/pages/seleccion.js`.
- **Panel del login**: «Degradado» con tarjetas flotantes (valores por defecto del diseño).
- Cuando el README del handoff y el código del diseño difieren, se siguió el código (p. ej. Promociones
  tiene 3 acciones por fila —horario, duplicar, editar— y se abren las secciones con clic en el código).
- «Cerrar sesión» borra la sesión y vuelve al login, tanto en el sistema como en el selector. «Mi perfil» solo cierra el menú; «Configuración» abre la pantalla de Configuración.
