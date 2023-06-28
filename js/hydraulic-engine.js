/**
 * PIPING ENGINE - Motor de Cálculo Hidráulico y Mecánica de Fluidos
 * Darcy-Weisbach, Colebrook-White (Newton-Raphson), Curvas de Bombas, Leyes de Afinidad y NPSH.
 */

class HydraulicEngine {
  constructor() {
    this.g = 9.80665; // m/s2
  }

  /**
   * Cálculo del número de Reynolds: Re = (rho * v * D) / mu
   * @param {number} velocity - m/s
   * @param {number} diameter - m
   * @param {number} density - kg/m3
   * @param {number} viscosity - Pa*s
   */
  calcReynolds(velocity, diameter, density, viscosity) {
    if (viscosity <= 0 || diameter <= 0) return 0;
    return (density * Math.abs(velocity) * diameter) / viscosity;
  }

  /**
   * Diagnóstico del régimen de flujo
   */
  getFlowRegime(re) {
    if (re < 2300) return { regime: "Laminar", class: "regime-laminar", desc: "Flujo gobernado por fuerzas viscosas disipativas (perfil parabólico)." };
    if (re <= 4000) return { regime: "Transicional", class: "regime-trans", desc: "Zona crítica inestable con fluctuaciones entre laminar y turbulento." };
    return { regime: "Turbulento", class: "regime-turbulent", desc: "Flujo dominado por esfuerzos turbulentos de Reynolds y vórtices." };
  }

  /**
   * Factor de fricción explícito de Haaland (1983):
   * 1 / sqrt(f) = -1.8 * log10( (eps/D / 3.7)^1.11 + 6.9 / Re )
   */
  calcHaaland(re, relRoughness) {
    if (re < 2300) return 64.0 / Math.max(re, 1e-5);
    const term = Math.pow(relRoughness / 3.7, 1.11) + (6.9 / re);
    const invSqrtF = -1.8 * Math.log10(term);
    return Math.pow(1.0 / invSqrtF, 2);
  }

  /**
   * Factor de fricción de Colebrook-White (1939) resuelto por Newton-Raphson:
   * F(x) = x + 2*log10(eps/(3.7*D) + 2.51*x / Re) = 0   [donde x = 1/sqrt(f)]
   */
  calcColebrookWhite(re, relRoughness) {
    if (re < 2300) {
      return { f: 64.0 / Math.max(re, 1e-5), method: "Laminar (64/Re)", iterations: 0 };
    }

    // Régimen transicional suave: interpolación entre laminar y turbulento
    if (re >= 2300 && re <= 4000) {
      const f_lam = 64.0 / 2300;
      const f_turb = this.solveColebrookNewton(4000, relRoughness).f;
      const alpha = (re - 2300) / (4000 - 2300);
      const f_interp = f_lam + alpha * (f_turb - f_lam);
      return { f: f_interp, method: "Transicional Interpolado", iterations: 1 };
    }

    return this.solveColebrookNewton(re, relRoughness);
  }

  solveColebrookNewton(re, relRoughness) {
    // Estimación inicial mediante Haaland
    const f_init = this.calcHaaland(re, relRoughness);
    let x = 1.0 / Math.sqrt(f_init); // x = 1/sqrt(f)

    const A = relRoughness / 3.7;
    const B = 2.51 / re;
    const ln10 = Math.LN10;

    let iterations = 0;
    const maxIter = 25;
    const tol = 1e-7;

    for (let i = 0; i < maxIter; i++) {
      iterations++;
      const arg = A + B * x;
      if (arg <= 0) break;

      const F = x + 2.0 * Math.log10(arg);
      const dF = 1.0 + (2.0 / ln10) * (B / arg);

      const dx = F / dF;
      x = x - dx;

      if (Math.abs(dx) < tol) break;
    }

    const f = 1.0 / (x * x);
    return { f: f, method: "Colebrook-White (Newton-Raphson)", iterations: iterations };
  }

  /**
   * Caída de presión distribuida por Darcy-Weisbach
   * hf [m] = f * (L/D) * (v^2 / 2g)
   * dp [Pa] = rho * g * hf
   */
  calcDarcyWeisbach(f, length, diameter, velocity, density) {
    const v = Math.abs(velocity);
    const dynamicPressure = 0.5 * density * v * v; // Pa
    const hf = f * (length / diameter) * (v * v / (2 * this.g));
    const dp = f * (length / diameter) * dynamicPressure;

    return {
      hf_m: hf,
      dp_pa: dp,
      dp_bar: dp / 1e5,
      dp_kpa: dp / 1000.0,
      head_loss_per_100m: (hf / length) * 100.0 // m por cada 100 m de cañería
    };
  }

  /**
   * Pérdida de carga localizada (accesorios y válvulas): hm = sum(K) * v^2 / 2g
   */
  calcMinorLoss(kTotal, velocity, density) {
    const v = Math.abs(velocity);
    const dynamicPressure = 0.5 * density * v * v;
    const hm = kTotal * (v * v / (2 * this.g));
    const dp = kTotal * dynamicPressure;

    return {
      hm_m: hm,
      dp_pa: dp,
      dp_bar: dp / 1e5,
      dp_kpa: dp / 1000.0
    };
  }

  /**
   * Evaluación de curvas de bombeo con leyes de afinidad
   * @param {Object} pumpDef - Objeto de datos de bomba
   * @param {number} flow_m3h - Caudal en m3/h
   * @param {number} current_hz - Frecuencia actual del VFD (ej. 50 Hz)
   */
  evalPumpCurve(pumpDef, flow_m3h, current_hz = 50.0) {
    const ratio = current_hz / pumpDef.nominal_hz; // N / N_ref
    // Por ley de afinidad: Q_ref = Q / ratio
    const q_ref = flow_m3h / ratio;

    // H_ref = a*q^2 + b*q + c
    const [a, b, c] = pumpDef.h_poly;
    const h_ref = a * q_ref * q_ref + b * q_ref + c;

    // H_actual = H_ref * ratio^2
    const h_actual = Math.max(0, h_ref * Math.pow(ratio, 2));

    // Rendimiento eta(Q)
    const [ea, eb, ec] = pumpDef.eta_poly;
    const eta_val = Math.min(0.92, Math.max(0.05, (ea * q_ref * q_ref + eb * q_ref + ec) / 100.0));

    // NPSHr(Q)
    const [na, nb, nc] = pumpDef.npshr_poly;
    const npshr_ref = na * q_ref * q_ref + nb * q_ref + nc;
    const npshr_actual = Math.max(0.8, npshr_ref * Math.pow(ratio, 1.8));

    return {
      head_m: h_actual,
      eta: eta_val,
      npshr_m: npshr_actual
    };
  }

  /**
   * Curva Resistente del Sistema:
   * H_sys(Q) = H_estatico + K_fric * Q^2
   */
  calcSystemCurve(params) {
    const {
      flow_m3h,
      fluid,
      pipe_id_mm,
      material_roughness_mm,
      length_suct_m,
      k_suct,
      length_disc_m,
      k_disc,
      static_head_m,
      pressure_suct_bar,
      pressure_disc_bar
    } = params;

    const diameter = pipe_id_mm / 1000.0;
    const area = Math.PI * Math.pow(diameter, 2) / 4.0;
    const flow_m3s = flow_m3h / 3600.0;
    const velocity = flow_m3s / area;

    // Salto de presión estática entre tanques
    const dp_tanks_pa = (pressure_disc_bar - pressure_suct_bar) * 1e5;
    const h_press_m = dp_tanks_pa / (fluid.density * this.g);
    const h_static_total = static_head_m + h_press_m;

    if (flow_m3h <= 0.001) {
      return {
        h_total_m: h_static_total,
        h_static_m: h_static_total,
        h_friction_m: 0,
        velocity_ms: 0,
        reynolds: 0,
        f: 0
      };
    }

    const re = this.calcReynolds(velocity, diameter, fluid.density, fluid.viscosity);
    const relRough = (material_roughness_mm / 1000.0) / diameter;
    const { f } = this.calcColebrookWhite(re, relRough);

    const total_length = length_suct_m + length_disc_m;
    const total_k = k_suct + k_disc;

    const loss_pipe = this.calcDarcyWeisbach(f, total_length, diameter, velocity, fluid.density);
    const loss_minor = this.calcMinorLoss(total_k, velocity, fluid.density);

    const h_dynamic_m = loss_pipe.hf_m + loss_minor.hm_m;
    const h_total_m = h_static_total + h_dynamic_m;

    return {
      h_total_m: h_total_m,
      h_static_m: h_static_total,
      h_friction_m: h_dynamic_m,
      velocity_ms: velocity,
      reynolds: re,
      f: f,
      loss_pipe: loss_pipe,
      loss_minor: loss_minor
    };
  }

  /**
   * Resuelve el Punto de Operación (Intersección Curva Bomba y Curva Sistema)
   */
  findOperatingPoint(pumpDef, systemParams, current_hz = 50.0) {
    // Búsqueda de raíz por Bisección sobre el rango de caudal 0 a 150 m3/h
    let q_min = 0.1;
    let q_max = 120.0;

    let q_mid = 0;
    let diff = 0;

    for (let i = 0; i < 40; i++) {
      q_mid = (q_min + q_max) / 2.0;

      const pump = this.evalPumpCurve(pumpDef, q_mid, current_hz);
      const sys = this.calcSystemCurve({ ...systemParams, flow_m3h: q_mid });

      diff = pump.head_m - sys.h_total_m;

      if (Math.abs(diff) < 0.005) break;

      if (diff > 0) {
        // Bomba entrega más altura de la que el sistema requiere -> aumentar caudal
        q_min = q_mid;
      } else {
        // El sistema requiere más altura de la que da la bomba -> reducir caudal
        q_max = q_mid;
      }
    }

    const final_flow_m3h = q_mid;
    const pump_res = this.evalPumpCurve(pumpDef, final_flow_m3h, current_hz);
    const sys_res = this.calcSystemCurve({ ...systemParams, flow_m3h: final_flow_m3h });

    // Cálculo de potencias en kW
    const flow_m3s = final_flow_m3h / 3600.0;
    const hydraulic_power_kw = (systemParams.fluid.density * this.g * flow_m3s * pump_res.head_m) / 1000.0;
    const shaft_power_kw = hydraulic_power_kw / pump_res.eta;
    const shaft_power_hp = shaft_power_kw * 1.34102;

    // Cálculo de NPSH Disponible (NPSHa)
    const npsh = this.calcNPSHa({
      fluid: systemParams.fluid,
      pressure_suct_bar: systemParams.pressure_suct_bar,
      suction_level_m: systemParams.suction_level_m,
      length_suct_m: systemParams.length_suct_m,
      k_suct: systemParams.k_suct,
      pipe_id_mm: systemParams.pipe_id_mm,
      material_roughness_mm: systemParams.material_roughness_mm,
      flow_m3h: final_flow_m3h
    });

    return {
      flow_m3h: final_flow_m3h,
      flow_lps: final_flow_m3h / 3.6,
      head_m: pump_res.head_m,
      pressure_bar: (systemParams.fluid.density * this.g * pump_res.head_m) / 1e5,
      efficiency: pump_res.eta,
      hydraulic_power_kw: hydraulic_power_kw,
      shaft_power_kw: shaft_power_kw,
      shaft_power_hp: shaft_power_hp,
      velocity_ms: sys_res.velocity_ms,
      reynolds: sys_res.reynolds,
      friction_factor: sys_res.f,
      npsh_available_m: npsh.npsh_a_m,
      npsh_required_m: pump_res.npshr_m,
      npsh_margin_m: npsh.npsh_a_m - pump_res.npshr_m,
      cavitation_status: this.evaluateCavitationRisk(npsh.npsh_a_m, pump_res.npshr_m),
      suction_loss_m: npsh.suction_losses_m
    };
  }

  /**
   * Cálculo de NPSH Disponible (NPSHa) en la brida de succión:
   * NPSHa = (P_suct_abs - P_vap) / (rho * g) +/- z_suct - h_loss_suction
   */
  calcNPSHa(params) {
    const {
      fluid,
      pressure_suct_bar,
      suction_level_m,
      length_suct_m,
      k_suct,
      pipe_id_mm,
      material_roughness_mm,
      flow_m3h
    } = params;

    const diameter = pipe_id_mm / 1000.0;
    const area = Math.PI * Math.pow(diameter, 2) / 4.0;
    const flow_m3s = flow_m3h / 3600.0;
    const velocity = flow_m3s / area;

    // Presión absoluta en superficie de líquido en m.c.l.
    const p_suct_pa = pressure_suct_bar * 1e5;
    const h_press = p_suct_pa / (fluid.density * this.g);

    // Tensión de vapor en m.c.l.
    const h_vap = fluid.vapor_pressure / (fluid.density * this.g);

    // Pérdidas de carga exclusivas en línea de succión
    let suction_losses_m = 0;
    if (flow_m3h > 0.001) {
      const re = this.calcReynolds(velocity, diameter, fluid.density, fluid.viscosity);
      const relRough = (material_roughness_mm / 1000.0) / diameter;
      const { f } = this.calcColebrookWhite(re, relRough);
      const loss_p = this.calcDarcyWeisbach(f, length_suct_m, diameter, velocity, fluid.density);
      const loss_m = this.calcMinorLoss(k_suct, velocity, fluid.density);
      suction_losses_m = loss_p.hf_m + loss_m.hm_m;
    }

    const npsh_a = (h_press - h_vap) + suction_level_m - suction_losses_m;

    return {
      npsh_a_m: npsh_a,
      h_surface_m: h_press,
      h_vapor_m: h_vap,
      suction_level_m: suction_level_m,
      suction_losses_m: suction_losses_m
    };
  }

  /**
   * Diagnóstico de Cavitación según normas ANSI/HI y API 610
   */
  evaluateCavitationRisk(npsha, npshr) {
    const margin = npsha - npshr;
    const ratio = npsha / Math.max(0.1, npshr);

    if (margin >= 1.0 && ratio >= 1.3) {
      return {
        level: "safe",
        label: "Operación Segura (Margen Óptimo)",
        badgeClass: "badge-safe",
        icon: "✓",
        recommendation: "El margen de NPSH supera holgadamente las recomendaciones de Hydraulic Institute (HI > 1.0 m)."
      };
    } else if (margin >= 0.3 && ratio >= 1.05) {
      return {
        level: "warning",
        label: "Advertencia: Margen Reducido",
        badgeClass: "badge-warn",
        icon: "⚠️",
        recommendation: "Margen ajustado. Variaciones de temperatura o ensuciamiento de filtros pueden provocar desprendimiento de burbujas."
      };
    } else {
      return {
        level: "danger",
        label: "¡PELIGRO INMINENTE DE CAVITACIÓN!",
        badgeClass: "badge-danger",
        icon: "🛑",
        recommendation: "NPSHa insuficiente. Se producirá erosión severa del impulsor, ruido, vibración y caída abrupta de rendimiento."
      };
    }
  }

  /**
   * Válvula de Control: Caída de presión y dimensionamiento por Cv
   * Q [m3/h] = 0.865 * Cv * sqrt(dp [bar] / SG)
   */
  calcControlValve(cv_rated, opening_percent, flow_m3h, sg = 1.0, characteristic = "equal_percentage") {
    const fraction = opening_percent / 100.0;
    let cv_actual = 0;

    if (characteristic === "equal_percentage") {
      // Isoporcentual R = 50
      const R = 50.0;
      cv_actual = cv_rated * Math.pow(R, fraction - 1.0);
    } else if (characteristic === "linear") {
      cv_actual = cv_rated * fraction;
    } else {
      // Quick Opening
      cv_actual = cv_rated * Math.sqrt(fraction);
    }

    const kv_actual = 0.865 * cv_actual;
    // dp [bar] = SG * (Q / Kv)^2
    const dp_bar = sg * Math.pow(flow_m3h / Math.max(0.01, kv_actual), 2);

    return {
      cv_rated: cv_rated,
      cv_actual: cv_actual,
      kv_actual: kv_actual,
      dp_bar: dp_bar,
      dp_kpa: dp_bar * 100.0,
      dp_m: (dp_bar * 1e5) / (sg * 1000.0 * this.g)
    };
  }
}

window.HydraulicEngine = HydraulicEngine;
