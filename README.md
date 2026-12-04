<p align="center">
  <img src="assets/icon.png" alt="Vicio Capital" width="128" />
</p>

<h1 align="center">Vicio Capital</h1>

<p align="center">
  <strong>El tracker de tus hábitos con la lógica de tus finanzas personales: registrar un hábito bueno suma créditos, un vicio los gasta y el saldo te dice cómo vas.</strong><br/>
  <em>La cuenta de tus hábitos: rachas que suben o caen, créditos con lotes FIFO y deudas que se amortizan solas.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/estado-1.1.0-FFC83D" alt="Versión 1.1.0" />
  <img src="https://img.shields.io/badge/Expo%20SDK-58-000020" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/React%20Native-0.88-61DAFB" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/pruebas-63%20en%20verde-3DDC97" alt="63 pruebas" />
  <img src="https://img.shields.io/badge/licencia-todos%20los%20derechos%20reservados-lightgrey" alt="Todos los derechos reservados" />
</p>

**APK:** [GitHub Actions → Android APK](https://github.com/iCruzDaniel/capital-vice/actions/workflows/android-apk.yml) · **Código:** [GitHub](https://github.com/iCruzDaniel/capital-vice) · **Stack:** Expo · React Native · TypeScript · SQLite

## El problema

Hacer seguimiento de hábitos suele quedarse en una lista de checks: rachas que suben y ninguna consecuencia cuando fallas. Las apps de finanzas, en cambio, miden el dinero pero no lo que haces para ganarlo ni lo que gastas por antojo. Vicio Capital une las dos ideas: cada hábito y cada vicio mueve una cuenta de créditos con reglas de verdad, y el saldo te obliga a ver el costo de tus decisiones.

## Qué hace

- Registras lo que haces: un hábito beneficioso suma créditos, un vicio los gasta; el día lógico corta a las 04:00, así la madrugada cuenta al día anterior.
- El primer arranque regala 50.00 créditos de bienvenida, también al actualizar desde la 1.0.0; es un abono único que queda en la Bóveda como lote inicial.
- Un hábito puede vivir en varias categorías; la primera es la principal para la Bóveda y el filtro de Registrar acepta cualquiera de ellas.
- Las categorías son planas y se crean desde el formulario de hábito con nombre y color; el botón **+ Nueva** queda fijo a la derecha aunque los chips no quepan en pantalla.
- Cada acción confirma con un toast temporal; los campos del formulario tienen ayuda contextual (i) y la cantidad en Registrar se puede escribir o ajustar manteniendo **+ / −**. La edición del hábito vive en el menú de tres puntos de su detalle.
- Cada hábito pesa del 1 al 5 y su racha sube al registrarlo y cae a cero al saltarlo.
- El saldo se comporta como una cuenta: la Bóveda gasta primero los créditos más viejos (FIFO) y te muestra cuánto valen los que siguen sin usar.
- Si un gasto supera el saldo, queda como deuda y tus próximas ganancias la amortizan solas.
- La subvista Salud compara tu ganancia media con el objetivo y dibuja ganancias, gastos y neto con tendencia **MEJORA / EMPEORA / ESTABLE**.
- Editas o eliminas registros de las últimas 24 h sin corromper saldos, lotes ni rachas.

## Captura

<p align="center">
  <img src="docs/img/interfaz.png" alt="Diseño de referencia: Inicio, Registrar, La Bóveda y Nuevo hábito" width="100%" />
</p>

<p align="center"><em>Diseño de referencia de las cuatro vistas. La app implementa estas pantallas; la captura real del teléfono se sumará con el primer APK publicado.</em></p>

## Stack

| Capa | Tecnología | Por qué |
|------|------------|---------|
| App | Expo SDK 58 · React Native 0.88 | Se prueba en Expo Go sin compilar y un solo código sirve Android e iOS. |
| Lenguaje | TypeScript 5.9 | El contrato del servicio y las vistas van tipados: si un saldo cambia de forma, falla en compilación. |
| Datos | expo-sqlite 58 | Todo vive en el teléfono: sin servidor, sin cuenta y sin conexión. |
| Reglas | Núcleo puro + Jest 30 | 63 pruebas corren en Node sin emulador; los créditos se calculan fuera de la UI. |
| Entrega | GitHub Actions | Compila y firma el APK en cada tag, sin Android SDK en la máquina. |

## Arquitectura

```mermaid
flowchart LR
  UI["Pantallas y componentes"] --> Hook["useEconomy"]
  Hook --> Service["EconomyService"]
  Service --> Repos["Repositorios SQLite"]
  Repos --> DB[("expo-sqlite")]
  Service --> Core["Núcleo puro: créditos, FIFO, deudas, rachas"]
  Core --> Tests["63 pruebas Jest"]
```

La UI nunca calcula reglas: pide al servicio y pinta lo que recibe. Toda la economía de créditos pasa por funciones puras tipadas, así las pruebas no necesitan dispositivo y las vistas no pueden inventar saldos.

## Cómo ejecutarlo

Requiere Node 22.13 o superior; la versión recomendada es la 24 LTS (`nvm use` lee el `.nvmrc`).

```bash
npm install
npx expo start --lan
# escanea el QR con Expo Go (Android o iOS)
```

Para el APK: Actions → **Android APK** → *Run workflow* (o push del tag `v1.1.0`). El artefacto queda como `vicio-capital-1.1.0.apk` y se instala por «orígenes desconocidos». Verificación local: `npm run typecheck` y `npm test`.

## Datos y desarrollo

El primer arranque deja la app lista para usar: configuración, deuda en cero, categorías base y un saldo inicial de 50.00 créditos (un abono `ADJUST` y su lote). **No** crea hábitos ni datos de demostración: los lotes y movimientos de ejemplo solo se cargan desde DEV DB.

En desarrollo (`__DEV__`) el botón **DB** de Inicio abre herramientas para llenar la base con datos demo, vaciar el ledger, restablecer la base o revisar cuántas filas hay. Esas acciones no existen en el APK de release.

Las actualizaciones de esquema son versionadas: v1 crea las tablas, v2 añade las categorías múltiples por hábito copiando la categoría anterior, v3 aplana cualquier categoría anidada para dejar un único nivel y v4 abona el saldo inicial único de 50.00 créditos. Si el teléfono tiene una base más nueva que la app, Inicio avisa y no se escribe nada hasta actualizar la app.

## Decisiones técnicas

- **Centésimas enteras y día lógico de 04:00.** Nada de flotantes ni zonas horarias: un gasto de las 23:50 pertenece al día que empezó esa mañana.
- **Núcleo puro separado de Expo.** FIFO, deudas y rachas se prueban en Node; el servicio solo orquesta lecturas y escrituras.
- **Borrado reversible.** Eliminar aplica el `reverse()` del movimiento en vez de recalcular toda la historia: el saldo vuelve atrás sin perder lotes.
- **Un único contrato entre UI y datos.** `EconomyService` es la puerta; ninguna pantalla suma ni resta créditos por su cuenta.
- **APK firmado con keystore de depuración.** Instalable hoy por cualquiera; publicar en Play Store exigirá una keystore propia y firma de release.

## Estado

- **Funciona hoy:** registro de hábitos y vicios, rachas, saldo con Bóveda FIFO, deudas, Salud con gráfica de tendencia, recordatorios mensuales y build de APK en Actions para la 1.1.0.
- **Siguiente:** captura real en el README, firma de release propia y gestión avanzada de categorías (renombrar, recolorear o archivar).

## Contacto

[GitHub](https://github.com/iCruzDaniel) · [Email](mailto:sp_dicruz044@hotmail.com)
