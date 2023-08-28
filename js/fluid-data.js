/**
 * piping-engine — Datos de referencia para el calculador web estático.
 * Propiedades típicas de fluidos, dimensiones geométricas de cañerías (NPS/DN, Sch 40/80),
 * rugosidades orientativas de materiales, coeficientes K de literatura clásica y curvas
 * polinómicas ilustrativas de bombas centrífugas.
 *
 * Para diseño ejecutivo deben sustituirse por hojas de datos del fabricante y propiedades
 * medidas o calculadas a la condición real de operación.
 */

window.PIPING_DATA = {
  fluids: {
    water_20: {
      id: "water_20",
      name: "Agua (20 °C)",
      name_en: "Water (20 °C)",
      temp_c: 20,
      density: 998.2,
      viscosity: 1.002e-3,
      vapor_pressure: 2339,
      source: "Propiedades estándar de referencia (agua líquida a 20 °C, 1 atm).",
      source_en: "Standard reference properties (liquid water at 20 °C, 1 atm).",
      description: "Agua dulce a temperatura ambiente de planta."
    },
    water_60: {
      id: "water_60",
      name: "Agua caliente (60 °C)",
      name_en: "Hot water (60 °C)",
      temp_c: 60,
      density: 983.2,
      viscosity: 0.467e-3,
      vapor_pressure: 19940,
      source: "Propiedades estándar de referencia (agua líquida a 60 °C).",
      source_en: "Standard reference properties (liquid water at 60 °C).",
      description: "Agua de proceso y circuito térmico moderado."
    },
    water_90: {
      id: "water_90",
      name: "Agua a alta temperatura (90 °C)",
      name_en: "High-temperature water (90 °C)",
      temp_c: 90,
      density: 965.3,
      viscosity: 0.315e-3,
      vapor_pressure: 70140,
      source: "Propiedades estándar de referencia (agua saturada a 90 °C).",
      source_en: "Standard reference properties (saturated water at 90 °C).",
      description: "Alimentación de caldera o retorno de condensado (alta presión de vapor)."
    },
    therminol_66: {
      id: "therminol_66",
      name: "Aceite térmico sintético (50 °C)",
      name_en: "Synthetic thermal oil (50 °C)",
      temp_c: 50,
      density: 985.0,
      viscosity: 18.5e-3,
      vapor_pressure: 15.0,
      source: "Valores orientativos de fluido térmico tipo terfenilo hidrogenado a 50 °C.",
      source_en: "Typical hydrogenated terphenyl thermal fluid values at 50 °C.",
      description: "Circuito de calentamiento indirecto con viscosidad elevada en arranque."
    },
    lube_oil_vg46: {
      id: "lube_oil_vg46",
      name: "Aceite lubricante ISO VG 46 (40 °C)",
      name_en: "Lubricating oil ISO VG 46 (40 °C)",
      temp_c: 40,
      density: 875.0,
      viscosity: 40.2e-3,
      vapor_pressure: 1.0,
      source: "Valores típicos de aceite mineral ISO VG 46 a 40 °C.",
      source_en: "Typical ISO VG 46 mineral oil values at 40 °C.",
      description: "Línea de lubricación o central hidráulica (flujo frecuentemente laminar)."
    },
    glycol_50: {
      id: "glycol_50",
      name: "Etilenglicol 50 % v/v en agua (20 °C)",
      name_en: "Ethylene glycol 50% v/v in water (20 °C)",
      temp_c: 20,
      density: 1070.0,
      viscosity: 3.50e-3,
      vapor_pressure: 1800,
      source: "Valores típicos de mezcla agua-etilenglicol 50/50 a 20 °C.",
      source_en: "Typical 50/50 water-ethylene glycol mixture values at 20 °C.",
      description: "Solución anticongelante para circuitos de agua helada (chillers)."
    },
    diesel: {
      id: "diesel",
      name: "Gasoil / combustible diésel (20 °C)",
      name_en: "Diesel fuel (20 °C)",
      temp_c: 20,
      density: 835.0,
      viscosity: 3.20e-3,
      vapor_pressure: 500,
      source: "Valores orientativos de combustible diésel comercial a 20 °C.",
      source_en: "Typical commercial diesel fuel values at 20 °C.",
      description: "Línea de transferencia de combustible a grupos o quemadores."
    }
  },

  materials: {
    commercial_steel: {
      id: "commercial_steel",
      name: "Acero al carbono comercial (nuevo)",
      name_en: "Commercial carbon steel (new)",
      roughness_mm: 0.045,
      description: "Cañería de acero comercial limpia (valor orientativo; depende del estado interior)."
    },
    stainless_steel: {
      id: "stainless_steel",
      name: "Acero inoxidable estirado (AISI 304/316)",
      name_en: "Drawn stainless steel (AISI 304/316)",
      roughness_mm: 0.015,
      description: "Tubería inoxidable de servicio limpio o sanitario."
    },
    pvc_hdpe: {
      id: "pvc_hdpe",
      name: "Termoplástico liso (PVC / PEAD / PP)",
      name_en: "Smooth thermoplastic (PVC / HDPE / PP)",
      roughness_mm: 0.0015,
      description: "Conducción de agua tratada, efluentes o dosificación."
    },
    galvanized_steel: {
      id: "galvanized_steel",
      name: "Acero galvanizado",
      name_en: "Galvanized steel",
      roughness_mm: 0.150,
      description: "Servicios auxiliares o redes de agua general."
    },
    cast_iron: {
      id: "cast_iron",
      name: "Hierro fundido / fundición dúctil",
      name_en: "Cast iron / ductile iron",
      roughness_mm: 0.260,
      description: "Aducciones principales y conducciones enterradas."
    },
    corroded_steel: {
      id: "corroded_steel",
      name: "Acero envejecido con incrustación leve",
      name_en: "Aged steel with light scaling",
      roughness_mm: 0.450,
      description: "Cañería en servicio prolongado con depósitos o corrosión moderada."
    }
  },

  pipe_schedules: [
    { nps: "1/2\"",   dn: 15,  od_mm: 21.3,  sch40_id_mm: 15.80,  sch80_id_mm: 13.88 },
    { nps: "3/4\"",   dn: 20,  od_mm: 26.7,  sch40_id_mm: 20.93,  sch80_id_mm: 18.85 },
    { nps: "1\"",     dn: 25,  od_mm: 33.4,  sch40_id_mm: 26.64,  sch80_id_mm: 24.30 },
    { nps: "1-1/4\"", dn: 32,  od_mm: 42.2,  sch40_id_mm: 35.08,  sch80_id_mm: 32.50 },
    { nps: "1-1/2\"", dn: 40,  od_mm: 48.3,  sch40_id_mm: 40.89,  sch80_id_mm: 38.10 },
    { nps: "2\"",     dn: 50,  od_mm: 60.3,  sch40_id_mm: 52.50,  sch80_id_mm: 49.25 },
    { nps: "2-1/2\"", dn: 65,  od_mm: 73.0,  sch40_id_mm: 62.71,  sch80_id_mm: 59.00 },
    { nps: "3\"",     dn: 80,  od_mm: 88.9,  sch40_id_mm: 77.92,  sch80_id_mm: 73.66 },
    { nps: "4\"",     dn: 100, od_mm: 114.3, sch40_id_mm: 102.26, sch80_id_mm: 97.18 },
    { nps: "6\"",     dn: 150, od_mm: 168.3, sch40_id_mm: 154.08, sch80_id_mm: 146.36 },
    { nps: "8\"",     dn: 200, od_mm: 219.1, sch40_id_mm: 202.72, sch80_id_mm: 193.68 },
    { nps: "10\"",    dn: 250, od_mm: 273.0, sch40_id_mm: 254.50, sch80_id_mm: 242.86 },
    { nps: "12\"",    dn: 300, od_mm: 323.8, sch40_id_mm: 304.80, sch80_id_mm: 288.90 }
  ],

  fittings: {
    elbow_90_std: { id: "elbow_90_std", name: "Codo 90° radio estándar", k_value: 0.60 },
    elbow_90_long: { id: "elbow_90_long", name: "Codo 90° radio largo", k_value: 0.35 },
    elbow_45_std: { id: "elbow_45_std", name: "Codo 45° estándar", k_value: 0.30 },
    tee_through: { id: "tee_through", name: "Te paso directo", k_value: 0.35 },
    tee_branch: { id: "tee_branch", name: "Te salida lateral", k_value: 1.20 },
    gate_valve_open: { id: "gate_valve_open", name: "Válvula esclusa abierta", k_value: 0.15 },
    globe_valve_open: { id: "globe_valve_open", name: "Válvula globo abierta", k_value: 6.00 },
    ball_valve_open: { id: "ball_valve_open", name: "Válvula esférica paso total", k_value: 0.05 },
    butterfly_valve_open: { id: "butterfly_valve_open", name: "Válvula mariposa abierta", k_value: 0.45 },
    check_valve_swing: { id: "check_valve_swing", name: "Válvula de retención a clapeta", k_value: 2.20 },
    tank_inlet_sharp: { id: "tank_inlet_sharp", name: "Entrada desde tanque (borde vivo)", k_value: 0.50 },
    tank_inlet_rounded: { id: "tank_inlet_rounded", name: "Entrada desde tanque (abocinada)", k_value: 0.04 },
    pipe_exit_tank: { id: "pipe_exit_tank", name: "Descarga sumergida a tanque", k_value: 1.00 },
    strainer_y: { id: "strainer_y", name: "Filtro Y limpio", k_value: 1.50 }
  },

  pumps: [
    {
      id: "pump_iso_50_32_160",
      name: "Centrífuga genérica 50-32-160 (2900 RPM, curva ilustrativa)",
      name_en: "Generic centrifugal 50-32-160 (2900 RPM, illustrative curve)",
      nominal_speed_rpm: 2900,
      nominal_hz: 50.0,
      h_poly: [-0.015, -0.12, 34.5],
      eta_poly: [-0.25, 7.8, 12.0],
      npshr_poly: [0.005, 0.08, 1.8],
      bep_flow_m3h: 15.6,
      bep_head_m: 29.0,
      bep_eta: 0.728,
      description: "Curva polinómica de ejemplo para servicio general de caudal moderado."
    },
    {
      id: "pump_iso_65_40_200",
      name: "Centrífuga genérica 65-40-200 (2900 RPM, curva ilustrativa)",
      name_en: "Generic centrifugal 65-40-200 (2900 RPM, illustrative curve)",
      nominal_speed_rpm: 2900,
      nominal_hz: 50.0,
      h_poly: [-0.009, -0.08, 52.0],
      eta_poly: [-0.11, 4.8, 18.0],
      npshr_poly: [0.003, 0.05, 2.1],
      bep_flow_m3h: 21.8,
      bep_head_m: 46.0,
      bep_eta: 0.704,
      description: "Curva polinómica de ejemplo para altura manométrica media-alta."
    },
    {
      id: "pump_low_speed_80_50",
      name: "Centrífuga genérica 80-50-250 (1450 RPM, curva ilustrativa)",
      name_en: "Generic centrifugal 80-50-250 (1450 RPM, illustrative curve)",
      nominal_speed_rpm: 1450,
      nominal_hz: 50.0,
      h_poly: [-0.0035, -0.03, 21.0],
      eta_poly: [-0.035, 2.8, 20.0],
      npshr_poly: [0.0015, 0.03, 1.4],
      bep_flow_m3h: 40.0,
      bep_head_m: 14.2,
      bep_eta: 0.76,
      description: "Curva polinómica de ejemplo a 4 polos (1450 RPM) con menor NPSHr."
    }
  ],

  presets: [
    {
      id: "preset_water_transfer",
      title: "Trasvase de agua (20 °C) a tanque elevado",
      title_en: "Water transfer (20 °C) to elevated tank",
      summary: "NPS 2\" Sch 40 · Δz = 15 m · L_imp = 80 m · 2900 RPM",
      summary_en: "NPS 2\" Sch 40 · Δz = 15 m · L_disc = 80 m · 2900 RPM",
      fluid: "water_20",
      pipe_nps: "2\"",
      pipe_sch: "sch40_id_mm",
      material: "commercial_steel",
      length_suction_m: 4.0,
      length_discharge_m: 80.0,
      static_head_m: 15.0,
      suction_level_m: 1.5,
      pressure_suct_bar: 1.013,
      pressure_disc_bar: 1.013,
      pump: "pump_iso_50_32_160",
      vfd_hz: 50.0,
      fittings_suction: [
        { type: "tank_inlet_sharp", count: 1 },
        { type: "gate_valve_open", count: 1 },
        { type: "strainer_y", count: 1 },
        { type: "elbow_90_long", count: 1 }
      ],
      fittings_discharge: [
        { type: "check_valve_swing", count: 1 },
        { type: "gate_valve_open", count: 2 },
        { type: "elbow_90_long", count: 4 },
        { type: "pipe_exit_tank", count: 1 }
      ]
    },
    {
      id: "preset_hot_water_cavitation",
      title: "Agua caliente (90 °C) — verificación de NPSH",
      title_en: "Hot water (90 °C) — NPSH check",
      summary: "NPS 2-1/2\" Sch 40 · Pv = 70.1 kPa · Succión inundada +2.2 m",
      summary_en: "NPS 2-1/2\" Sch 40 · Pv = 70.1 kPa · Flooded suction +2.2 m",
      fluid: "water_90",
      pipe_nps: "2-1/2\"",
      pipe_sch: "sch40_id_mm",
      material: "stainless_steel",
      length_suction_m: 3.0,
      length_discharge_m: 45.0,
      static_head_m: 12.0,
      suction_level_m: 2.2,
      pressure_suct_bar: 1.013,
      pressure_disc_bar: 1.013,
      pump: "pump_low_speed_80_50",
      vfd_hz: 50.0,
      fittings_suction: [
        { type: "tank_inlet_rounded", count: 1 },
        { type: "gate_valve_open", count: 1 },
        { type: "elbow_90_long", count: 1 }
      ],
      fittings_discharge: [
        { type: "check_valve_swing", count: 1 },
        { type: "gate_valve_open", count: 1 },
        { type: "elbow_90_long", count: 3 },
        { type: "pipe_exit_tank", count: 1 }
      ]
    },
    {
      id: "preset_thermal_oil",
      title: "Circuito de aceite térmico (50 °C, alta viscosidad)",
      title_en: "Thermal oil loop (50 °C, high viscosity)",
      summary: "NPS 2-1/2\" Sch 40 · μ = 18.5 mPa·s · L_imp = 90 m",
      summary_en: "NPS 2-1/2\" Sch 40 · μ = 18.5 mPa·s · L_disc = 90 m",
      fluid: "therminol_66",
      pipe_nps: "2-1/2\"",
      pipe_sch: "sch40_id_mm",
      material: "commercial_steel",
      length_suction_m: 5.0,
      length_discharge_m: 90.0,
      static_head_m: 8.0,
      suction_level_m: 2.0,
      pressure_suct_bar: 1.013,
      pressure_disc_bar: 1.500,
      pump: "pump_iso_65_40_200",
      vfd_hz: 50.0,
      fittings_suction: [
        { type: "tank_inlet_sharp", count: 1 },
        { type: "gate_valve_open", count: 1 },
        { type: "strainer_y", count: 1 },
        { type: "elbow_90_long", count: 2 }
      ],
      fittings_discharge: [
        { type: "check_valve_swing", count: 1 },
        { type: "gate_valve_open", count: 2 },
        { type: "elbow_90_std", count: 5 },
        { type: "pipe_exit_tank", count: 1 }
      ]
    },
    {
      id: "preset_glycol_chiller",
      title: "Recirculación etilenglicol 50 % (gran caudal, 1450 RPM)",
      title_en: "50% ethylene glycol recirculation (high flow, 1450 RPM)",
      summary: "NPS 4\" Sch 40 · Δz = 6 m · L_imp = 65 m · 1450 RPM",
      summary_en: "NPS 4\" Sch 40 · Δz = 6 m · L_disc = 65 m · 1450 RPM",
      fluid: "glycol_50",
      pipe_nps: "4\"",
      pipe_sch: "sch40_id_mm",
      material: "commercial_steel",
      length_suction_m: 4.5,
      length_discharge_m: 65.0,
      static_head_m: 6.0,
      suction_level_m: 1.8,
      pressure_suct_bar: 1.013,
      pressure_disc_bar: 1.013,
      pump: "pump_low_speed_80_50",
      vfd_hz: 50.0,
      fittings_suction: [
        { type: "tank_inlet_rounded", count: 1 },
        { type: "butterfly_valve_open", count: 1 },
        { type: "elbow_90_long", count: 1 }
      ],
      fittings_discharge: [
        { type: "check_valve_swing", count: 1 },
        { type: "butterfly_valve_open", count: 2 },
        { type: "elbow_90_long", count: 4 },
        { type: "pipe_exit_tank", count: 1 }
      ]
    }
  ]
};
