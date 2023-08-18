/**
 * piping-engine — Coordinador de interfaz web estática.
 * Maneja el tema Sistema/Oscuro/Claro, navegación de módulos, estado independiente
 * de cada calculadora, renderizado de gráficos y memoria técnica imprimible.
 */

document.addEventListener('DOMContentLoaded', () => {
  const data = window.PIPING_DATA;
  if (!data) {
    console.error('No se encontró window.PIPING_DATA.');
    return;
  }

  const engine = new HydraulicEngine();
  const chartCanvas = document.getElementById('pump-chart-canvas');
  const diagramCanvas = document.getElementById('piping-diagram-canvas');

  const chartRenderer = chartCanvas ? new PumpChartRenderer(chartCanvas, engine) : null;
  const diagramRenderer = diagramCanvas ? new PipingDiagramRenderer(diagramCanvas) : null;

  // =========================================================================
  // GESTIÓN DE TEMA: SISTEMA (DEFAULT) / OSCURO / CLARO
  // =========================================================================
  const themeMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const themeButtons = document.querySelectorAll('[data-theme-btn]');

  function getSavedThemePref() {
    try {
      const saved = localStorage.getItem('piping-engine-theme');
      if (saved === 'system' || saved === 'dark' || saved === 'light') return saved;
    } catch (e) {}
    return 'system';
  }

  function applyTheme(pref, persist) {
    const valid = (pref === 'dark' || pref === 'light' || pref === 'system') ? pref : 'system';
    const resolved = valid === 'system'
      ? (themeMedia && themeMedia.matches ? 'dark' : 'light')
      : valid;

    document.documentElement.setAttribute('data-theme-pref', valid);
    document.documentElement.setAttribute('data-resolved-theme', resolved);

    if (persist) {
      try {
        localStorage.setItem('piping-engine-theme', valid);
      } catch (e) {}
    }

    themeButtons.forEach((btn) => {
      const active = btn.getAttribute('data-theme-btn') === valid;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (chartRenderer) chartRenderer.render();
    if (diagramRenderer) diagramRenderer.render();
  }

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyTheme(btn.getAttribute('data-theme-btn'), true);
    });
  });

  if (themeMedia && themeMedia.addEventListener) {
    themeMedia.addEventListener('change', () => {
      if (document.documentElement.getAttribute('data-theme-pref') === 'system') {
        applyTheme('system', false);
      }
    });
  }

  applyTheme(getSavedThemePref(), false);

  // =========================================================================
  // ESTADOS INDEPENDIENTES POR MÓDULO
  // =========================================================================
  const pumpState = {
    presetId: 'preset_water_transfer',
    fluidId: 'water_20',
    materialId: 'commercial_steel',
    roughnessMm: 0.045,
    pipeNps: '2"',
    pipeSch: 'sch40_id_mm',
    lengthSuct: 4.0,
    kSuct: 3.25,
    lengthDisc: 80.0,
    kDisc: 5.85,
    staticHead: 15.0,
    suctionLevel: 1.5,
    pressureSuctBar: 1.013,
    pressureDiscBar: 1.013,
    pumpId: 'pump_iso_50_32_160',
    vfdHz: 50.0
  };

  const singleState = {
    fluidId: 'water_20',
    materialId: 'commercial_steel',
    roughnessMm: 0.045,
    pipeNps: '3"',
    pipeSch: 'sch40_id_mm',
    flowM3h: 25.0,
    lengthM: 50.0,
    kMinor: 3.5,
    elevationM: 0.0
  };

  const valveState = {
    fluidId: 'water_20',
    flowM3h: 18.0,
    cvRated: 45.0,
    openingPct: 65,
    characteristic: 'equal_percentage'
  };

  let lastPumpCalc = null;

  // =========================================================================
  // UTILIDADES
  // =========================================================================
  function getScheduleEntry(nps) {
    return data.pipe_schedules.find((s) => s.nps === nps) || data.pipe_schedules[5];
  }

  function getInternalDiameterMm(nps, schKey) {
    const entry = getScheduleEntry(nps);
    return entry[schKey] || entry.sch40_id_mm;
  }

  function scheduleLabel(schKey) {
    return schKey === 'sch80_id_mm' ? 'Sch 80' : 'Sch 40';
  }

  function formatInt(n) {
    return Math.round(n).toLocaleString('es-AR');
  }

  function statusClass(level) {
    if (level === 'ok') return 'status-ok';
    if (level === 'warn') return 'status-warn';
    if (level === 'danger') return 'status-err';
    return 'status-neutral';
  }

  function velocityAssessment(v) {
    if (v <= 0) return { level: 'neutral', text: 'Sin circulación.' };
    if (v > 3.0) return { level: 'danger', text: 'Elevada (> 3.0 m/s): posible erosión, ruido o pérdida excesiva.' };
    if (v < 0.7) return { level: 'warn', text: 'Baja (< 0.7 m/s): posible sedimentación o cañería holgada.' };
    return { level: 'ok', text: 'Dentro del rango orientativo usual para líquidos (0.7–3.0 m/s).' };
  }

  // =========================================================================
  // NAVEGACIÓN DE SECCIONES
  // =========================================================================
  const navButtons = document.querySelectorAll('.nav-item-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  function switchTab(tabId) {
    navButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });
    tabPanels.forEach((panel) => {
      panel.classList.toggle('active', panel.id === `tab-${tabId}`);
    });

    if (tabId === 'pump-system') {
      requestAnimationFrame(() => {
        if (chartRenderer) { chartRenderer.resize(); chartRenderer.render(); }
        if (diagramRenderer) { diagramRenderer.resize(); diagramRenderer.render(); }
      });
    } else if (tabId === 'engineering-report') {
      renderEngineeringReport();
    }
  }

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.getAttribute('data-tab')));
  });

  // =========================================================================
  // POBLACIÓN DE SELECTORES
  // =========================================================================
  function fillSelect(selectEl, items, selectedVal) {
    if (!selectEl) return;
    selectEl.textContent = '';
    items.forEach(({ value, label }) => {
      const opt = document.createElement('option');
      opt.value = value;
      opt.textContent = label;
      if (value === selectedVal) opt.selected = true;
      selectEl.appendChild(opt);
    });
  }

  function fillFluidOptions(selectEl, selectedId) {
    fillSelect(
      selectEl,
      Object.values(data.fluids).map((f) => ({ value: f.id, label: f.name })),
      selectedId
    );
  }

  function fillMaterialOptions(selectEl, selectedId) {
    fillSelect(
      selectEl,
      Object.values(data.materials).map((m) => ({
        value: m.id,
        label: `${m.name} (ε ≈ ${m.roughness_mm} mm)`
      })),
      selectedId
    );
  }

  function fillNpsOptions(selectEl, selectedNps) {
    fillSelect(
      selectEl,
      data.pipe_schedules.map((p) => ({
        value: p.nps,
        label: `NPS ${p.nps} (DN ${p.dn})`
      })),
      selectedNps
    );
  }

  function initDropdowns() {
    // Módulo 1: Bomba
    fillSelect(
      document.getElementById('select-preset'),
      data.presets.map((p) => ({ value: p.id, label: p.title })),
      pumpState.presetId
    );
    fillFluidOptions(document.getElementById('select-fluid'), pumpState.fluidId);
    fillMaterialOptions(document.getElementById('select-material'), pumpState.materialId);
    fillNpsOptions(document.getElementById('select-nps'), pumpState.pipeNps);
    fillSelect(
      document.getElementById('select-pump'),
      data.pumps.map((p) => ({ value: p.id, label: p.name })),
      pumpState.pumpId
    );

    // Módulo 2: Tubería individual (estado separado)
    fillFluidOptions(document.getElementById('single-select-fluid'), singleState.fluidId);
    fillMaterialOptions(document.getElementById('single-select-mat'), singleState.materialId);
    fillNpsOptions(document.getElementById('single-select-nps'), singleState.pipeNps);

    // Módulo 4: Válvula de control (estado separado)
    fillFluidOptions(document.getElementById('cv-select-fluid'), valveState.fluidId);
  }

  // =========================================================================
  // MÓDULO 1: BOMBA Y CURVA DE SISTEMA
  // =========================================================================
  function loadPreset(presetId) {
    const p = data.presets.find((item) => item.id === presetId);
    if (!p) return;

    pumpState.presetId = p.id;
    pumpState.fluidId = p.fluid;
    pumpState.materialId = p.material;
    pumpState.roughnessMm = data.materials[p.material].roughness_mm;
    pumpState.pipeNps = p.pipe_nps;
    pumpState.pipeSch = p.pipe_sch || 'sch40_id_mm';
    pumpState.lengthSuct = p.length_suction_m;
    pumpState.lengthDisc = p.length_discharge_m;
    pumpState.staticHead = p.static_head_m;
    pumpState.suctionLevel = p.suction_level_m;
    pumpState.pressureSuctBar = p.pressure_suct_bar;
    pumpState.pressureDiscBar = p.pressure_disc_bar;
    pumpState.pumpId = p.pump;
    pumpState.vfdHz = p.vfd_hz || 50.0;

    pumpState.kSuct = (p.fittings_suction || []).reduce((acc, f) => {
      const item = data.fittings[f.type];
      return acc + (item ? item.k_value * f.count : 0);
    }, 0);

    pumpState.kDisc = (p.fittings_discharge || []).reduce((acc, f) => {
      const item = data.fittings[f.type];
      return acc + (item ? item.k_value * f.count : 0);
    }, 0);

    syncPumpInputs();
    recalculatePumpSystem();
  }

  function syncPumpInputs() {
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    };

    const p = data.presets.find((item) => item.id === pumpState.presetId);
    const presetHint = document.getElementById('preset-hint');
    if (presetHint && p) presetHint.textContent = p.summary;

    set('select-preset', pumpState.presetId);
    set('select-fluid', pumpState.fluidId);
    set('select-pump', pumpState.pumpId);
    set('select-nps', pumpState.pipeNps);
    set('select-sch', pumpState.pipeSch);
    set('select-material', pumpState.materialId);
    set('input-roughness', pumpState.roughnessMm);
    set('input-suct-length', pumpState.lengthSuct);
    set('input-suct-k', Number(pumpState.kSuct.toFixed(2)));
    set('input-disc-length', pumpState.lengthDisc);
    set('input-disc-k', Number(pumpState.kDisc.toFixed(2)));
    set('input-static-head', pumpState.staticHead);
    set('input-suct-level', pumpState.suctionLevel);
    set('input-p-suct', pumpState.pressureSuctBar);
    set('input-p-disc', pumpState.pressureDiscBar);
    set('slider-vfd-hz', pumpState.vfdHz);
    set('input-vfd-hz', pumpState.vfdHz.toFixed(1));
  }

  function recalculatePumpSystem() {
    const fluid = data.fluids[pumpState.fluidId] || data.fluids.water_20;
    const material = data.materials[pumpState.materialId] || data.materials.commercial_steel;
    const pumpDef = data.pumps.find((p) => p.id === pumpState.pumpId) || data.pumps[0];
    const sched = getScheduleEntry(pumpState.pipeNps);
    const pipeIdMm = getInternalDiameterMm(pumpState.pipeNps, pumpState.pipeSch);
    const areaCm2 = Math.PI * Math.pow(pipeIdMm / 10.0, 2) / 4.0;

    // Notas de entrada transparentes
    const fluidHint = document.getElementById('fluid-props-hint');
    if (fluidHint) {
      fluidHint.textContent = `ρ = ${fluid.density.toFixed(1)} kg/m³ · μ = ${(fluid.viscosity * 1000).toFixed(3)} mPa·s · Pv = ${(fluid.vapor_pressure / 1000).toFixed(2)} kPa abs`;
    }

    const geomHint = document.getElementById('pump-geom-hint');
    if (geomHint) {
      geomHint.textContent = `Geometría real usada en el cálculo: D_int = ${pipeIdMm.toFixed(2)} mm · OD = ${sched.od_mm.toFixed(1)} mm · A = ${areaCm2.toFixed(2)} cm²`;
    }

    const rpm = pumpDef.nominal_speed_rpm * (pumpState.vfdHz / pumpDef.nominal_hz);
    const vfdHint = document.getElementById('vfd-rpm-hint');
    if (vfdHint) {
      vfdHint.textContent = `Velocidad escalada: ${Math.round(rpm)} RPM (${((pumpState.vfdHz / pumpDef.nominal_hz) * 100).toFixed(0)} % de nominal ${pumpDef.nominal_speed_rpm} RPM)`;
    }

    const systemParams = {
      fluid: fluid,
      pipe_id_mm: pipeIdMm,
      material_roughness_mm: pumpState.roughnessMm,
      length_suct_m: pumpState.lengthSuct,
      k_suct: pumpState.kSuct,
      length_disc_m: pumpState.lengthDisc,
      k_disc: pumpState.kDisc,
      static_head_m: pumpState.staticHead,
      suction_level_m: pumpState.suctionLevel,
      pressure_suct_bar: pumpState.pressureSuctBar,
      pressure_disc_bar: pumpState.pressureDiscBar
    };

    const op = engine.findOperatingPoint(pumpDef, systemParams, pumpState.vfdHz);
    lastPumpCalc = { fluid, material, pumpDef, sched, pipeIdMm, areaCm2, systemParams, op };

    renderPumpSummary(lastPumpCalc);
    renderPumpTrace(lastPumpCalc);
    renderSideSummary(lastPumpCalc);
    renderCavitationPanel(lastPumpCalc);

    if (chartRenderer) {
      chartRenderer.updateData(pumpDef, systemParams, op, pumpState.vfdHz);
    }
    if (diagramRenderer) {
      diagramRenderer.updateData(systemParams, op, {
        nps: pumpState.pipeNps,
        schLabel: scheduleLabel(pumpState.pipeSch),
        hz: pumpState.vfdHz
      });
    }

    const reportPanel = document.getElementById('tab-engineering-report');
    if (reportPanel && reportPanel.classList.contains('active')) {
      renderEngineeringReport();
    }
  }

  function renderSideSummary(calc) {
    const set = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    set('side-fluid', calc.fluid.name);
    set('side-pipe', `${pumpState.pipeNps} ${scheduleLabel(pumpState.pipeSch)}`);
    set('side-id', `${calc.pipeIdMm.toFixed(2)} mm`);
    set('side-hz', `${pumpState.vfdHz.toFixed(1)} Hz`);
    set('side-q', calc.op.no_operating_point ? '0.0 m³/h' : `${calc.op.flow_m3h.toFixed(2)} m³/h`);
    set('side-h', `${calc.op.head_m.toFixed(2)} m`);
  }

  function renderPumpSummary(calc) {
    const container = document.getElementById('pump-operating-summary');
    if (!container) return;
    const op = calc.op;

    if (op.no_operating_point) {
      container.innerHTML = `
        <div class="inline-notice">
          <span class="status-err">Sin punto de operación:</span>
          la altura a caudal nulo de la bomba (<strong>${op.shutoff_head_m.toFixed(2)} m</strong> a ${pumpState.vfdHz.toFixed(1)} Hz)
          es menor que la carga estática total del sistema (<strong>${op.required_static_head_m.toFixed(2)} m</strong>).
          Caudal resultante: <strong>0.00 m³/h</strong>. Aumente la frecuencia VFD, seleccione una bomba de mayor altura o reduzca la carga estática.
        </div>
      `;
      return;
    }

    const vel = velocityAssessment(op.velocity_ms);
    const cavCls = statusClass(op.cavitation_status.level);
    const velCls = statusClass(vel.level);
    const regCls = statusClass(op.regime_info.level);

    container.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <caption>Resultados en el punto de operación (intersección H<sub>bomba</sub> = H<sub>sistema</sub>)</caption>
          <thead>
            <tr>
              <th>Magnitud</th>
              <th class="num">Valor</th>
              <th>Magnitud</th>
              <th class="num">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Caudal operativo Q</td>
              <td class="num"><strong>${op.flow_m3h.toFixed(2)} m³/h</strong> (${op.flow_lps.toFixed(2)} L/s · ${op.mass_flow_kgs.toFixed(2)} kg/s)</td>
              <td>Altura manométrica H</td>
              <td class="num"><strong>${op.head_m.toFixed(2)} m</strong> (${op.pressure_bar.toFixed(3)} bar)</td>
            </tr>
            <tr>
              <td>Velocidad media v</td>
              <td class="num"><span class="${velCls}">${op.velocity_ms.toFixed(2)} m/s</span></td>
              <td>Reynolds / Régimen</td>
              <td class="num">${formatInt(op.reynolds)} · <span class="${regCls}">${op.regime_info.regime}</span></td>
            </tr>
            <tr>
              <td>Factor de fricción Darcy f</td>
              <td class="num">${op.friction_factor.toFixed(5)} (${op.friction_iterations} iter.)</td>
              <td>Rendimiento bomba η</td>
              <td class="num">${(op.efficiency * 100).toFixed(1)} %</td>
            </tr>
            <tr>
              <td>Potencia hidráulica / al eje</td>
              <td class="num">${op.hydraulic_power_kw.toFixed(2)} kW / <strong>${op.shaft_power_kw.toFixed(2)} kW</strong> (${op.shaft_power_hp.toFixed(2)} HP)</td>
              <td>Cavitación (NPSHa / NPSHr)</td>
              <td class="num">${op.npsh_available_m.toFixed(2)} / ${op.npsh_required_m.toFixed(2)} m (Δ ${op.npsh_margin_m >= 0 ? '+' : ''}${op.npsh_margin_m.toFixed(2)} m) · <span class="${cavCls}">${op.cavitation_status.label}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  function renderPumpTrace(calc) {
    const body = document.getElementById('pump-calc-trace-body');
    if (!body) return;
    const op = calc.op;
    const sb = op.system_breakdown;

    body.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Término / parámetro</th>
              <th>Modelo o fuente</th>
              <th class="num">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Diámetro interno real D<sub>int</sub></td>
              <td>NPS ${pumpState.pipeNps} ${scheduleLabel(pumpState.pipeSch)} (OD ${calc.sched.od_mm.toFixed(1)} mm)</td>
              <td class="num">${calc.pipeIdMm.toFixed(2)} mm</td>
            </tr>
            <tr>
              <td>Rugosidad absoluta ε / relativa ε/D</td>
              <td>Valor editable en formulario (material: ${calc.material.name})</td>
              <td class="num">${pumpState.roughnessMm} mm / ${op.rel_roughness.toExponential(3)}</td>
            </tr>
            <tr>
              <td>Propiedades del fluido (${calc.fluid.name})</td>
              <td>${calc.fluid.source}</td>
              <td class="num">ρ=${calc.fluid.density.toFixed(1)} kg/m³, μ=${(calc.fluid.viscosity * 1000).toFixed(3)} mPa·s</td>
            </tr>
            <tr>
              <td>Correlación de fricción Darcy</td>
              <td>${op.friction_method} (tol = 10⁻⁷)</td>
              <td class="num">f = ${op.friction_factor.toFixed(5)} (${op.friction_iterations} iter.)</td>
            </tr>
            <tr>
              <td>Carga estática geométrica Δz</td>
              <td>Diferencia de cota entre tanques</td>
              <td class="num">${sb.h_geom_m.toFixed(3)} m</td>
            </tr>
            <tr>
              <td>Carga por diferencia de presión ΔP<sub>tanques</sub>/(ρg)</td>
              <td>(${pumpState.pressureDiscBar.toFixed(3)} − ${pumpState.pressureSuctBar.toFixed(3)}) bar abs</td>
              <td class="num">${sb.h_press_m.toFixed(3)} m</td>
            </tr>
            <tr>
              <td>Pérdida distribuida en succión h<sub>f,suct</sub></td>
              <td>Darcy-Weisbach, L = ${pumpState.lengthSuct.toFixed(1)} m</td>
              <td class="num">${sb.h_suct_pipe_m.toFixed(3)} m</td>
            </tr>
            <tr>
              <td>Pérdida localizada en succión h<sub>m,suct</sub></td>
              <td>ΣK<sub>suct</sub> = ${pumpState.kSuct.toFixed(2)}</td>
              <td class="num">${sb.h_suct_minor_m.toFixed(3)} m</td>
            </tr>
            <tr>
              <td>Pérdida distribuida en impulsión h<sub>f,imp</sub></td>
              <td>Darcy-Weisbach, L = ${pumpState.lengthDisc.toFixed(1)} m</td>
              <td class="num">${sb.h_disc_pipe_m.toFixed(3)} m</td>
            </tr>
            <tr>
              <td>Pérdida localizada en impulsión h<sub>m,imp</sub></td>
              <td>ΣK<sub>imp</sub> = ${pumpState.kDisc.toFixed(2)}</td>
              <td class="num">${sb.h_disc_minor_m.toFixed(3)} m</td>
            </tr>
            <tr class="row-selected">
              <td>Altura total requerida por el sistema H<sub>sistema</sub></td>
              <td>Suma de carga estática + pérdidas dinámicas (bisección: ${op.solver_iterations || 0} iter.)</td>
              <td class="num">${sb.h_total_m.toFixed(3)} m</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  // =========================================================================
  // MÓDULO 2: PÉRDIDA EN TUBERÍA INDIVIDUAL (ESTADO INDEPENDIENTE)
  // =========================================================================
  function calculateSinglePipe() {
    const fluid = data.fluids[singleState.fluidId] || data.fluids.water_20;
    const sched = getScheduleEntry(singleState.pipeNps);
    const pipeIdMm = getInternalDiameterMm(singleState.pipeNps, singleState.pipeSch);
    const D = pipeIdMm / 1000.0;
    const area = Math.PI * D * D / 4.0;
    const qM3s = Math.max(0, singleState.flowM3h) / 3600.0;
    const mFlow = qM3s * fluid.density;
    const v = area > 0 ? qM3s / area : 0;

    const re = engine.calcReynolds(v, D, fluid.density, fluid.viscosity);
    const relRough = D > 0 ? (singleState.roughnessMm / 1000.0) / D : 0;
    const fric = engine.calcColebrookWhite(re, relRough);
    const regime = engine.getFlowRegime(re);

    const pipeLoss = engine.calcDarcyWeisbach(fric.f, singleState.lengthM, D, v, fluid.density);
    const minorLoss = engine.calcMinorLoss(singleState.kMinor, v, fluid.density);
    const dzM = singleState.elevationM;
    const dzPa = fluid.density * engine.g * dzM;
    const dzKpa = dzPa / 1000.0;
    const dzBar = dzPa / 1e5;

    const fricTotalM = pipeLoss.hf_m + minorLoss.hm_m;
    const fricTotalKpa = pipeLoss.dp_kpa + minorLoss.dp_kpa;
    const fricTotalBar = pipeLoss.dp_bar + minorLoss.dp_bar;

    const totalM = fricTotalM + dzM;
    const totalKpa = fricTotalKpa + dzKpa;
    const totalBar = fricTotalBar + dzBar;

    const vel = velocityAssessment(v);

    // Comparación con diámetros nominales vecinos (anterior, actual, siguiente)
    const idx = data.pipe_schedules.findIndex((s) => s.nps === singleState.pipeNps);
    const candidateIdxs = [idx - 1, idx, idx + 1].filter((i) => i >= 0 && i < data.pipe_schedules.length);
    const candidateRows = candidateIdxs.map((i) => {
      const c = data.pipe_schedules[i];
      const cidMm = c[singleState.pipeSch] || c.sch40_id_mm;
      const cD = cidMm / 1000.0;
      const cA = Math.PI * cD * cD / 4.0;
      const cV = cA > 0 ? qM3s / cA : 0;
      const cRe = engine.calcReynolds(cV, cD, fluid.density, fluid.viscosity);
      const cRel = cD > 0 ? (singleState.roughnessMm / 1000.0) / cD : 0;
      const cF = engine.calcColebrookWhite(cRe, cRel).f;
      const cPipe = engine.calcDarcyWeisbach(cF, singleState.lengthM, cD, cV, fluid.density);
      const cMin = engine.calcMinorLoss(singleState.kMinor, cV, fluid.density);
      const cVelAssess = velocityAssessment(cV);
      const isSelected = c.nps === singleState.pipeNps;
      return `
        <tr class="${isSelected ? 'row-selected' : ''}">
          <td>NPS ${c.nps} (DN ${c.dn})${isSelected ? ' [actual]' : ''}</td>
          <td class="num">${cidMm.toFixed(2)} mm</td>
          <td class="num"><span class="${statusClass(cVelAssess.level)}">${cV.toFixed(2)} m/s</span></td>
          <td class="num">${formatInt(cRe)}</td>
          <td class="num">${cF.toFixed(5)}</td>
          <td class="num">${cPipe.head_loss_per_100m.toFixed(2)} m/100m</td>
          <td class="num">${(cPipe.dp_bar + cMin.dp_bar).toFixed(3)} bar</td>
        </tr>
      `;
    }).join('');

    const out = document.getElementById('single-pipe-output');
    if (!out) return;

    out.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <caption>Resultados del tramo — NPS ${singleState.pipeNps} ${scheduleLabel(singleState.pipeSch)} (D<sub>int</sub> = ${pipeIdMm.toFixed(2)} mm, OD = ${sched.od_mm.toFixed(1)} mm)</caption>
          <thead>
            <tr>
              <th>Parámetro</th>
              <th class="num">Valor</th>
              <th>Observación / modelo</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Caudal volumétrico / másico</td>
              <td class="num">${singleState.flowM3h.toFixed(2)} m³/h (${(qM3s * 1000).toFixed(2)} L/s)</td>
              <td>Flujo másico: ${mFlow.toFixed(3)} kg/s (ρ = ${fluid.density.toFixed(1)} kg/m³)</td>
            </tr>
            <tr>
              <td>Velocidad media v</td>
              <td class="num"><span class="${statusClass(vel.level)}">${v.toFixed(3)} m/s</span></td>
              <td>${vel.text}</td>
            </tr>
            <tr>
              <td>Número de Reynolds (Re)</td>
              <td class="num">${formatInt(re)}</td>
              <td><span class="${statusClass(regime.level)}">${regime.regime}</span> — ${regime.desc}</td>
            </tr>
            <tr>
              <td>Rugosidad relativa (ε / D<sub>int</sub>)</td>
              <td class="num">${relRough.toExponential(3)}</td>
              <td>ε = ${singleState.roughnessMm} mm, D<sub>int</sub> = ${pipeIdMm.toFixed(2)} mm</td>
            </tr>
            <tr>
              <td>Factor de fricción Darcy (f)</td>
              <td class="num">${fric.f.toFixed(5)}</td>
              <td>${fric.method}${fric.iterations > 0 ? ` (${fric.iterations} iteraciones)` : ''}</td>
            </tr>
            <tr>
              <td>Pérdida distribuida (h<sub>f</sub>)</td>
              <td class="num">${pipeLoss.hf_m.toFixed(3)} m · ${pipeLoss.dp_kpa.toFixed(2)} kPa</td>
              <td>${pipeLoss.dp_bar.toFixed(4)} bar (gradiente: ${pipeLoss.head_loss_per_100m.toFixed(2)} m/100m · ${pipeLoss.dp_kpa_per_100m.toFixed(1)} kPa/100m)</td>
            </tr>
            <tr>
              <td>Pérdida localizada (h<sub>m</sub>)</td>
              <td class="num">${minorLoss.hm_m.toFixed(3)} m · ${minorLoss.dp_kpa.toFixed(2)} kPa</td>
              <td>${minorLoss.dp_bar.toFixed(4)} bar (ΣK = ${singleState.kMinor.toFixed(2)})</td>
            </tr>
            <tr>
              <td>Contribución estática (Δz)</td>
              <td class="num">${dzM.toFixed(3)} m · ${dzKpa.toFixed(2)} kPa</td>
              <td>${dzBar.toFixed(4)} bar (Δz = ${dzM >= 0 ? '+' : ''}${dzM.toFixed(2)} m)</td>
            </tr>
            <tr class="row-selected">
              <td>Total pérdidas por fricción (h<sub>f</sub> + h<sub>m</sub>)</td>
              <td class="num">${fricTotalM.toFixed(3)} m · ${fricTotalKpa.toFixed(2)} kPa</td>
              <td>${fricTotalBar.toFixed(4)} bar</td>
            </tr>
            <tr class="row-selected">
              <td>Diferencia total de carga / presión (fricción + Δz)</td>
              <td class="num">${totalM.toFixed(3)} m · ${totalKpa.toFixed(2)} kPa</td>
              <td>${totalBar.toFixed(4)} bar</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3 class="sub-heading">Sensibilidad por diámetro nominal vecino (${scheduleLabel(singleState.pipeSch)}, Q = ${singleState.flowM3h.toFixed(1)} m³/h)</h3>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Diámetro candidato</th>
              <th class="num">D<sub>int</sub></th>
              <th class="num">Velocidad</th>
              <th class="num">Reynolds</th>
              <th class="num">Darcy f</th>
              <th class="num">Gradiente</th>
              <th class="num">ΔP fricción total</th>
            </tr>
          </thead>
          <tbody>${candidateRows}</tbody>
        </table>
      </div>
    `;
  }

  // =========================================================================
  // MÓDULO 3: CAVITACIÓN Y NPSH
  // =========================================================================
  function renderCavitationPanel(calc) {
    const container = document.getElementById('cavitation-details-container');
    if (!container || !calc) return;

    const op = calc.op;
    const nb = op.npsh_breakdown;
    const fluid = calc.fluid;
    const st = op.cavitation_status;

    container.innerHTML = `
      <div class="inline-notice">
        <strong>Dictamen:</strong> <span class="${statusClass(st.level)}">${st.label}</span> — ${st.recommendation}
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <caption>Evaluación NPSH en el punto de trabajo (Q = ${op.flow_m3h.toFixed(2)} m³/h · ${fluid.name})</caption>
          <thead>
            <tr>
              <th>Parámetro</th>
              <th class="num">Valor</th>
              <th>Referencia / interpretación</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>NPSH disponible (NPSH<sub>a</sub>)</td>
              <td class="num"><strong>${op.npsh_available_m.toFixed(2)} m.c.l.</strong></td>
              <td>Energía neta sobre la tensión de vapor en la brida de aspiración.</td>
            </tr>
            <tr>
              <td>NPSH requerido (NPSH<sub>r</sub>)</td>
              <td class="num">${op.npsh_required_m.toFixed(2)} m.c.l.</td>
              <td>Curva ilustrativa de la bomba seleccionada (confirmar con curva certificada).</td>
            </tr>
            <tr>
              <td>Margen absoluto (NPSH<sub>a</sub> − NPSH<sub>r</sub>)</td>
              <td class="num"><span class="${statusClass(st.level)}">${op.npsh_margin_m >= 0 ? '+' : ''}${op.npsh_margin_m.toFixed(2)} m.c.l.</span></td>
              <td>Criterio orientativo habitual ANSI/HI: ≥ 1.0 m.</td>
            </tr>
            <tr>
              <td>Relación NPSH<sub>a</sub> / NPSH<sub>r</sub></td>
              <td class="num">${op.npsh_ratio.toFixed(2)}</td>
              <td>Criterio orientativo habitual ANSI/HI: ≥ 1.30.</td>
            </tr>
            <tr>
              <td>Presión de vapor absoluta P<sub>v</sub>(T)</td>
              <td class="num">${(fluid.vapor_pressure / 1000).toFixed(2)} kPa abs</td>
              <td>${(fluid.vapor_pressure / 1e5).toFixed(4)} bar abs (${fluid.name}).</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3 class="sub-heading">Desglose término a término de NPSH<sub>a</sub></h3>
      <div class="eq-block">
        NPSH<sub>a</sub> =
        <span class="eq-frac"><span class="eq-num">P<sub>suct,abs</sub></span><span class="eq-den">ρ · g</span></span>
        −
        <span class="eq-frac"><span class="eq-num">P<sub>v</sub>(T)</span><span class="eq-den">ρ · g</span></span>
        + z<sub>suct</sub> − h<sub>f,suct</sub> − h<sub>m,suct</sub>
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Término</th>
              <th>Origen</th>
              <th class="num">Aporte (m.c.l.)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Presión absoluta sobre superficie libre (+P<sub>suct,abs</sub> / ρg)</td>
              <td>P<sub>suct</sub> = ${pumpState.pressureSuctBar.toFixed(3)} bar abs</td>
              <td class="num">+${nb.h_surface_m.toFixed(3)}</td>
            </tr>
            <tr>
              <td>Presión de vapor del líquido (−P<sub>v</sub> / ρg)</td>
              <td>P<sub>v</sub> = ${(fluid.vapor_pressure / 1000).toFixed(2)} kPa abs</td>
              <td class="num">−${nb.h_vapor_m.toFixed(3)}</td>
            </tr>
            <tr>
              <td>Cota estática de succión (z<sub>suct</sub>)</td>
              <td>${nb.suction_level_m >= 0 ? 'Succión inundada (nivel sobre eje)' : 'Aspiración negativa (nivel bajo eje)'}</td>
              <td class="num">${nb.suction_level_m >= 0 ? '+' : ''}${nb.suction_level_m.toFixed(3)}</td>
            </tr>
            <tr>
              <td>Pérdida distribuida en línea de succión (−h<sub>f,suct</sub>)</td>
              <td>L<sub>suct</sub> = ${pumpState.lengthSuct.toFixed(1)} m, D<sub>int</sub> = ${calc.pipeIdMm.toFixed(2)} mm</td>
              <td class="num">−${nb.hf_suct_m.toFixed(3)}</td>
            </tr>
            <tr>
              <td>Pérdida localizada en succión (−h<sub>m,suct</sub>)</td>
              <td>ΣK<sub>suct</sub> = ${pumpState.kSuct.toFixed(2)}</td>
              <td class="num">−${nb.hm_suct_m.toFixed(3)}</td>
            </tr>
            <tr class="row-selected">
              <td>Total NPSH<sub>a</sub> en brida de succión</td>
              <td>Suma algebraica</td>
              <td class="num">${nb.npsh_a_m.toFixed(3)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  // =========================================================================
  // MÓDULO 4: VÁLVULA DE CONTROL (Cv / Kv)
  // =========================================================================
  function calculateControlValve() {
    const fluid = data.fluids[valveState.fluidId] || data.fluids.water_20;
    const sg = fluid.density / 1000.0;
    const res = engine.calcControlValve(
      valveState.cvRated,
      valveState.openingPct,
      valveState.flowM3h,
      sg,
      valveState.characteristic
    );

    const charLabels = {
      equal_percentage: 'Isoporcentual (R = 50)',
      linear: 'Lineal',
      quick_opening: 'Apertura rápida (√x)'
    };

    const sweepPcts = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    let closestPct = sweepPcts[0];
    let minDist = Infinity;
    sweepPcts.forEach((p) => {
      const d = Math.abs(p - valveState.openingPct);
      if (d < minDist) { minDist = d; closestPct = p; }
    });

    const sweepRows = sweepPcts.map((pct) => {
      const r = engine.calcControlValve(valveState.cvRated, pct, valveState.flowM3h, sg, valveState.characteristic);
      const isClose = pct === closestPct;
      return `
        <tr class="${isClose ? 'row-selected' : ''}">
          <td class="num">${pct} %</td>
          <td class="num">${r.cv_actual.toFixed(2)}</td>
          <td class="num">${r.kv_actual.toFixed(2)}</td>
          <td class="num">${r.dp_bar.toFixed(3)}</td>
          <td class="num">${r.dp_kpa.toFixed(1)}</td>
          <td class="num">${r.dp_m.toFixed(2)}</td>
        </tr>
      `;
    }).join('');

    const out = document.getElementById('control-valve-output');
    if (!out) return;

    out.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <caption>Resultado en apertura seleccionada (${res.opening_percent} % · ${charLabels[valveState.characteristic]})</caption>
          <thead>
            <tr>
              <th>Magnitud</th>
              <th class="num">Valor</th>
              <th>Detalle</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Gravedad específica (SG)</td>
              <td class="num">${sg.toFixed(4)}</td>
              <td>${fluid.name} (ρ = ${fluid.density.toFixed(1)} kg/m³)</td>
            </tr>
            <tr>
              <td>C<sub>v</sub> efectivo / K<sub>v</sub> efectivo</td>
              <td class="num">${res.cv_actual.toFixed(2)} / ${res.kv_actual.toFixed(2)}</td>
              <td>K<sub>v</sub> = 0.865 · C<sub>v</sub> (sobre C<sub>v,nom</sub> = ${res.cv_rated.toFixed(1)})</td>
            </tr>
            <tr class="row-selected">
              <td>Caída de presión ΔP</td>
              <td class="num">${res.dp_bar.toFixed(3)} bar · ${res.dp_kpa.toFixed(1)} kPa</td>
              <td>${res.dp_m.toFixed(2)} m.c.l. (válido para líquido sin flasheo ni flujo bloqueado)</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3 class="sub-heading">Tabla de aperturas (Q = ${valveState.flowM3h.toFixed(1)} m³/h, C<sub>v,nom</sub> = ${valveState.cvRated.toFixed(1)})</h3>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th class="num">Apertura</th>
              <th class="num">C<sub>v</sub></th>
              <th class="num">K<sub>v</sub></th>
              <th class="num">ΔP (bar)</th>
              <th class="num">ΔP (kPa)</th>
              <th class="num">ΔP (m.c.l.)</th>
            </tr>
          </thead>
          <tbody>${sweepRows}</tbody>
        </table>
      </div>
    `;
  }

  // =========================================================================
  // MÓDULO 5: MEMORIA DE CÁLCULO (DINÁMICA Y HONESTA)
  // =========================================================================
  function renderEngineeringReport() {
    const container = document.getElementById('report-document-body');
    if (!container || !lastPumpCalc) return;

    const { fluid, material, pumpDef, sched, pipeIdMm, op } = lastPumpCalc;
    const sb = op.system_breakdown;
    const vel = velocityAssessment(op.velocity_ms);
    const today = new Intl.DateTimeFormat('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());

    // Evaluación honesta del estado global
    let overallStatus = 'CONFORME A VERIFICACIÓN PRELIMINAR';
    let overallCls = 'status-ok';
    if (op.no_operating_point) {
      overallStatus = 'NO CONFORME — SIN PUNTO DE OPERACIÓN';
      overallCls = 'status-err';
    } else if (op.cavitation_status.level === 'danger') {
      overallStatus = 'NO CONFORME — RIESGO DE CAVITACIÓN';
      overallCls = 'status-err';
    } else if (op.cavitation_status.level === 'warn' || vel.level === 'danger' || vel.level === 'warn' || op.regime_info.level === 'warn') {
      overallStatus = 'CON OBSERVACIONES (REVISAR VELOCIDAD / MARGEN NPSH / TRANSICIÓN)';
      overallCls = 'status-warn';
    }

    container.innerHTML = `
      <div class="report-header">
        <h3>MEMORIA DE CÁLCULO HIDRÁULICO</h3>
        <div class="report-subtitle">Verificación de línea de bombeo centrífugo y pérdida de carga unidimensional</div>
        <div class="report-meta">
          <div><strong>Software:</strong> piping-engine v2.5.0 (módulo web estático)</div>
          <div><strong>Fecha de emisión:</strong> ${today}</div>
          <div><strong>Sistema de unidades:</strong> Sistema Internacional (SI)</div>
          <div><strong>Estado del cálculo:</strong> <span class="${overallCls}">${overallStatus}</span></div>
          <div><strong>Bomba seleccionada:</strong> ${pumpDef.name}</div>
          <div><strong>Frecuencia / velocidad:</strong> ${pumpState.vfdHz.toFixed(1)} Hz (${Math.round(op.speed_rpm)} RPM)</div>
        </div>
      </div>

      <div class="report-section">
        <h4>1. Propiedades del fluido</h4>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Propiedad</th>
                <th>Símbolo</th>
                <th class="num">Valor</th>
                <th>Unidad</th>
                <th>Fuente / base</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Fluido</td>
                <td>—</td>
                <td class="num">${fluid.name}</td>
                <td>—</td>
                <td>${fluid.source}</td>
              </tr>
              <tr>
                <td>Densidad</td>
                <td class="eq-inline">ρ</td>
                <td class="num">${fluid.density.toFixed(1)}</td>
                <td>kg/m³</td>
                <td>Temperatura de referencia ${fluid.temp_c} °C</td>
              </tr>
              <tr>
                <td>Viscosidad dinámica</td>
                <td class="eq-inline">μ</td>
                <td class="num">${(fluid.viscosity * 1000).toFixed(3)}</td>
                <td>mPa·s (cP)</td>
                <td>Régimen estacionario newtoniano</td>
              </tr>
              <tr>
                <td>Presión de vapor absoluta</td>
                <td class="eq-inline">P<sub>v</sub></td>
                <td class="num">${(fluid.vapor_pressure / 1000).toFixed(2)}</td>
                <td>kPa abs</td>
                <td>Saturación a ${fluid.temp_c} °C</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="report-section">
        <h4>2. Geometría de cañerías y condiciones de contorno</h4>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tramo</th>
                <th>NPS / Cédula</th>
                <th class="num">D<sub>int</sub> (mm)</th>
                <th class="num">Longitud (m)</th>
                <th>Material / ε (mm)</th>
                <th class="num">ΣK</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Succión</td>
                <td>${pumpState.pipeNps} ${scheduleLabel(pumpState.pipeSch)} (OD ${sched.od_mm} mm)</td>
                <td class="num">${pipeIdMm.toFixed(2)}</td>
                <td class="num">${pumpState.lengthSuct.toFixed(1)}</td>
                <td>${material.name} (ε = ${pumpState.roughnessMm} mm)</td>
                <td class="num">${pumpState.kSuct.toFixed(2)}</td>
              </tr>
              <tr>
                <td>Impulsión</td>
                <td>${pumpState.pipeNps} ${scheduleLabel(pumpState.pipeSch)} (OD ${sched.od_mm} mm)</td>
                <td class="num">${pipeIdMm.toFixed(2)}</td>
                <td class="num">${pumpState.lengthDisc.toFixed(1)}</td>
                <td>${material.name} (ε = ${pumpState.roughnessMm} mm)</td>
                <td class="num">${pumpState.kDisc.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p style="margin: 0.4rem 0 0 0; font-size: 0.9rem;">
          Desnivel geométrico Δz = ${pumpState.staticHead.toFixed(2)} m · Nivel en succión z<sub>suct</sub> = ${pumpState.suctionLevel.toFixed(2)} m ·
          P<sub>T1</sub> = ${pumpState.pressureSuctBar.toFixed(3)} bar abs · P<sub>T2</sub> = ${pumpState.pressureDiscBar.toFixed(3)} bar abs.
        </p>
      </div>

      <div class="report-section">
        <h4>3. Ecuaciones aplicadas</h4>
        <div class="eq-block">
          Re = <span class="eq-frac"><span class="eq-num">ρ · v · D<sub>int</sub></span><span class="eq-den">μ</span></span>
          &nbsp;&nbsp;|&nbsp;&nbsp;
          h<sub>f</sub> = f · <span class="eq-frac"><span class="eq-num">L</span><span class="eq-den">D<sub>int</sub></span></span> · <span class="eq-frac"><span class="eq-num">v<sup>2</sup></span><span class="eq-den">2g</span></span>
          &nbsp;&nbsp;|&nbsp;&nbsp;
          h<sub>m</sub> = (ΣK) · <span class="eq-frac"><span class="eq-num">v<sup>2</sup></span><span class="eq-den">2g</span></span>
          &nbsp;&nbsp;|&nbsp;&nbsp;
          P<sub>eje</sub> = <span class="eq-frac"><span class="eq-num">ρ · g · Q · H</span><span class="eq-den">η</span></span>
        </div>
      </div>

      <div class="report-section">
        <h4>4. Resultados en el punto de operación</h4>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Variable</th>
                <th class="num">Resultado</th>
                <th>Unidad</th>
                <th>Verificación / nota</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Caudal operativo Q<sub>OP</sub></td>
                <td class="num"><strong>${op.flow_m3h.toFixed(2)}</strong></td>
                <td>m³/h (${op.flow_lps.toFixed(2)} L/s)</td>
                <td>${op.no_operating_point ? 'Bomba sin capacidad para vencer carga estática' : `Intersección H_bomba = H_sistema (${op.solver_iterations} iter. bisección)`}</td>
              </tr>
              <tr>
                <td>Altura manométrica H<sub>OP</sub></td>
                <td class="num"><strong>${op.head_m.toFixed(2)}</strong></td>
                <td>m.c.l. (${op.pressure_bar.toFixed(3)} bar)</td>
                <td>Estática total: ${sb.h_static_m.toFixed(2)} m · Fricción + accesorios: ${sb.h_friction_m.toFixed(2)} m</td>
              </tr>
              <tr>
                <td>Velocidad media v</td>
                <td class="num">${op.velocity_ms.toFixed(3)}</td>
                <td>m/s</td>
                <td>${vel.text}</td>
              </tr>
              <tr>
                <td>Número de Reynolds Re</td>
                <td class="num">${formatInt(op.reynolds)}</td>
                <td>adimensional</td>
                <td>Régimen: ${op.regime_info.regime}</td>
              </tr>
              <tr>
                <td>Factor de fricción Darcy f</td>
                <td class="num">${op.friction_factor.toFixed(5)}</td>
                <td>adimensional</td>
                <td>${op.friction_method}</td>
              </tr>
              <tr>
                <td>Rendimiento hidráulico η</td>
                <td class="num">${(op.efficiency * 100).toFixed(1)}</td>
                <td>%</td>
                <td>Evaluado sobre curva ilustrativa (BEP nominal ≈ ${(pumpDef.bep_eta * 100).toFixed(1)} % a ${pumpDef.bep_flow_m3h} m³/h)</td>
              </tr>
              <tr>
                <td>Potencia hidráulica / al eje</td>
                <td class="num">${op.hydraulic_power_kw.toFixed(2)} / <strong>${op.shaft_power_kw.toFixed(2)}</strong></td>
                <td>kW (${op.shaft_power_hp.toFixed(2)} HP)</td>
                <td>Potencia mecánica en eje (no incluye rendimiento del motor eléctrico)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="report-section">
        <h4>5. Verificación de cavitación (NPSH)</h4>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="num">NPSH<sub>a</sub> (m.c.l.)</th>
                <th class="num">NPSH<sub>r</sub> (m.c.l.)</th>
                <th class="num">Margen ΔNPSH (m.c.l.)</th>
                <th class="num">Relación NPSH<sub>a</sub>/NPSH<sub>r</sub></th>
                <th>Dictamen</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td class="num">${op.npsh_available_m.toFixed(2)}</td>
                <td class="num">${op.npsh_required_m.toFixed(2)}</td>
                <td class="num">${op.npsh_margin_m >= 0 ? '+' : ''}${op.npsh_margin_m.toFixed(2)}</td>
                <td class="num">${op.npsh_ratio.toFixed(2)}</td>
                <td><span class="${statusClass(op.cavitation_status.level)}">${op.cavitation_status.label}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p style="margin: 0.4rem 0 0 0; font-size: 0.9rem;">${op.cavitation_status.recommendation}</p>
      </div>

      <div class="report-disclaimer">
        Alcance: las curvas de bomba precargadas son ilustrativas y las propiedades corresponden a tablas de referencia a temperatura fija.
        Esta memoria preliminar requiere revisión por ingeniería y verificación contra hojas de datos certificadas de fabricantes y normativa vigente.
      </div>
    `;
  }

  // =========================================================================
  // ENLACE DE EVENTOS DE FORMULARIOS
  // =========================================================================
  function bindEvents() {
    // Módulo 1: Bomba
    document.getElementById('select-preset')?.addEventListener('change', (e) => {
      loadPreset(e.target.value);
    });

    document.getElementById('select-fluid')?.addEventListener('change', (e) => {
      pumpState.fluidId = e.target.value;
      recalculatePumpSystem();
    });

    document.getElementById('select-pump')?.addEventListener('change', (e) => {
      pumpState.pumpId = e.target.value;
      recalculatePumpSystem();
    });

    document.getElementById('select-nps')?.addEventListener('change', (e) => {
      pumpState.pipeNps = e.target.value;
      recalculatePumpSystem();
    });

    document.getElementById('select-sch')?.addEventListener('change', (e) => {
      pumpState.pipeSch = e.target.value;
      recalculatePumpSystem();
    });

    document.getElementById('select-material')?.addEventListener('change', (e) => {
      pumpState.materialId = e.target.value;
      const mat = data.materials[pumpState.materialId];
      if (mat) {
        pumpState.roughnessMm = mat.roughness_mm;
        const rInput = document.getElementById('input-roughness');
        if (rInput) rInput.value = mat.roughness_mm;
      }
      recalculatePumpSystem();
    });

    const bindPumpNum = (id, key, minVal = -Infinity) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (!Number.isNaN(val) && val >= minVal) {
          pumpState[key] = val;
          recalculatePumpSystem();
        }
      });
    };

    bindPumpNum('input-roughness', 'roughnessMm', 0);
    bindPumpNum('input-suct-length', 'lengthSuct', 0);
    bindPumpNum('input-suct-k', 'kSuct', 0);
    bindPumpNum('input-disc-length', 'lengthDisc', 0);
    bindPumpNum('input-disc-k', 'kDisc', 0);
    bindPumpNum('input-static-head', 'staticHead');
    bindPumpNum('input-suct-level', 'suctionLevel');
    bindPumpNum('input-p-suct', 'pressureSuctBar', 0.01);
    bindPumpNum('input-p-disc', 'pressureDiscBar', 0.01);

    const vfdSlider = document.getElementById('slider-vfd-hz');
    const vfdInput = document.getElementById('input-vfd-hz');
    if (vfdSlider && vfdInput) {
      vfdSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (!Number.isNaN(val)) {
          pumpState.vfdHz = val;
          vfdInput.value = val.toFixed(1);
          recalculatePumpSystem();
        }
      });
      vfdInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (!Number.isNaN(val) && val >= 20 && val <= 70) {
          pumpState.vfdHz = val;
          vfdSlider.value = Math.min(60, Math.max(30, val));
          recalculatePumpSystem();
        }
      });
    }

    // Módulo 2: Tubería individual (estado separado)
    document.getElementById('single-select-fluid')?.addEventListener('change', (e) => {
      singleState.fluidId = e.target.value;
      calculateSinglePipe();
    });
    document.getElementById('single-select-nps')?.addEventListener('change', (e) => {
      singleState.pipeNps = e.target.value;
      calculateSinglePipe();
    });
    document.getElementById('single-select-sch')?.addEventListener('change', (e) => {
      singleState.pipeSch = e.target.value;
      calculateSinglePipe();
    });
    document.getElementById('single-select-mat')?.addEventListener('change', (e) => {
      singleState.materialId = e.target.value;
      const mat = data.materials[singleState.materialId];
      if (mat) {
        singleState.roughnessMm = mat.roughness_mm;
        const rInput = document.getElementById('single-input-roughness');
        if (rInput) rInput.value = mat.roughness_mm;
      }
      calculateSinglePipe();
    });

    const bindSingleNum = (id, key, minVal = -Infinity) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (!Number.isNaN(val) && val >= minVal) {
          singleState[key] = val;
          calculateSinglePipe();
        }
      });
    };

    bindSingleNum('single-input-roughness', 'roughnessMm', 0);
    bindSingleNum('single-input-flow', 'flowM3h', 0);
    bindSingleNum('single-input-length', 'lengthM', 0);
    bindSingleNum('single-input-k', 'kMinor', 0);
    bindSingleNum('single-input-dz', 'elevationM');

    // Módulo 4: Válvula de control
    document.getElementById('cv-select-fluid')?.addEventListener('change', (e) => {
      valveState.fluidId = e.target.value;
      calculateControlValve();
    });
    document.getElementById('cv-select-char')?.addEventListener('change', (e) => {
      valveState.characteristic = e.target.value;
      calculateControlValve();
    });
    document.getElementById('cv-input-flow')?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      if (!Number.isNaN(val) && val >= 0) {
        valveState.flowM3h = val;
        calculateControlValve();
      }
    });
    document.getElementById('cv-input-rated')?.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value);
      if (!Number.isNaN(val) && val > 0) {
        valveState.cvRated = val;
        calculateControlValve();
      }
    });

    const cvSlider = document.getElementById('cv-slider-open');
    const cvInput = document.getElementById('cv-input-open');
    if (cvSlider && cvInput) {
      cvSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (!Number.isNaN(val)) {
          valveState.openingPct = val;
          cvInput.value = Math.round(val);
          calculateControlValve();
        }
      });
      cvInput.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (!Number.isNaN(val) && val >= 1 && val <= 100) {
          valveState.openingPct = val;
          cvSlider.value = Math.max(5, Math.min(100, val));
          calculateControlValve();
        }
      });
    }

    // Módulo 5: Imprimir memoria
    document.getElementById('btn-print-report')?.addEventListener('click', () => {
      window.print();
    });
  }

  // Inicialización
  initDropdowns();
  bindEvents();
  loadPreset(pumpState.presetId);
  calculateSinglePipe();
  calculateControlValve();
});
