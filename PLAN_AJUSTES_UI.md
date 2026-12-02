# PLAN DE AJUSTES DE INTERFAZ — Vicio Capital

**Origen:** observaciones del usuario tras probar la app en Expo Go (5 puntos).
**Alcance:** solo interfaz y notificaciones locales. No se toca la lógica de negocio ni las
reglas normativas de `PLAN_SISTEMA_CREDITOS.md` (los tests T1–T20 quedan intactos).
**Fecha:** 2026-12-01

---

## 1. Validación de las observaciones

### OBS-1 · La barra inferior (tabbar) se expande verticalmente al usar los botones de categoría

**Veredicto: válida como síntoma, causa raíz a confirmar en dispositivo.**

- `src/ui/components/NeoNav.tsx` fija la barra en `height: 68` pero los botones solo tienen
  `minHeight: 52` **sin altura fija ni `alignItems: 'center'` en la barra**, y las etiquetas
  (`Text`) no tienen `numberOfLines={1}`. Si una etiqueta se parte o el contenedor hereda
  `alignItems: 'stretch'`, el botón crece en vertical y arrastra la barra.
- `src/ui/screens/RegisterScreen.tsx` pinta los chips de categoría dentro de un
  `ScrollView horizontal` cuyo `contentContainerStyle` no fija `alignItems`. En RN el valor por
  defecto de una fila es `stretch`, así que un chip más alto estira a sus vecinos en vertical.
- No puedo reproducirlo aquí (no hay emulador); el arreglo es estructural y no depende de
  adivinar: altura fija en barra y botones, `alignItems: 'center'`, `overflow: 'hidden'`,
  `flexShrink: 0`, etiquetas de una sola línea y `alignItems: 'center'` en la fila de chips.
  Se pide captura antes/después al usuario para cerrar el punto.

### OBS-2 · La edición mensual del peso debe ser una notificación que abra una vista de edición; el peso en el detalle es solo informativo

**Veredicto: válida. Hoy el peso se edita dentro del panel de registro y no hay notificación.**

- `src/ui/screens/RegisterScreen.tsx` incrusta un `WeightPicker` editable en el panel de detalle
  del hábito. Debe pasar a texto informativo ("Peso 4 / 5 · editable una vez al mes").
- `NewHabitScreen` es solo de creación. Se separa en un formulario reutilizable
  `HabitFormScreen` con `mode: 'create' | 'edit'`; en modo edición **solo el peso es editable**
  (nombre, categoría, unidad, referencia y topes se muestran de solo lectura).
- Notificación local mensual con `expo-notifications` (`~58.1.10`, ya listado en
  `bundledNativeModules` de este SDK): trigger `MONTHLY` (día 1, 10:00), canal Android propio,
  permiso solicitado al entrar por primera vez, y al tocar la notificación se abre la vista de
  ajuste de pesos.

### OBS-3 · El panel de detalle debe "desprenderse" del botón del hábito seleccionado

**Veredicto: válida. Hoy el panel es un bloque fijo al final de la pantalla, lejos del hábito.**

- El detalle (cantidad + botón de registro) se renderiza **inmediatamente debajo de la tarjeta
  seleccionada**, dentro de la lista, con animación de altura/opacidad. Si la tarjeta queda
  fuera de la vista, se hace scroll para mostrarla.

### OBS-4 · La barra de progreso del registro debe ser el propio botón

**Veredicto: válida. Hoy `HoldToConfirm` es una tarjeta con una barra separada.**

- Se sustituye por un único botón grande cuyo relleno avanza de izquierda a derecha mientras se
  mantiene pulsado (el color de relleno cubre el botón). El texto se dibuja encima; al soltar
  antes de tiempo, el relleno retrocede. Se mantienen 2400 ms y el respeto a
  `AccessibilityInfo.isReduceMotionEnabled()`.

### OBS-5 · El selector beneficio/vicio no se distingue y el botón de guardar debería tener otro color

**Veredicto: válida, con evidencia directa.**

- `src/ui/components/KindToggle.tsx:50` pinta **siempre verde** la opción activa, sin importar si
  es beneficio o vicio.
- `src/ui/screens/NewHabitScreen.tsx` hace que "Guardar" use el color del tipo (verde/rosa), el
  mismo que ya codifica el tipo: no se distingue la acción de la categoría.
- Arreglo: activo verde para beneficio y rosa para vicio, con microcopy ("suma créditos" /
  "los resta"); "Guardar" pasa a un color de acción propio (amarillo de marca) con estado
  deshabilitado gris; el encabezado del formulario refleja el tipo elegido.

### OBS-6 · En general no se distingue un botón de una tarjeta

**Veredicto: válida, con evidencia directa en los estilos compartidos.**

- `src/ui/theme/neo.ts` (`neoSurface`) y `src/ui/components/NeoButton.tsx` usan **el mismo
  tratamiento**: borde 3 px negro, `boxShadow: 4px 4px 0` y el mismo relleno saturado. En
  `src/ui/theme/tokens.ts` incluso `SHADOW.card` y `SHADOW.button` valen **4**: mismo nivel de
  elevación para tarjeta y botón.
- La paleta está compartida: las tarjetas usan amarillo (saldo), verde y rosa (hábito
  seleccionado) — los mismos colores de acción de los botones.
- Las tarjetas tocables de `RegisterScreen` solo se distinguen al presionarlas
  (`cardPressed: translateY 2`), y una tarjeta estática no se distingue de un botón en reposo.
- Arreglo con tres señales en reposo (forma, elevación y paleta), no solo al presionar:
  - **Botón (acción):** relleno saturado, texto centrado en `SpaceGrotesk`, alto 56, sombra **6 px**;
    al presionar baja a 1 px y se desplaza 4 px.
  - **Tarjeta (información):** fondo blanco o tono suave (`bg`), contenido alineado a la izquierda
    en Inter, sombra **3 px**, sin desplazamiento al presionar.
  - **Tarjeta tocable:** conserva la sombra 3 px en reposo, gana un chevron `›` de afordancia y al
    presionar baja a 1 px con `translateY 2` (gesto de "se hunde", distinto del botón).
  - **Chip:** borde 2 px y **sin sombra** (ya lo cumple).
  - **Paleta:** verde/rosa/amarillo saturados quedan reservados a acciones y estados de selección;
    una tarjeta informativa nunca se pinta con ellos.

---

## 2. Tareas

| ID | Tarea | Archivos principales | Criterios de aceptación |
|---|---|---|---|
| UI-1 | Endurecer layout de tabbar y filas de chips | `NeoNav.tsx`, `NeoChip.tsx`, `RegisterScreen.tsx` | Barra y botones con altura fija, `alignItems:'center'`, `overflow:'hidden'`, etiquetas `numberOfLines={1}`; fila de chips con `alignItems:'center'`; capturas antes/después sin expansión vertical |
| UI-2 | Separar proyecto: `HabitFormScreen` con modos crear/editar | `screens/NewHabitScreen.tsx` (renombrado), `AppNavigator`/modal, `RegisterScreen.tsx` | Crear conserva todos los campos; editar muestra todo de solo lectura salvo el peso; el botón guarda vía `changeWeight` y respeta el cooldown de 30 días mostrando el error del servicio |
| UI-3 | Notificación mensual + pantalla "Ajustar pesos" | `app/notifications.ts`, `screens/WeightReviewScreen.tsx`, `App.tsx`, `app.json`, `package.json` | Permiso pedido una vez; canal Android creado; trigger `MONTHLY` día 1 10:00; al tocar la notificación se abre la lista de hábitos con indicador de si el peso es editable hoy |
| UI-4 | Peso informativo en el detalle del hábito | `RegisterScreen.tsx` | El detalle muestra "Peso 4 / 5" como texto/chip sin control editable |
| UI-5 | Detalle expandible bajo la tarjeta seleccionada | `RegisterScreen.tsx`, posible `HabitDetailPanel.tsx` | El panel aparece inmediatamente debajo de la tarjeta, animado, y la tarjeta se mantiene visible al abrirse |
| UI-6 | `HoldToConfirm` como botón-relleno | `HoldToConfirm.tsx`, `RegisterScreen.tsx` | Un solo botón; relleno progresivo de color de izquierda a derecha; cancelación al soltar; 2400 ms; texto legible encima |
| UI-7 | Diferenciación beneficio/vicio y color de guardar | `KindToggle.tsx`, `HabitFormScreen.tsx` | Activo verde (beneficio) / rosa (vicio); microcopy distinto; "Guardar" amarillo de marca con estado deshabilitado; sin cambios de lógica |
| UI-8 | Jerarquía de superficies: botón ≠ tarjeta ≠ chip | `theme/tokens.ts`, `theme/neo.ts`, `NeoCard.tsx`, `NeoButton.tsx`, `HomeScreen.tsx`, `RegisterScreen.tsx`, `VaultScreen.tsx` | `SHADOW.card = 3` y `SHADOW.button = 6`; `NeoCard` acepta `onPress` con chevron y hundido de 2 px; tarjetas tocables dejan de envolverse en `Pressable` a mano; tarjetas informativas sin verde/rosa/amarillo saturado; en cada pantalla se identifica a simple vista qué es acción y qué es información |

**Orden de ejecución:** UI-1 → UI-8 → UI-7 → UI-5 → UI-6 → UI-4 → UI-2 → UI-3 (las dos últimas
comparten el formulario y las notificaciones, por eso van juntas al final). UI-1 y UI-8 son
globales y conviene hacerlas antes para no repetir capturas de pantalla.

---

## 3. Dependencias y riesgos

- Nueva dependencia: `expo-notifications@~58.1.10` (`npx expo install expo-notifications`) y su
  plugin en `app.json`. Es la única dependencia nueva; nada más se añade.
- En Expo Go las notificaciones **locales** funcionan; el empuje remoto no está disponible, pero
  no se necesita para un recordatorio mensual.
- El trigger mensual depende de que la app esté instalada y el permiso concedido. Si se deniega,
  la app mantiene el aviso en pantalla como respaldo.
- UI-1 requiere confirmación visual del usuario: no hay emulador en esta máquina.
- UI-8 toca tokens compartidos por las 6 pantallas: exige captura antes/después de Inicio,
  Registrar, Bóveda, Salud y los formularios para descartar regresiones visuales.

## 4. Verificación

1. `npx tsc --noEmit` limpio.
2. `npx jest --selectProjects core` en verde (14 suites / 64 tests; sin cambios esperados).
3. `npx expo export --platform android` correcto.
4. En Expo Go, checklist manual por observación:
   - OBS-1: tabbar a 68 px estable al filtrar por categoría, con captura antes/después.
   - OBS-6: en cada pantalla, a simple vista, se distingue acción (relleno saturado + texto
     centrado) de información (fondo claro + sombra menor), y las tarjetas tocables muestran
     chevron.
   - OBS-2/3/4/5: peso de solo lectura, detalle desplegado bajo su tarjeta, relleno del propio
     botón, y selector beneficio/vicio con colores opuestos.

## 5. Decisiones resueltas

1. **Alcance de la edición:** desde el recordatorio mensual solo se edita el peso; desde la opción
   "Editar hábito" del detalle se pueden corregir todos los campos (el tipo queda bloqueado).
2. **Recordatorio mensual:** uno por hábito activo, día 1 a las 10:00; al tocarlo abre ese hábito
   en modo "Revisar peso".

## 6. Estado de implementación

UI-1 a UI-8 implementadas el 2026-12-01. Verificación: `npx tsc --noEmit` limpio,
`npx jest --selectProjects core` con 14 suites / 64 tests en verde y
`npx expo export --platform android` con bundle de 2.4 MB. Pendiente la confirmación visual del
usuario en el dispositivo (capturas de tabbar, superficie botón/tarjeta y botón-relleno).
