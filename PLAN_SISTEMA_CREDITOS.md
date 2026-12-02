# PLAN DE ORQUESTACIÓN — Sistema de Créditos de Hábitos (Android)

> **Destinatario:** agente de implementación (lector automatizado de este documento)
> **Objetivo:** implementar, dentro de una app Android, una economía personal gamificada. Los hábitos beneficiosos **generan** créditos; las actividades poco beneficiosas **consumen** créditos. El sistema está diseñado para incentivar ganar mucho más de lo que se gasta.
> **Estado:** especificación aprobada por el usuario. Las reglas de la sección 3 son **normativas**; no se modifican sin autorización explícita.

---

## 0. Protocolo de trabajo para el agente

1. Ejecutar las fases (sección 6) **en orden**. No iniciar una fase si sus dependencias no están en estado `DONE`.
2. Cada tarea tiene ID, criterios de aceptación y pruebas. Una tarea es `DONE` solo si cumple **todos** sus criterios y sus pruebas pasan.
3. **Ninguna constante de negocio va en el código.** Todos los valores viven en `ConfigSistema` (sección 4) y se leen desde allí.
4. Toda la lógica de cálculo vive en un módulo **puro** (sin dependencias de Android) para poder probarlo con tests unitarios.
5. Ante ambigüedad: usar el valor por defecto documentado, registrarlo en `DECISIONES.md` y continuar. No bloquear.
6. Las preguntas abiertas de la sección 8 deben reportarse al usuario al cerrar la Fase 1.
7. Al terminar cada fase: reportar tareas completadas, pruebas ejecutadas y desviaciones.

**Stack asumido (si no hay uno ya definido en el proyecto):** Kotlin, Room (SQLite), Coroutines/Flow, Jetpack Compose, arquitectura MVVM + repositorios, Hilt para inyección, JUnit5 + Turbine para pruebas. Si el proyecto ya usa otro stack, respetarlo.

---

## 1. Glosario

| Término | Definición |
|---|---|
| **Crédito** | Unidad de la moneda virtual interna. |
| **Hábito (EARN)** | Actividad beneficiosa que genera créditos. |
| **Gasto (SPEND)** | Actividad poco beneficiosa que consume créditos. |
| **Lote** | Bloque de créditos ganados en un momento, con su fecha de origen y categoría. |
| **Valor efectivo** | Valor de un lote al gastarlo: `remaining × multiplicadorAntigüedad`. |
| **Saldo nominal** | Suma de `remaining` de todos los lotes. |
| **Saldo efectivo** | Suma de valores efectivos de todos los lotes. |
| **Día lógico** | Día que corta a las 04:00 hora local (lo hecho entre 00:00 y 03:59 cuenta para el día anterior). |
| **Deuda** | Saldo negativo permitido, con límite (ver 3.8). |

---

## 2. Modelo de datos (Room)

```
Category(id, parentId?, name, color, sortOrder, archived)

Activity(id, categoryId, kind[EARN|SPEND], name, weight[1..5],
         unit[MIN|REPS|COUNT|CUSTOM], refAmount,
         dailyFullCount, weeklyTarget?, archived, weightUpdatedAt)

CreditLot(id, categoryId, earnedAt, initialAmount, remainingAmount, sourceTxId)

Transaction(id, activityId, timestamp, logicalDay, kind[EARN|SPEND|DEBT_PAYMENT|ADJUST],
            qty, amount, multipliersJson, editedAt?, deletedAt?)

LotConsumption(id, txId, lotId, unitsConsumed, multiplierApplied)

Debt(id=1, amount)                      -- fila única

ConfigSistema(key, value)               -- ver sección 4

WeightHistory(id, activityId, oldWeight, newWeight, changedAt)
```

Reglas del modelo:
- `Category` admite **profundidad ilimitada** (árbol por `parentId`). Evitar ciclos al mover nodos.
- Los montos se guardan como **`Long` en centésimas de crédito** (7.20 → 720) para evitar errores de coma flotante.
- `multipliersJson` guarda **todos** los factores aplicados en esa transacción (ver 3.9). El historial es **inmutable** frente a cambios de configuración.
- Borrado de transacciones = soft delete (`deletedAt`), con recálculo de lotes y rachas afectados (ver 3.10).

---

## 3. Reglas de negocio (NORMATIVAS)

### 3.1 Puntaje base por peso (escala 1–5, no lineal)

| Peso | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| Base | 1 | 2 | 4 | 7 | 10 |

Se usa la misma tabla para el costo base de los gastos según su peso de daño.

### 3.2 Ganancia por hábito

```
Ganancia = Base(peso) × F_cantidad × F_racha × F_topeDiario × F_deuda
```

- `F_cantidad = min(cantidadReal / refAmount, 2.0)`
- `F_racha = 1 + min(díasRacha × 0.02, 0.5)` → máximo ×1.5 (25 días).
  - **Día de gracia:** 1 día fallado por semana no rompe la racha (configurable).
- `F_topeDiario` (por hábito y día lógico): registros 1–2 → ×1.0; registro 3 → ×0.5; registro 4 en adelante → ×0.0 (configurable).
- `F_deuda`: ×0.8 mientras `Debt.amount > 0`, si no ×1.0 (ver 3.8).

### 3.3 Costo de un gasto

```
Costo = Base(pesoDaño) × F_cantidad × F_reincidencia
F_reincidencia = min(1 + 0.15 × vecesEnÚltimos7Días, 2.5)
```
`F_cantidad` se calcula igual que en 3.2 (mismo tope 2.0).

### 3.4 Lotes y bono por antigüedad

Cada ganancia crea un `CreditLot` con `earnedAt`. El multiplicador se calcula **al momento de gastar** (no hay procesos en segundo plano):

| Antigüedad | Multiplicador |
|---|---|
| 0–29 días | ×1.00 |
| 30–59 días | ×1.10 |
| 60–89 días | ×1.25 |
| ≥ 90 días | `min(1.50 + 0.005 × semanasCompletasDespuésDelDía90, 2.0)` |

### 3.5 Consumo de lotes (FIFO)

1. Ordenar lotes por `earnedAt` ascendente (más antiguo primero).
2. Para cada lote: `valorLote = remaining × multiplicador`.
3. Si `valorLote ≤ costoPendiente` → consumir el lote completo. Si no → consumir `costoPendiente / multiplicador` unidades.
4. Registrar cada consumo en `LotConsumption` (para mostrar en la UI cuánto bono se cobró).

### 3.6 Tope diario de gasto — **30%**

```
topeDiario = 0.30 × saldoEfectivoAlInicioDelDíaLógico
gastadoHoy + costo  ≤  topeDiario
```
- El saldo de referencia se calcula una vez al abrir el día lógico (04:00) y se guarda; no cambia durante el día aunque se ganen créditos.
- Si se excede, se **rechaza** el gasto mostrando cuánto queda disponible hoy.
- Excepción de sobregiro: ver 3.8.

### 3.7 Créditos por categoría (moneda única con origen)

- Moneda única; cada lote conserva su `categoryId` de origen.
- **Fase inicial:** todo crédito se puede gastar en cualquier gasto.
- **Fase posterior (F5):** reglas opcionales de emparejamiento (ej. "este gasto solo se paga con créditos de Mentales" o "≥ 50% de lo gastado debe provenir de Física"). Diseñar el consumo de lotes (3.5) para aceptar un **filtro de categorías** desde el inicio, aunque no se use todavía.

### 3.8 Deuda permitida — **10%**

- Límite de deuda: `límiteDeuda = max(10% × saldoEfectivoAlInicioDelDíaLógico, DEBT_FLOOR)` con `DEBT_FLOOR = 10` créditos (permite usar el sistema con saldo cero).
- Se puede gastar en sobregiro **solo si** `costo > saldoEfectivoActual`. El faltante pasa a `Debt.amount` y debe cumplir `Debt.amount ≤ límiteDeuda`.
- El sobregiro **no está sujeto al tope del 30%**; lo limita el `límiteDeuda`.
- Mientras `Debt.amount > 0`: toda ganancia se multiplica por **×0.8** y se **aplica primero a saldar la deuda**; el sobrante crea el lote. Registrar el pago como `DEBT_PAYMENT`.

### 3.9 Inmutabilidad del historial

Cada `Transaction` guarda en `multipliersJson` los valores exactos usados (base, cantidad, racha, tope, deuda, reincidencia, antigüedad por lote). Cambiar `ConfigSistema` solo afecta transacciones futuras.

### 3.10 Anti-trampa (autorreporte)

- Registrar requiere **confirmación con pulsación larga**.
- Cada transacción guarda hora real; se puede **editar o eliminar solo dentro de 24 h** (`EDIT_WINDOW_HOURS`).
- Editar/eliminar dispara recálculo de lotes, rachas y deuda afectados, de forma transaccional.

### 3.11 Hábitos automáticos — ajuste manual de peso

- Cada hábito puede subir o bajar su peso (1–5) **como máximo una vez cada 30 días** (`WEIGHT_CHANGE_COOLDOWN_DAYS`).
- Cada cambio se registra en `WeightHistory`. El cambio solo afecta ganancias futuras.
- La app muestra un recordatorio mensual: "¿Algún hábito ya es automático o ahora te cuesta más?".

### 3.12 Calibración (regla de inflación)

Objetivo de diseño que la app debe poder verificar y mostrar en estadísticas:
- Un día **bueno normal** genera entre **15 y 25 créditos**.
- Un gasto **moderado** cuesta entre **5 y 10 créditos**.

La app incluirá una pantalla de **"Salud de la economía"** que compare el promedio real de los últimos 14 días contra estos rangos y avise si hay inflación (ganancia media > 25/día) o deflación (< 15/día).

### 3.13 Día lógico

`logicalDay = fecha( timestamp − 4h )` en la zona horaria del dispositivo. Usar `java.time` y almacenar `timestamp` en UTC más `logicalDay` calculado.

---

## 4. Configuración (`ConfigSistema`) — valores por defecto

```yaml
base_por_peso: {1: 1, 2: 2, 3: 4, 4: 7, 5: 10}
cantidad_factor_max: 2.0
racha_incremento_por_dia: 0.02
racha_factor_max_extra: 0.5
racha_dias_gracia_por_semana: 1
tope_diario_habito: {registros_completos: 2, factor_tercero: 0.5, factor_cuarto_en_adelante: 0.0}
reincidencia_incremento: 0.15
reincidencia_ventana_dias: 7
reincidencia_factor_max: 2.5
antiguedad_tramos: [{dias: 30, mult: 1.10}, {dias: 60, mult: 1.25}, {dias: 90, mult: 1.50}]
antiguedad_semanal_extra: 0.005
antiguedad_mult_max: 2.0
tope_gasto_diario_pct: 0.30
deuda_limite_pct: 0.10
deuda_piso_creditos: 10
deuda_factor_ganancia: 0.8
dia_logico_corte_hora: 4
edit_window_hours: 24
weight_change_cooldown_days: 30
calibracion: {dia_bueno_min: 15, dia_bueno_max: 25, gasto_moderado_min: 5, gasto_moderado_max: 10}
```

---

## 5. Ejemplos de verificación (usar como tests unitarios)

| # | Escenario | Resultado esperado |
|---|---|---|
| T1 | Hábito peso 3, 45 min con ref. 30, racha 10 días, sin deuda, 1.er registro | `4 × 1.5 × 1.20 × 1 × 1 = 7.20` |
| T2 | Mismo hábito, 3.er registro del día | `7.20 × 0.5 = 3.60` |
| T3 | Mismo hábito, 4.º registro del día | `0.00` |
| T4 | Cantidad 90 min con ref. 30 | `F_cantidad = 2.0` (tope) |
| T5 | Racha de 40 días | `F_racha = 1.5` (tope) |
| T6 | Lote de 10 créditos con 90 días | valor efectivo = `15.0` |
| T7 | Lote de 10 con 100 días (2 semanas completas tras el día 90) | multiplicador `1.51` → `15.1` |
| T8 | Gasto peso 3, 1.ª vez en 7 días | `4 × 1.0 × 1.0 = 4.0` |
| T9 | Mismo gasto, 4.ª vez en 7 días (3 previas) | `4 × 1.45 = 5.80` |
| T10 | Mismo gasto con 20 reincidencias | `F_reincidencia = 2.5` (tope) |
| T11 | Saldo efectivo inicial del día 200, ya gastó 55, intenta gastar 6 | rechazado (tope 60; 55 + 6 = 61) |
| T12 | FIFO con lotes A (90 d, 10 u), B (10 d, 10 u); costo 20 | consume A completo (15) y 5 de B (5 × 1.0) |
| T13 | Saldo efectivo 4, costo 8, saldo inicial del día 4 | sobregiro: deuda 4 (límite `max(0.4, 10) = 10`) → permitido |
| T14 | Con deuda 4, hábito que daría 10 | ganancia `8.0`; 4 saldan deuda, 4 crean lote |
| T15 | Sobregiro que llevaría la deuda a 12 con límite 10 | rechazado |
| T16 | Acción a las 02:30 del día 5 | `logicalDay = día 4` |
| T17 | Editar una transacción a las 25 h | rechazado |
| T18 | Cambiar `base_por_peso` en config | transacciones previas conservan su valor |
| T19 | Cambiar peso de un hábito dos veces en 10 días | segundo cambio rechazado |
| T20 | Falla 1 día en la semana con gracia = 1 | la racha no se rompe; con 2 fallos sí |

---

## 6. Fases y tareas

### FASE 0 — Cimientos
**Dependencias:** ninguna

| ID | Tarea | Criterios de aceptación |
|---|---|---|
| F0-1 | Estructura de módulos: `core-logic` (Kotlin puro), `data` (Room), `app` (UI) | Compila; `core-logic` sin imports de Android |
| F0-2 | Implementar `ConfigSistema` con valores por defecto y lectura tipada | Todas las claves de la sección 4 accesibles; test de carga |
| F0-3 | Utilidad `DiaLogico` | Pasa T16 |
| F0-4 | Esquema Room completo (sección 2) con migraciones y montos en `Long` | Tests de DAO básicos |

### FASE 1 — MVP: categorías, actividades, ganar y gastar
**Dependencias:** F0

| ID | Tarea | Criterios de aceptación |
|---|---|---|
| F1-1 | CRUD de categorías en árbol sin límite de profundidad | Crear, mover, archivar; prevenir ciclos; test |
| F1-2 | CRUD de actividades EARN/SPEND con peso 1–5, unidad y `refAmount` | Validaciones de rango |
| F1-3 | `CalculadoraGanancia` con base × F_cantidad | Pasa T4 |
| F1-4 | Creación de `CreditLot` al ganar y `Transaction` con `multipliersJson` | Pasa T18 |
| F1-5 | Costo base de gasto y consumo **FIFO** con `LotConsumption` y filtro de categorías opcional (sin usar) | Pasa T12 |
| F1-6 | Pantalla de registro con **pulsación larga** y saldo visible | Prueba de UI de interacción |
| F1-7 | Informe de fase + **reportar preguntas abiertas (sección 8)** | Documento entregado |

### FASE 2 — Rachas y topes por hábito
**Dependencias:** F1

| ID | Tarea | Criterios de aceptación |
|---|---|---|
| F2-1 | `F_racha` con día de gracia semanal | Pasa T5, T20 |
| F2-2 | `F_topeDiario` por hábito y día lógico | Pasa T2, T3 |
| F2-3 | Integrar T1 completo | Pasa T1 |
| F2-4 | Visualización de racha y progreso semanal | Verificación manual |

### FASE 3 — Antigüedad, reincidencia y tope de gasto
**Dependencias:** F2

| ID | Tarea | Criterios de aceptación |
|---|---|---|
| F3-1 | Multiplicador de antigüedad aplicado al consumir | Pasa T6, T7 |
| F3-2 | UI muestra "este lote vale ×N" y bono cobrado al gastar | Verificación manual |
| F3-3 | `F_reincidencia` | Pasa T8, T9, T10 |
| F3-4 | Saldo de referencia al inicio del día lógico + **tope 30%** | Pasa T11 |

### FASE 4 — Deuda, edición y mantenimiento
**Dependencias:** F3

| ID | Tarea | Criterios de aceptación |
|---|---|---|
| F4-1 | Sobregiro con límite 10% (piso 10) | Pasa T13, T15 |
| F4-2 | Ganancia ×0.8 y pago prioritario de deuda | Pasa T14 |
| F4-3 | Edición/eliminación dentro de 24 h con recálculo transaccional | Pasa T17; recalcular lotes, rachas y deuda de forma consistente |
| F4-4 | Ajuste manual de peso con cooldown 30 días + `WeightHistory` + recordatorio mensual | Pasa T19 |
| F4-5 | Pantalla **"Salud de la economía"** (regla de calibración 15–25 / 5–10) | Calcula promedios de 14 días |

### FASE 5 — Emparejamiento y estadísticas
**Dependencias:** F4 (se activa solo si el usuario lo aprueba)

| ID | Tarea | Criterios de aceptación |
|---|---|---|
| F5-1 | Reglas de emparejamiento categoría ganada → gasto | Configurable por actividad; usa el filtro de F1-5 |
| F5-2 | Estadísticas: balance beneficioso/no beneficioso por categoría y periodo | Gráficos y consultas verificadas |

---

## 7. Definición de "Hecho" (global)

- Todas las pruebas T1–T20 aplicables a la fase pasan.
- No existen constantes de negocio en el código fuera de `ConfigSistema`.
- La lógica de cálculo está en `core-logic` con cobertura ≥ 90%.
- Operaciones que tocan lotes, deuda y transacciones son **atómicas** (una transacción de base de datos).
- `DECISIONES.md` actualizado con toda suposición adoptada.

---

## 8. Preguntas abiertas (reportar al usuario al cerrar la Fase 1)

Ninguna bloquea la implementación; se adopta el valor por defecto indicado.

1. **Base del 10% de deuda.** Se interpretó como 10% del saldo efectivo al inicio del día, con piso de 10 créditos. *Alternativa:* un valor fijo de 10 créditos.
2. **Sobregiro frente al tope del 30%.** Se definió que el sobregiro queda fuera del tope y lo limita solo la deuda máxima; de lo contrario, con saldo bajo la deuda sería inalcanzable.
3. **Registros diarios de un hábito.** Por defecto: 1–2 completos, 3.º al 50%, 4.º en adelante 0%. Es configurable por hábito.
4. **Tipo de racha.** Se asume racha por hábito individual, no global.

---

## 9. Registro de decisiones del usuario (aprobadas)

| Tema | Decisión |
|---|---|
| Honestidad / autorreporte | Confirmación por pulsación larga, hora real, edición/borrado ≤ 24 h |
| Tope de gasto diario | **30%** del saldo |
| Saldo negativo | Permitido, **10%** |
| Inflación | Regla 15–25 ganados/día, 5–10 por gasto moderado |
| Hábitos automáticos | Ajuste manual mensual de peso |
| Día lógico | Corte a las 04:00 |
| Cambios de reglas | Historial inmutable con multiplicadores guardados |
