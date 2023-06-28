/**
 * PIPING ENGINE - Base de Datos de Fluidos, Cañerías ASME/ANSI y Accesorios
 * Propiedades termofísicas, especificaciones dimensionales y coeficientes de fricción Crane TP-410.
 */

window.PIPING_DATA = {
  fluids: {
    water_20: {
      id: "water_20",
      name: "Agua de Proceso (20 °C)",
      temp_c: 20,
      density: 998.2,       // kg/m3
      viscosity: 1.002e-3,   // Pa*s (1.002 cP)
      vapor_pressure: 2339,  // Pa (0.0234 bar abs)
      description: "Agua dulce estándar a temperatura ambiente de planta."
    },
    water_60: {
      id: "water_60",
      name: "Agua Caliente Industrial (60 °C)",
      temp_c: 60,
      density: 983.2,
      viscosity: 0.467e-3,
      vapor_pressure: 19940, // Pa (~0.20 bar abs)
      description: "Agua de lavado y circuito térmico de proceso."
    },
    water_90: {
      id: "water_90",
      name: "Agua a Alta Temperatura (90 °C - Riesgo Cavitación)",
      temp_c: 90,
      density: 965.3,
      viscosity: 0.315e-3,
      vapor_pressure: 70140, // Pa (~0.70 bar abs)
      description: "Agua de alimentación de calderas o retorno de condensado."
    },
    therminol_66: {
      id: "therminol_66",
      name: "Fluido Térmico (Therminol 66 a 50 °C)",
      temp_c: 50,
      density: 985.0,
      viscosity: 18.5e-3,   // 18.5 cP
      vapor_pressure: 15.0,  // Pa (extremadamente baja)
      description: "Aceite térmico sintético para circuitos de calentamiento indirecto."
    },
    lube_oil_vg46: {
      id: "lube_oil_vg46",
      name: "Aceite Lubricante Hidráulico (ISO VG 46 a 40 °C)",
      temp_c: 40,
      density: 875.0,
      viscosity: 40.2e-3,   // 40.2 cP
      vapor_pressure: 1.0,
      description: "Fluido hidráulico de transmisión de potencia y lubricación de maquinaria."
    },
    glycol_50: {
      id: "glycol_50",
      name: "Solución Etilenglicol 50% v/v (20 °C)",
      temp_c: 20,
      density: 1070.0,
      viscosity: 3.50e-3,   // 3.5 cP
      vapor_pressure: 1800,
      description: "Salmuera anticongelante para sistemas de agua helada (chillers)."
    },
    diesel: {
      id: "diesel",
      name: "Gasoil / Combustible Diesel (20 °C)",
      temp_c: 20,
      density: 835.0,
      viscosity: 3.20e-3,
      vapor_pressure: 500,
      description: "Combustible hidrocarburo para generadores y calderas."
    }
  },

  materials: {
    commercial_steel: {
      id: "commercial_steel",
      name: "Acero al Carbono Comercial (Nuevo)",
      roughness_mm: 0.045,
      description: "Tubería ASTM A53 / A106 estándar para vapor, agua y condensados."
    },
    stainless_steel: {
      id: "stainless_steel",
      name: "Acero Inoxidable (AISI 304 / 316 Estirado)",
      roughness_mm: 0.015,
      description: "Líneas sanitarias, químicos agresivos o circuitos de teñido."
    },
    pvc_hdpe: {
      id: "pvc_hdpe",
      name: "Plástico Industrial (PVC / PEAD / Polipropileno)",
      roughness_mm: 0.0015,
      description: "Líneas de efluentes, agua tratada o dosificación de reactivos."
    },
    galvanized_steel: {
      id: "galvanized_steel",
      name: "Acero Galvanizado",
      roughness_mm: 0.150,
      description: "Redes contra incendio, aire comprimido o servicios auxiliares."
    },
    cast_iron: {
      id: "cast_iron",
      name: "Hierro Fundido / Fundición Dúctil",
      roughness_mm: 0.260,
      description: "Aducciones principales de toma de agua o drenajes pesados."
    },
    corroded_steel: {
      id: "corroded_steel",
      name: "Acero con Envejecimiento / Incrustaciones Leves",
      roughness_mm: 0.450,
      description: "Tuberías en servicio prolongado con aguas duras no tratadas."
    }
  },

  pipe_schedules: [
    { nps: "1/2\"",  dn: 15,  od_mm: 21.3, sch40_id_mm: 15.80, sch80_id_mm: 13.88 },
    { nps: "3/4\"",  dn: 20,  od_mm: 26.7, sch40_id_mm: 20.93, sch80_id_mm: 18.85 },
    { nps: "1\"",    dn: 25,  od_mm: 33.4, sch40_id_mm: 26.64, sch80_id_mm: 24.30 },
    { nps: "1-1/4\"",dn: 32,  od_mm: 42.2, sch40_id_mm: 35.08, sch80_id_mm: 32.50 },
    { nps: "1-1/2\"",dn: 40,  od_mm: 48.3, sch40_id_mm: 40.89, sch80_id_mm: 38.10 },
    { nps: "2\"",    dn: 50,  od_mm: 60.3, sch40_id_mm: 52.50, sch80_id_mm: 49.25 },
    { nps: "2-1/2\"",dn: 65,  od_mm: 73.0, sch40_id_mm: 62.71, sch80_id_mm: 59.00 },
    { nps: "3\"",    dn: 80,  od_mm: 88.9, sch40_id_mm: 77.92, sch80_id_mm: 73.66 },
    { nps: "4\"",    dn: 100, od_mm: 114.3, sch40_id_mm: 102.26, sch80_id_mm: 97.18 },
    { nps: "6\"",    dn: 150, od_mm: 168.3, sch40_id_mm: 154.08, sch80_id_mm: 146.36 },
    { nps: "8\"",    dn: 200, od_mm: 219.1, sch40_id_mm: 202.72, sch80_id_mm: 193.68 },
    { nps: "10\"",   dn: 250, od_mm: 273.0, sch40_id_mm: 254.50, sch80_id_mm: 242.86 },
    { nps: "12\"",   dn: 300, od_mm: 323.8, sch40_id_mm: 304.80, sch80_id_mm: 288.90 }
  ],

  fittings: {
    elbow_90_std: {
      id: "elbow_90_std",
      name: "Codo 90° Radio Estándar (R/D = 1.0)",
      k_value: 0.60
    },
    elbow_90_long: {
      id: "elbow_90_long",
      name: "Codo 90° Radio Largo (R/D = 1.5)",
      k_value: 0.35
    },
    elbow_45_std: {
      id: "elbow_45_std",
      name: "Codo 45° Estándar",
      k_value: 0.30
    },
    tee_through: {
      id: "tee_through",
      name: "Te Paso Directo (Run Through)",
      k_value: 0.35
    },
    tee_branch: {
      id: "tee_branch",
      name: "Te Salida Lateral (Branch Flow)",
      k_value: 1.20
    },
    gate_valve_open: {
      id: "gate_valve_open",
      name: "Válvula de Compuerta (100% Abierta)",
      k_value: 0.15
    },
    globe_valve_open: {
      id: "globe_valve_open",
      name: "Válvula de Globo (100% Abierta)",
      k_value: 6.00
    },
    ball_valve_open: {
      id: "ball_valve_open",
      name: "Válvula Esférica (Paso Total)",
      k_value: 0.05
    },
    butterfly_valve_open: {
      id: "butterfly_valve_open",
      name: "Válvula Mariposa (100% Abierta)",
      k_value: 0.45
    },
    check_valve_swing: {
      id: "check_valve_swing",
      name: "Válvula de Retención (Check Oscilante)",
      k_value: 2.20
    },
    tank_inlet_sharp: {
      id: "tank_inlet_sharp",
      name: "Entrada a Tubería desde Tanque (Borde Vivo)",
      k_value: 0.50
    },
    tank_inlet_rounded: {
      id: "tank_inlet_rounded",
      name: "Entrada a Tubería desde Tanque (Abocinada)",
      k_value: 0.04
    },
    pipe_exit_tank: {
      id: "pipe_exit_tank",
      name: "Salida a Tanque / Descarga Abierta",
      k_value: 1.00
    },
    strainer_y: {
      id: "strainer_y",
      name: "Filtro tipo Y Limpio",
      k_value: 1.50
    }
  },

  pumps: [
    {
      id: "pump_iso_50_32_160",
      name: "Bomba Centrífuga ISO 2858 (50-32-160 / 2900 RPM)",
      nominal_speed_rpm: 2900,
      nominal_hz: 50.0,
      // Curva H(Q): H = a*Q^2 + b*Q + c (Q en m3/h, H en m)
      h_poly: [-0.015, -0.12, 34.5],
      // Curva Rendimiento eta(Q): en %
      eta_poly: [-0.25, 7.8, 12.0],
      // Curva NPSHr(Q): NPSHr = c0 + c1*Q + c2*Q^2
      npshr_poly: [0.005, 0.08, 1.8],
      bep_flow_m3h: 15.0,
      bep_head_m: 29.5,
      bep_eta: 0.68,
      description: "Bomba estándar para agua de proceso, recirculación y alimentación general."
    },
    {
      id: "pump_iso_65_40_200",
      name: "Bomba Centrífuga ISO 2858 (65-40-200 / 2900 RPM)",
      nominal_speed_rpm: 2900,
      nominal_hz: 50.0,
      h_poly: [-0.009, -0.08, 52.0],
      eta_poly: [-0.11, 4.8, 18.0],
      npshr_poly: [0.003, 0.05, 2.1],
      bep_flow_m3h: 30.0,
      bep_head_m: 41.5,
      bep_eta: 0.72,
      description: "Bomba de media-alta presión para lavado a presión, chillers y torres de enfriamiento."
    },
    {
      id: "pump_low_speed_80_50",
      name: "Bomba de Gran Caudal (80-50-250 / 1450 RPM)",
      nominal_speed_rpm: 1450,
      nominal_hz: 50.0,
      h_poly: [-0.0035, -0.03, 21.0],
      eta_poly: [-0.035, 2.8, 20.0],
      npshr_poly: [0.0015, 0.03, 1.4],
      bep_flow_m3h: 50.0,
      bep_head_m: 16.0,
      bep_eta: 0.76,
      description: "Bomba silenciosa de 1450 RPM para trasvase continuo y fluidos con bajo NPSH disponible."
    }
  ],

  presets: [
    {
      id: "preset_water_transfer",
      title: "Trasvase de Agua de Proceso a Tanque Elevado",
      category: "Bombeo General",
      description: "Sistema clásico de planta: bomba centrífuga tomando de cisterna a nivel de suelo y descargando en tanque a 15 metros de altura a través de 80 m de cañería Sch 40 de 2\".",
      fluid: "water_20",
      pipe_nps: "2\"",
      pipe_sch: "sch40_id_mm",
      material: "commercial_steel",
      length_suction_m: 4.0,
      length_discharge_m: 80.0,
      static_head_m: 15.0,
      suction_level_m: 1.5, // Nivel por encima del eje de bomba (succión positiva)
      pressure_suct_bar: 1.013,
      pressure_disc_bar: 1.013,
      pump: "pump_iso_50_32_160",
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
      title: "Verificación Crítica de Cavitación (Agua Caliente a 90 °C)",
      category: "Cavitación y NPSH",
      description: "Bomba alimentando agua caliente a 90 °C con tensión de vapor elevada (Pv ≈ 0.70 bar). Evaluación del margen de seguridad NPSHa vs NPSHr.",
      fluid: "water_90",
      pipe_nps: "2-1/2\"",
      pipe_sch: "sch40_id_mm",
      material: "stainless_steel",
      length_suction_m: 3.0,
      length_discharge_m: 45.0,
      static_head_m: 12.0,
      suction_level_m: 2.2, // Columna de líquido positiva requerida
      pressure_suct_bar: 1.013,
      pressure_disc_bar: 1.013,
      pump: "pump_low_speed_80_50",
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
      id: "preset_parallel_branches",
      title: "División de Caudal en Ramas Paralelas (Intercambiadores)",
      category: "Redes Complejas",
      description: "Cabezal común que se bifurca en dos ramas de diferente diámetro y longitud. El caudal se distribuye automáticamente igualando la pérdida de carga ΔP.",
      fluid: "water_20",
      pipe_nps: "3\"",
      pipe_sch: "sch40_id_mm",
      material: "commercial_steel",
      total_flow_m3h: 35.0,
      branch_1: { nps: "2\"", length_m: 25.0, k_minor: 3.5 },
      branch_2: { nps: "1-1/2\"", length_m: 15.0, k_minor: 2.8 }
    },
    {
      id: "preset_control_valve_drop",
      title: "Línea de Presión con Válvula de Control Isoporcentual",
      category: "Válvulas y Regulación",
      description: "Cálculo del salto de presión a través de válvula de control automática Cv y porcentaje de apertura para estabilizar el flujo en la descarga.",
      fluid: "water_20",
      pipe_nps: "2\"",
      pipe_sch: "sch40_id_mm",
      material: "commercial_steel",
      flow_m3h: 18.0,
      valve_cv_rated: 45.0,
      valve_opening_percent: 65.0
    }
  ]
};
