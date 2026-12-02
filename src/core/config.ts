import { ConfigSistema } from './types';

export const DEFAULT_CONFIG: ConfigSistema = {
  base_por_peso: { 1: 100, 2: 200, 3: 400, 4: 700, 5: 1000 },
  cantidad_factor_max: 2.0,
  racha_incremento_por_dia: 0.02,
  racha_factor_max_extra: 0.5,
  racha_dias_gracia_por_semana: 1,
  tope_diario_habito: { registros_completos: 2, factor_tercero: 0.5, factor_cuarto_en_adelante: 0.0 },
  reincidencia_incremento: 0.15,
  reincidencia_ventana_dias: 7,
  reincidencia_factor_max: 2.5,
  antiguedad_tramos: [
    { dias: 30, mult: 1.1 },
    { dias: 60, mult: 1.25 },
    { dias: 90, mult: 1.5 },
  ],
  antiguedad_semanal_extra: 0.005,
  antiguedad_mult_max: 2.0,
  tope_gasto_diario_pct: 0.3,
  deuda_limite_pct: 0.1,
  deuda_piso_creditos: 1000,
  deuda_factor_ganancia: 0.8,
  dia_logico_corte_hora: 4,
  edit_window_hours: 24,
  weight_change_cooldown_days: 30,
  calibracion: {
    dia_bueno_min: 1500,
    dia_bueno_max: 2500,
    gasto_moderado_min: 500,
    gasto_moderado_max: 1000,
  },
};

export function getConfig(overrides?: Partial<ConfigSistema>): ConfigSistema {
  return { ...DEFAULT_CONFIG, ...overrides };
}
