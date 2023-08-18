/**
 * piping-engine — Motor de cálculo hidráulico unidimensional (navegador).
 * Darcy-Weisbach, Colebrook-White (Newton-Raphson desde semilla de Haaland),
 * intersección bomba-sistema con leyes de afinidad (VFD), NPSH y válvula de control (Cv).
 */

class HydraulicEngine {
  constructor() {
    this.g = 9.80665; // m/s²
  }

  /**
   * Número de Reynolds: Re = (rho * |v| * D) / mu
   */
  calcReynolds(velocity, diameter, density, viscosity) {
    if (viscosity <= 0 || diameter <= 0) return 0;
    return (density * Math.abs(velocity) * diameter) / viscosity;
  }

  /**
   * Clasificación del régimen de flujo
   */
  getFlowRegime(re) {
    if (re <= 0) {
      return { regime: "Sin flujo", level: "neutral", desc: "Velocidad nula." };
    }
    if (re < 2300) {
      return {
        regime: "Laminar",
        level: "info",
        desc: "Flujo dominado por viscosidad (f = 64 / Re)."
      };
    }
    if (re <= 4000) {
      return {
        regime: "Transicional",
        level: "warn",
        desc: "Zona de transición (2300 <= Re <= 4000); interpolación lineal entre laminar y turbulento."
      };
    }
    return {
      regime: "Turbulento",
      level: "ok",
      desc: "Régimen turbulento resuelto por Colebrook-White."
    };
  }

  /**
   * Aproximación explícita de Haaland (1983), usada como semilla de Newton-Raphson.
   */
  calcHaaland(re, relRoughness) {
    if (re < 2300) return 64.0 / Math.max(re, 1e-5);
    const term = Math.pow(relRoughness / 3.7, 1.11) + (6.9 / re);
    const invSqrtF = -1.8 * Math.log10(term);
    return Math.pow(1.0 / invSqrtF, 2);
  }

  /**
   * Factor de fricción de Darcy según régimen:
   * - Laminar (Re < 2300): 64 / Re
   * - Transición (2300..4000): interpolación entre f(2300) y Colebrook(4000)
   * - Turbulento (Re > 4000): Colebrook-White por Newton-Raphson (tol = 1e-7)
   */
  calcColebrookWhite(re, relRoughness) {
    if (re <= 0) {
      return { f: 0, method: "Sin flujo", iterations: 0 };
    }
    if (re < 2300) {
      return { f: 64.0 / Math.max(re, 1e-5), method: "Hagen-Poiseuille (64/Re)", iterations: 0 };
    }
    if (re <= 4000) {
      const f_lam = 64.0 / 2300.0;
      const turb = this.solveColebrookNewton(4000.0, relRoughness);
      const alpha = (re - 2300.0) / (4000.0 - 2300.0);
      return {
        f: f_lam + alpha * (turb.f - f_lam),
        method: "Transición (interpolación laminar-Colebrook)",
        iterations: turb.iterations
      };
    }
    return this.solveColebrookNewton(re, relRoughness);
  }

  solveColebrookNewton(re, relRoughness) {
    const f_init = this.calcHaaland(re, relRoughness);
    let x = 1.0 / Math.sqrt(f_init); // x = 1 / sqrt(f)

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
      x -= dx;

      if (Math.abs(dx) < tol) break;
    }

    return {
      f: 1.0 / (x * x),
      method: "Colebrook-White (Newton-Raphson)",
      iterations: iterations
    };
  }

  /**
   * Pérdida distribuida de Darcy-Weisbach:
   * hf [m] = f * (L / D) * (v² / 2g)
   * dp [Pa] = f * (L / D) * (rho * v² / 2)
   */
  calcDarcyWeisbach(f, length, diameter, velocity, density) {
    const L = Math.max(0, length);
    const v = Math.abs(velocity);
    const dynamicPressure = 0.5 * density * v * v;
    const hf = diameter > 0 ? f * (L / diameter) * (v * v / (2.0 * this.g)) : 0;
    const dp = diameter > 0 ? f * (L / diameter) * dynamicPressure : 0;

    return {
      hf_m: hf,
      dp_pa: dp,
      dp_bar: dp / 1e5,
      dp_kpa: dp / 1000.0,
      head_loss_per_100m: L > 0 ? (hf / L) * 100.0 : 0,
      dp_kpa_per_100m: L > 0 ? ((dp / 1000.0) / L) * 100.0 : 0
    };
  }

  /**
   * Pérdida localizada por accesorios: hm [m] = sum(K) * v² / (2g)
   */
  calcMinorLoss(kTotal, velocity, density) {
    const K = Math.max(0, kTotal);
    const v = Math.abs(velocity);
    const dynamicPressure = 0.5 * density * v * v;
    const hm = K * (v * v / (2.0 * this.g));
    const dp = K * dynamicPressure;

    return {
      hm_m: hm,
      dp_pa: dp,
      dp_bar: dp / 1e5,
      dp_kpa: dp / 1000.0
    };
  }

  /**
   * Evaluación de curva de bomba con leyes de afinidad (VFD).
   */
  evalPumpCurve(pumpDef, flow_m3h, current_hz = 50.0) {
    const ratio = Math.max(0.1, current_hz / pumpDef.nominal_hz);
    const q_ref = Math.max(0, flow_m3h) / ratio;

    const [a, b, c] = pumpDef.h_poly;
    const h_ref = a * q_ref * q_ref + b * q_ref + c;
    const h_actual = Math.max(0, h_ref * ratio * ratio);

    const [ea, eb, ec] = pumpDef.eta_poly;
    const eta_pct = ea * q_ref * q_ref + eb * q_ref + ec;
    const eta_val = Math.min(0.92, Math.max(0.05, eta_pct / 100.0));

    const [na, nb, nc] = pumpDef.npshr_poly;
    const npshr_ref = na * q_ref * q_ref + nb * q_ref + nc;
    const npshr_actual = Math.max(0.5, npshr_ref * Math.pow(ratio, 1.8));

    return {
      head_m: h_actual,
      eta: eta_val,
      npshr_m: npshr_actual,
      speed_rpm: pumpDef.nominal_speed_rpm * ratio
    };
  }

  /**
   * Caudal de corte (H_bomba = 0) para dimensionar ejes y búsqueda de raíz.
   */
  getPumpRunoutFlow(pumpDef, current_hz = 50.0) {
    const ratio = Math.max(0.1, current_hz / pumpDef.nominal_hz);
    const [a, b, c] = pumpDef.h_poly;
    if (a < 0) {
      const disc = b * b - 4 * a * c;
      if (disc > 0) {
        const q_ref_max = (-b - Math.sqrt(disc)) / (2 * a);
        if (q_ref_max > 0) return q_ref_max * ratio;
      }
    }
    return 150.0 * ratio;
  }

  /**
   * Curva resistente del sistema:
   * H_sys(Q) = Δz + (P_disc - P_suct) / (rho * g) + hf_suct + hm_suct + hf_disc + hm_disc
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
    const area = Math.PI * diameter * diameter / 4.0;
    const flow_m3s = Math.max(0, flow_m3h) / 3600.0;
    const velocity = area > 0 ? flow_m3s / area : 0;

    const dp_tanks_pa = (pressure_disc_bar - pressure_suct_bar) * 1e5;
    const h_press_m = dp_tanks_pa / (fluid.density * this.g);
    const h_static_total = static_head_m + h_press_m;

    if (flow_m3h <= 1e-6) {
      return {
        h_total_m: h_static_total,
        h_static_m: h_static_total,
        h_geom_m: static_head_m,
        h_press_m: h_press_m,
        h_friction_m: 0,
        h_suct_pipe_m: 0,
        h_suct_minor_m: 0,
        h_disc_pipe_m: 0,
        h_disc_minor_m: 0,
        velocity_ms: 0,
        reynolds: 0,
        rel_roughness: diameter > 0 ? (material_roughness_mm / 1000.0) / diameter : 0,
        f: 0,
        friction_method: "Sin flujo",
        friction_iterations: 0
      };
    }

    const re = this.calcReynolds(velocity, diameter, fluid.density, fluid.viscosity);
    const relRough = (material_roughness_mm / 1000.0) / diameter;
    const fric = this.calcColebrookWhite(re, relRough);

    const suct_pipe = this.calcDarcyWeisbach(fric.f, length_suct_m, diameter, velocity, fluid.density);
    const suct_minor = this.calcMinorLoss(k_suct, velocity, fluid.density);
    const disc_pipe = this.calcDarcyWeisbach(fric.f, length_disc_m, diameter, velocity, fluid.density);
    const disc_minor = this.calcMinorLoss(k_disc, velocity, fluid.density);

    const h_dynamic_m = suct_pipe.hf_m + suct_minor.hm_m + disc_pipe.hf_m + disc_minor.hm_m;

    return {
      h_total_m: h_static_total + h_dynamic_m,
      h_static_m: h_static_total,
      h_geom_m: static_head_m,
      h_press_m: h_press_m,
      h_friction_m: h_dynamic_m,
      h_suct_pipe_m: suct_pipe.hf_m,
      h_suct_minor_m: suct_minor.hm_m,
      h_disc_pipe_m: disc_pipe.hf_m,
      h_disc_minor_m: disc_minor.hm_m,
      velocity_ms: velocity,
      reynolds: re,
      rel_roughness: relRough,
      f: fric.f,
      friction_method: fric.method,
      friction_iterations: fric.iterations
    };
  }

  /**
   * Resuelve el punto de operación (intersección H_bomba(Q) = H_sistema(Q)) por bisección.
   */
  findOperatingPoint(pumpDef, systemParams, current_hz = 50.0) {
    const shutoff = this.evalPumpCurve(pumpDef, 0, current_hz);
    const sysZero = this.calcSystemCurve({ ...systemParams, flow_m3h: 0 });
    const runoutQ = this.getPumpRunoutFlow(pumpDef, current_hz);

    if (shutoff.head_m <= sysZero.h_total_m) {
      const npshZero = this.calcNPSHa({ ...systemParams, flow_m3h: 0 });
      return {
        no_operating_point: true,
        shutoff_head_m: shutoff.head_m,
        required_static_head_m: sysZero.h_total_m,
        runout_flow_m3h: runoutQ,
        speed_rpm: shutoff.speed_rpm,
        flow_m3h: 0,
        flow_lps: 0,
        mass_flow_kgs: 0,
        head_m: shutoff.head_m,
        pressure_bar: (systemParams.fluid.density * this.g * shutoff.head_m) / 1e5,
        efficiency: 0,
        hydraulic_power_kw: 0,
        shaft_power_kw: 0,
        shaft_power_hp: 0,
        velocity_ms: 0,
        reynolds: 0,
        rel_roughness: sysZero.rel_roughness,
        friction_factor: 0,
        friction_method: "Sin flujo",
        friction_iterations: 0,
        regime_info: this.getFlowRegime(0),
        system_breakdown: sysZero,
        npsh_available_m: npshZero.npsh_a_m,
        npsh_required_m: shutoff.npshr_m,
        npsh_margin_m: npshZero.npsh_a_m - shutoff.npshr_m,
        npsh_ratio: npshZero.npsh_a_m / Math.max(0.1, shutoff.npshr_m),
        npsh_breakdown: npshZero,
        suction_loss_m: 0,
        cavitation_status: {
          level: "danger",
          label: "Sin caudal (altura insuficiente)",
          recommendation: `La altura a caudal nulo de la bomba (${shutoff.head_m.toFixed(2)} m) no alcanza la carga estática total del sistema (${sysZero.h_total_m.toFixed(2)} m).`
        }
      };
    }

    let q_min = 0.0;
    let q_max = Math.max(runoutQ, 1.0);
    // Garantizar que en q_max la bomba esté por debajo de la curva del sistema
    for (let k = 0; k < 10; k++) {
      const pHi = this.evalPumpCurve(pumpDef, q_max, current_hz);
      const sHi = this.calcSystemCurve({ ...systemParams, flow_m3h: q_max });
      if (pHi.head_m <= sHi.h_total_m) break;
      q_max *= 1.5;
    }

    let q_mid = 0;
    let solverIter = 0;
    for (let i = 0; i < 60; i++) {
      solverIter++;
      q_mid = 0.5 * (q_min + q_max);
      const pMid = this.evalPumpCurve(pumpDef, q_mid, current_hz);
      const sMid = this.calcSystemCurve({ ...systemParams, flow_m3h: q_mid });
      const diff = pMid.head_m - sMid.h_total_m;

      if (Math.abs(diff) < 1e-4) break;
      if (diff > 0) q_min = q_mid;
      else q_max = q_mid;
    }

    const final_flow_m3h = q_mid;
    const pump_res = this.evalPumpCurve(pumpDef, final_flow_m3h, current_hz);
    const sys_res = this.calcSystemCurve({ ...systemParams, flow_m3h: final_flow_m3h });

    const flow_m3s = final_flow_m3h / 3600.0;
    const mass_flow_kgs = flow_m3s * systemParams.fluid.density;
    const hydraulic_power_kw = (systemParams.fluid.density * this.g * flow_m3s * pump_res.head_m) / 1000.0;
    const shaft_power_kw = hydraulic_power_kw / pump_res.eta;
    const shaft_power_hp = shaft_power_kw * 1.341022;

    const npsh = this.calcNPSHa({ ...systemParams, flow_m3h: final_flow_m3h });

    return {
      no_operating_point: false,
      shutoff_head_m: shutoff.head_m,
      required_static_head_m: sysZero.h_total_m,
      runout_flow_m3h: runoutQ,
      solver_iterations: solverIter,
      speed_rpm: pump_res.speed_rpm,
      flow_m3h: final_flow_m3h,
      flow_lps: final_flow_m3h / 3.6,
      mass_flow_kgs: mass_flow_kgs,
      head_m: pump_res.head_m,
      pressure_bar: (systemParams.fluid.density * this.g * pump_res.head_m) / 1e5,
      efficiency: pump_res.eta,
      hydraulic_power_kw: hydraulic_power_kw,
      shaft_power_kw: shaft_power_kw,
      shaft_power_hp: shaft_power_hp,
      velocity_ms: sys_res.velocity_ms,
      reynolds: sys_res.reynolds,
      rel_roughness: sys_res.rel_roughness,
      friction_factor: sys_res.f,
      friction_method: sys_res.friction_method,
      friction_iterations: sys_res.friction_iterations,
      regime_info: this.getFlowRegime(sys_res.reynolds),
      system_breakdown: sys_res,
      npsh_available_m: npsh.npsh_a_m,
      npsh_required_m: pump_res.npshr_m,
      npsh_margin_m: npsh.npsh_a_m - pump_res.npshr_m,
      npsh_ratio: npsh.npsh_a_m / Math.max(0.1, pump_res.npshr_m),
      npsh_breakdown: npsh,
      suction_loss_m: npsh.suction_losses_m,
      cavitation_status: this.evaluateCavitationRisk(npsh.npsh_a_m, pump_res.npshr_m)
    };
  }

  /**
   * NPSH disponible en la brida de succión:
   * NPSHa = (P_suct,abs - Pv) / (rho * g) + z_suct - (hf_suct + hm_suct)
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
    const area = Math.PI * diameter * diameter / 4.0;
    const flow_m3s = Math.max(0, flow_m3h) / 3600.0;
    const velocity = area > 0 ? flow_m3s / area : 0;

    const h_press = (pressure_suct_bar * 1e5) / (fluid.density * this.g);
    const h_vap = fluid.vapor_pressure / (fluid.density * this.g);

    let hf_suct = 0;
    let hm_suct = 0;
    if (flow_m3h > 1e-6) {
      const re = this.calcReynolds(velocity, diameter, fluid.density, fluid.viscosity);
      const relRough = (material_roughness_mm / 1000.0) / diameter;
      const { f } = this.calcColebrookWhite(re, relRough);
      hf_suct = this.calcDarcyWeisbach(f, length_suct_m, diameter, velocity, fluid.density).hf_m;
      hm_suct = this.calcMinorLoss(k_suct, velocity, fluid.density).hm_m;
    }

    const suction_losses_m = hf_suct + hm_suct;
    const npsh_a = (h_press - h_vap) + suction_level_m - suction_losses_m;

    return {
      npsh_a_m: npsh_a,
      h_surface_m: h_press,
      h_vapor_m: h_vap,
      suction_level_m: suction_level_m,
      hf_suct_m: hf_suct,
      hm_suct_m: hm_suct,
      suction_losses_m: suction_losses_m
    };
  }

  /**
   * Evaluación conservadora de margen de cavitación (referencia ANSI/HI).
   */
  evaluateCavitationRisk(npsha, npshr) {
    const margin = npsha - npshr;
    const ratio = npsha / Math.max(0.1, npshr);

    if (margin >= 1.0 && ratio >= 1.3) {
      return {
        level: "ok",
        label: "Conforme (margen adecuado)",
        recommendation: "NPSHa supera NPSHr con margen ≥ 1.0 m y relación ≥ 1.30. Validar con curva certificada del fabricante."
      };
    }
    if (margin >= 0.3 && ratio >= 1.05) {
      return {
        level: "warn",
        label: "Margen ajustado",
        recommendation: "Margen menor al recomendado habitualmente (1.0 m o relación 1.30). Un aumento de temperatura o suciedad en el filtro puede inducir cavitación."
      };
    }
    return {
      level: "danger",
      label: "Riesgo de cavitación",
      recommendation: "NPSHa insuficiente respecto de NPSHr. Aumentar nivel estático de succión, reducir pérdidas en aspiración, disminuir velocidad o seleccionar bomba de menor NPSHr."
    };
  }

  /**
   * Caída de presión en válvula de control líquida por coeficiente Cv:
   * Kv = 0.865 * Cv ; ΔP [bar] = SG * (Q [m³/h] / Kv)²
   */
  calcControlValve(cv_rated, opening_percent, flow_m3h, sg = 1.0, characteristic = "equal_percentage") {
    const pct = Math.min(100, Math.max(1, opening_percent));
    const fraction = pct / 100.0;
    let cv_actual = 0;

    if (characteristic === "equal_percentage") {
      const R = 50.0;
      cv_actual = cv_rated * Math.pow(R, fraction - 1.0);
    } else if (characteristic === "linear") {
      cv_actual = cv_rated * fraction;
    } else {
      cv_actual = cv_rated * Math.sqrt(fraction);
    }

    const kv_actual = 0.865 * cv_actual;
    const dp_bar = kv_actual > 0 ? sg * Math.pow(Math.max(0, flow_m3h) / kv_actual, 2) : 0;

    return {
      opening_percent: pct,
      cv_rated: cv_rated,
      cv_actual: cv_actual,
      kv_actual: kv_actual,
      sg: sg,
      dp_bar: dp_bar,
      dp_kpa: dp_bar * 100.0,
      dp_m: (dp_bar * 1e5) / (sg * 1000.0 * this.g)
    };
  }
}

window.HydraulicEngine = HydraulicEngine;
