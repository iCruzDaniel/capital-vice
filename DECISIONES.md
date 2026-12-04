# DECISIONES — Sistema de Créditos de Hábitos

Registro de todas las suposiciones y desviaciones adoptadas durante la implementación
(protocolo §0.5 del plan). Ninguna altera las reglas normativas de la sección 3.

## Arquitectura y stack

| Tema | Decisión |
|---|---|
| Stack | El plan asumía Kotlin + Room + Compose. El proyecto ya existía como app **Expo / React Native** (requisito del mockup entregado), así que se respetó el stack existente (§0: "si el proyecto ya usa otro stack, respetarlo"). |
| Capas | `src/core` (TypeScript puro, sin imports de React Native/Expo/SQLite), `src/data` (expo-sqlite + repositorios), `src/app` (provider de estado), `src/ui` (pantallas y componentes). Equivale a `core-logic` / `data` / `app` de F0-1. |
| Dinero | Enteros en **centésimas de crédito** (7.20 → 720) guardados como `number` de JS. El rango seguro de `number` (±9.007e15) excede cualquier saldo realista; no se usa `Long`. |
| Fechas | `timestamp` en ms UTC + `logicalDay` (`YYYY-MM-DD`) calculado con corte a las 04:00 en la zona del dispositivo (`Intl.DateTimeFormat`). |
| Persistencia | SQLite vía `expo-sqlite`. Esquema réplica §2: `category`, `activity`, `credit_lot`, `transaction`, `lot_consumption`, `debt` (fila única `id = 1`), `config` (clave/valor JSON), `weight_history`, más `day_reference`. |
| Migraciones | `PRAGMA user_version` con migraciones versionadas e idempotentes. La v1 crea el esquema base; la v2 añade `activity_categories` y copia la categoría única de cada hábito; la v3 aplana categorías; la v4 abona 50.00 créditos únicos a instalaciones nuevas y bases 1.0.0. Si la base es más nueva que la app, el arranque no escribe y la UI pide actualizar. |
| Constantes | Todas las reglas viven en `DEFAULT_CONFIG` (`src/core/config.ts`) y llegan por parámetro (`ConfigSistema`) a cada función pura; la UI nunca repite valores de negocio. |

## Reglas y casos límite

| Tema | Decisión |
|---|---|
| Referencia de saldo del día (§3.6) | Captura perezosa: el primer `summary()` de cada día lógico inserta la referencia con `INSERT OR IGNORE`. Como toda escritura (ganar/gastar/editar) consulta el resumen **antes** de escribir, la referencia queda con el saldo previo a cualquier movimiento del día. No hay alarmas ni jobs de fondo (el plan prohíbe procesos en segundo plano). |
| Sobregiro vs tope 30% (§3.8) | El sobregiro queda **fuera** del tope del 30% y lo limita solo el límite de deuda (pregunta abierta 2 del plan). |
| Límite de deuda | `max(10% × referencia del día, 10 créditos)` (pregunta abierta 1). |
| Deuda y ganancias | Con `debt > 0`: ganancia ×0.8, se paga primero la deuda y el sobrante crea lote. El pago se registra como `DEBT_PAYMENT` separado, enlazado por `multipliersJson.originalTxId`. |
| Racha | Por hábito individual (pregunta abierta 4), con 1 día de gracia por semana configurable. |
| Tope diario por hábito | 1.º–2.º registro ×1.0, 3.º ×0.5, 4.º+ ×0.0 (pregunta abierta 3), configurable por hábito con `Activity.dailyFullCount`; el valor global solo es el default de creación. |
| Edición/borrado (§3.10) | Soft delete + `reverse()` compensatorio dentro de una transacción SQL: se restauran unidades de lotes consumidos, se deshace el pago de deuda/déficit y se borra el lote creado. No se recalcula toda la historia; el historial previo conserva sus snapshots. |
| Inmutabilidad (§3.9) | `multipliersJson` por transacción incluye base, fCantidad, fRacha, fTopeDiario, fDeuda, fReincidencia, antigüedad por lote, `debtPayment`, `deficitCreated` y `originalTxId`. |
| CRUD de categorías (F1-1) | `createCategory`, `updateCategory` y `archiveCategory` en el servicio. Las categorías son planas: no hay subcategorías ni movimiento entre padres. La creación vive en el formulario de hábito con nombre y color; archivar una categoría archiva los hábitos que la usan. |
| CRUD de hábitos (F1-2) | `createActivity`, `updateActivity` (nombre, categorías, unidad, referencia, tope diario, meta semanal) y `archiveActivity`. Un hábito puede pertenecer a varias categorías; la primera seleccionada es la principal y la que usan los lotes FIFO. La meta semanal acepta 0 en un vicio y exige al menos 1 en un beneficio. El peso sigue su propio camino (`changeWeight`) por el cooldown de 30 días. |
| F5 (emparejamiento) | El consumo FIFO acepta `allowedCategoryIds` desde el inicio, pero el servicio lo llama sin filtro: no hay UI ni reglas de emparejamiento activas. Queda inerte hasta aprobación explícita. |
| Datos iniciales | El APK arranca con configuración, deuda en cero, las categorías base (Física, Mental, Cardio, Ocio) y un saldo inicial de 50.00 créditos. Ese saldo se guarda como transacción `ADJUST` + lote en la categoría técnica archivada `Saldo inicial`; no hay hábitos ni datos de demostración. |
| Datos de demo | Los hábitos Correr, Leer, Meditar y Videojuegos con sus lotes y movimientos viven en `seedDemoData`, que nunca corre en el arranque. Solo se cargan desde el menú **DEV DB** (`__DEV__`): llenar demo, vaciar, restablecer base y ver estadísticas. |

## Interfaz

| Tema | Decisión |
|---|---|
| Navegación | 3 pestañas (Inicio, Registrar, Bóveda) con barra flotante custom; "Nuevo hábito", "Editar registro" y "Salud de la economía" son modales. |
| Estilo | Neo-brutalismo del mockup: fondo crema, bordes de 3 px, sombras duras sin desenfoque. En RN 0.88 se usa `boxShadow` (New Architecture activa en `app.json`); no se añadieron librerías de sombras ni `react-native-svg`. |
| Iconos | Dibujados con `View`s (sin dependencias). |
| Pulsación larga | `HoldToConfirm` de 2400 ms donde el propio botón se rellena de izquierda a derecha; al soltar antes de tiempo se vacía. Respeta `AccessibilityInfo.isReduceMotionEnabled()`. |
| Fallback visual | Si el dashboard aún no cargó, Inicio muestra los valores del mockup (148.50 / 178.50 / 53.55 / 0.00 / racha 12). Es solo presentación: la UI nunca calcula reglas. |
| Peso del hábito | Solo informativo en el detalle de Registrar (`Peso N / 5`). Se edita con `changeWeight` desde el formulario en modo «Revisar peso» (solo el peso) o «Editar hábito» (todos los campos); el cooldown de 30 días lo aplica el servicio. |
| Edición de movimientos | Tocar un movimiento de hoy abre el editor si está dentro de las 24 h; "Eliminar" pide confirmación en dos pasos. |
| Formulario de hábito | `HabitFormScreen` con tres modos: crear, editar todo y revisar peso. «Guardar» es siempre amarillo de marca; el tipo se pinta verde (beneficio) o rosa (vicio) y en edición queda bloqueado. La categoría se crea en un modal con foco automático en el nombre y el botón **+ Nueva** queda fijo junto a los chips. |
| Retroalimentación | Las acciones confirman con un toast temporal de 2.6 s sobre la pantalla o el modal; los errores de carga/inicialización siguen inline para no desaparecer. |
| Ayuda contextual | `FieldLabel` muestra un botón (i) que abre un modal con la explicación del campo; los formularios de hábito y categoría lo usan en todos los campos. |
| Cantidad en Registrar | El número es un `TextInput` editable; `+`/`−` avanzan de a uno y, mantenidos, repiten con aceleración (320 ms para iniciar, 220 ms inicial, factor 0.78, mínimo 55 ms). |
| Jerarquía de superficies | Botones: relleno saturado, texto centrado y sombra 6 px (2 px al presionar). Tarjetas: sombra 3 px y contenido a la izquierda; las tocables muestran chevron y se hunden 2 px. Chips: borde 2 px sin sombra. Los colores saturados quedan reservados a acciones y selección. |
| Colores de tarjeta | Las tarjetas destacadas (saldo de Inicio, total de la Bóveda) usan `COLORS.tint` (amarillo suave `#FFE7A3`), nunca `COLORS.yellow` saturado: así ningún recuadro informativo se confunde con un botón. Verde/rosa siguen codificando beneficio/vicio y selección. |
| Encabezados y secciones | Todas las pantallas usan `ScreenHeader` (título + subtítulo + acción) y `SectionTitle` (con acción opcional); ninguna vista reimplementa su tipografía o alineación. |
| Barra inferior | Altura y posición fijas entre vistas (sin animación de entrada por cambio de pestaña), sumando `insets.bottom` para no quedar debajo de la navegación del sistema. El indicador activo es una píldora amarilla única que se desliza hasta el icono elegido; el icono hace un pequeño pop y la etiqueta gana opacidad. |
| Chips de categoría | `CategoryFilter` aplica a los chips sólo el movimiento de la barra inferior, con su paleta original: chips blancos con borde de tinta y el activo en tinta con texto crema. Al cambiar de categoría, el chip activo (fondo y etiqueta) se desliza hasta el chip elegido en lugar de encenderse de golpe, midiendo cada chip con `onLayout` y animando x/ancho. La fila mantiene `flexGrow: 0` y `scrollsChildToFocus={false}` para no estirarse ni auto-centrarse. |
| Prueba de recordatorio | Existió un chip «Probar recordatorio (10 s)» en `__DEV__` que programaba el aviso del primer hábito. Se retiró del código en la 0.0.1: la app no muestra ayudas de desarrollo y el recordatorio real sigue funcionando con su trigger mensual. |
| Recordatorios | `expo-notifications` con un recordatorio mensual por hábito activo (día 1, 10:00, canal Android propio). Al tocarlo abre el formulario en modo «Revisar peso». Los recordatorios se reconstruyen desde la lista de hábitos activos, así que archivar uno elimina su aviso. |
| Detalle del hábito | Cada tarjeta monta su propio `CollapsibleDetail` debajo: una ref `direction` fija qué animación corre y sólo un cambio real de abierto/cerrado inicia un nuevo `timing`; las remedidas de altura nunca reinician la animación y durante el cierre no se aceptan medidas, porque cada reinicio sumaba otra duración completa (cierres de hasta 2 s). al abrir, los hijos se montan, se mide su altura y se anima altura+opacidad con `Easing.out(cubic)` en 240 ms; al cerrar (`Easing.in(cubic)`, 180 ms) el contenido sigue montado hasta terminar y sólo entonces se desmonta. Al cambiar de hábito el detalle anterior se cierra mientras el nuevo se abre, sin colapso instantáneo. El scroll que revela la tarjeta se dispara al terminar la apertura (`onOpened`), con las alturas ya asentadas. El contador de cantidad vive dentro del detalle, así el que se cierra conserva su número. Se cierra tocando la misma tarjeta otra vez o el chip «Cerrar» del panel. |
| Edición desde el detalle | «Editar hábito» no compite con la acción principal: vive en un menú oculto tras el botón de tres puntos verticales de la esquina superior derecha del panel de registro. Al tocarlo se abre un menú superpuesto; tocar el fondo de la tarjeta o elegir la opción lo cierra. |
| Selector Ganar/Gastar | `KindToggle` pinta el color activo con una capa animada (`scaleX` con `transformOrigin`) sobre fondo blanco, recortada por un contenedor con el radio interior para que el color nunca invada el borde. La opción que sale drena su color hacia blanco (120 ms) y sólo entonces la que entra se llena con el suyo (180 ms). Dirección según el cambio: Ganar→Gastar barre de izquierda a derecha; Gastar→Ganar de derecha a izquierda. |
| Orden en Salud | La gráfica de trazabilidad es lo primero que se ve en la subvista Salud: va inmediatamente después del encabezado y la explicación, antes de las tarjetas de ganancia y gasto medios. |
| Trazabilidad en Salud | La subvista Salud muestra una gráfica de barras espejadas (ganancias arriba en verde, gastos abajo en rosa) más una tira de neto en tinta, con filtro de rango (`CategoryFilter`: 6 sem, 12 sem, 6 meses, 12 meses). Cada rango se agrupa en cubos fijos de 7 o 30 días (todos dividen exacto para no dejar barras cojas) y la tendencia compara la media del primer tercio con la del último: MEJORA si sube más de 1 crédito, EMPEORA si baja más de 1 crédito, ESTABLE en otro caso. La agregación vive en `src/core/flow.ts` (pura y probada); el servicio sólo rellena días con cero desde `logical_day` para que un día sin movimientos no rompa la escala. |

| APK de Android | Un workflow de GitHub Actions (`.github/workflows/android-apk.yml`) genera el APK en cada tag `v*` o a mano: corre `tsc` y `jest`, hace `expo prebuild`, compila `assembleRelease` y publica el artefacto `vicio-capital-<versión>.apk`. Se firma con el keystore de depuración que crea `prebuild`, así que instala en el teléfono por «orígenes desconocidos»; para Play Store hará falta un keystore privado. No requiere Android SDK local. |

## Verificación

| Tema | Decisión |
|---|---|
| Pruebas | 14 suites / 63 tests unitarios en `src/core/__tests__` (T1–T20 + serie temporal de flujos). `npm test` en verde. |
| Tests de integración SQLite | No se escribieron tests automatizados: el entorno no tiene Android SDK ni emulador (`adb`, `gradle` ausentes), así que no se puede ejercitar la BD real. La migración v4 se validó aparte con `node:sqlite` (fresh, replay y actualización con `day_reference`); la lógica probada vive en `src/core` y el servicio se validó con `tsc --noEmit` y bundle de producción. |
| Build | `npx tsc --noEmit` sin errores y `npx expo export --platform android` produce el bundle correctamente. |
| `package.json` | Se eliminó la clave `"jest"` para que `jest.config.js` (proyecto `core`, entorno node, babel-jest) sea la única fuente de configuración. |

## Pendiente / no implementado

- Notificaciones: son locales (`expo-notifications ~58.1.10`), no push remoto; dependen del permiso del sistema y de que la app quede instalada en el teléfono.
- F5: emparejamiento por categoría y estadísticas (bloqueado hasta aprobación del usuario).
- Migración a un modelo de recálculo completo de rachas históricas si se edita un registro de un día anterior: el `reverse()` solo deshace los efectos de esa transacción, que es lo que exige §3.10.
