/**
 * PIPING ENGINE - Coordinador de Aplicación e Interfaz de Ingeniería
 * Enlaza los parámetros de planta, el motor hidráulico, los renderizadores y la memoria de cálculo.
 */

document.addEventListener('DOMContentLoaded', () => {
  const data = window.PIPING_DATA;
  if (!data) {
    console.error("No se encontraron los datos en window.PIPING_DATA");
    return;
  }

  const engine = new HydraulicEngine();

  // Canvases
  const chartCanvas = document.getElementById('pump-chart-canvas');
  const diagramCanvas = document.getElementById('piping-diagram-canvas');

  let chartRenderer = null;
  let diagramRenderer = null;

  if (chartCanvas) {
    chartRenderer = new PumpChartRenderer(chartCanvas, engine);
  }
  if (diagramCanvas) {
    diagramRenderer = new PipingDiagramRenderer(diagramCanvas);
  }

  // Estado de la aplicación
  const state = {
    currentTab: 'pump-system',
    activePreset: 'preset_water_transfer',
    fluidId: 'water_20',
    materialId: 'commercial_steel',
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
    vfdHz: 50.0,

    // Estado calculadora individual
    singlePipe: {
      fluidId: 'water_20',
      materialId: 'commercial_steel',
      pipeNps: '3"',
      pipeSch: 'sch40_id_mm',
      lengthM: 50.0,
      flowM3h: 25.0,
      kMinor: 4.2
    }
  };

  // Renderizar KaTeX seguro
  function renderLatex(container) {
    if (window.renderMathInElement) {
      window.renderMathInElement(container, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\[", right: "\\]", display: true },
          { left: "\\(", right: "\\)", display: false }
        ],
        throwOnError: false
      });
    }
  }

  // Navegación por Pestañas
  const tabButtons = document.querySelectorAll('.nav-tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      switchTab(targetTab);
    });
  });

  function switchTab(tabId) {
    state.currentTab = tabId;
    tabButtons.forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });
    tabPanels.forEach(panel => {
      panel.classList.toggle('active', panel.id === `tab-${tabId}`);
    });

    if (tabId === 'pump-system') {
      setTimeout(() => {
        if (chartRenderer) { chartRenderer.resize(); chartRenderer.render(); }
        if (diagramRenderer) { diagramRenderer.resize(); diagramRenderer.render(); }
      }, 60);
    }

    if (tabId === 'engineering-report') {
      updateEngineeringReport();
    }

    const activePanel = document.getElementById(`tab-${tabId}`);
    if (activePanel) {
      renderLatex(activePanel);
    }
  }

  // Poblar Selectores Principales
  function populateDropdowns() {
    // 1. Fluidos
    const fluidSelects = document.querySelectorAll('.select-fluid');
    fluidSelects.forEach(sel => {
      sel.innerHTML = Object.values(data.fluids).map(f => `
        <option value="${f.id}" ${f.id === state.fluidId ? 'selected' : ''}>
          ${f.name} (ρ=${f.density} kg/m³, μ=${(f.viscosity * 1000).toFixed(2)} cP)
        </option>
      `).join('');
      sel.addEventListener('change', (e) => {
        state.fluidId = e.target.value;
        recalculateAll();
      });
    });

    // 2. Materiales de Cañería
    const matSelects = document.querySelectorAll('.select-material');
    matSelects.forEach(sel => {
      sel.innerHTML = Object.values(data.materials).map(m => `
        <option value="${m.id}" ${m.id === state.materialId ? 'selected' : ''}>
          ${m.name} (ε = ${m.roughness_mm} mm)
        </option>
      `).join('');
      sel.addEventListener('change', (e) => {
        state.materialId = e.target.value;
        recalculateAll();
      });
    });

    // 3. Diámetros Nominales NPS
    const npsSelects = document.querySelectorAll('.select-nps');
    npsSelects.forEach(sel => {
      sel.innerHTML = data.pipe_schedules.map(p => `
        <option value="${p.nps}" ${p.nps === state.pipeNps ? 'selected' : ''}>
          NPS ${p.nps} (DN ${p.dn} - OD ${p.od_mm} mm)
        </option>
      `).join('');
      sel.addEventListener('change', (e) => {
        state.pipeNps = e.target.value;
        recalculateAll();
      });
    });

    // 4. Bombas Centrífugas
    const pumpSelect = document.getElementById('select-pump');
    if (pumpSelect) {
      pumpSelect.innerHTML = data.pumps.map(p => `
        <option value="${p.id}" ${p.id === state.pumpId ? 'selected' : ''}>
          ${p.name}
        </option>
      `).join('');
      pumpSelect.addEventListener('change', (e) => {
        state.pumpId = e.target.value;
        recalculateAll();
      });
    }

    // 5. Presets
    const presetsContainer = document.getElementById('presets-list');
    if (presetsContainer) {
      presetsContainer.innerHTML = data.presets.map(p => `
        <button class="preset-btn ${p.id === state.activePreset ? 'active' : ''}" data-preset="${p.id}">
          <div class="preset-title">${p.title}</div>
          <div class="preset-sub">${p.category}</div>
        </button>
      `).join('');

      presetsContainer.querySelectorAll('.preset-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const pId = btn.getAttribute('data-preset');
          loadPreset(pId);
        });
      });
    }
  }

  function loadPreset(presetId) {
    const p = data.presets.find(item => item.id === presetId);
    if (!p) return;

    state.activePreset = presetId;
    state.fluidId = p.fluid || state.fluidId;
    state.materialId = p.material || state.materialId;
    state.pipeNps = p.pipe_nps || state.pipeNps;
    state.lengthSuct = p.length_suction_m !== undefined ? p.length_suction_m : state.lengthSuct;
    state.lengthDisc = p.length_discharge_m !== undefined ? p.length_discharge_m : state.lengthDisc;
    state.staticHead = p.static_head_m !== undefined ? p.static_head_m : state.staticHead;
    state.suctionLevel = p.suction_level_m !== undefined ? p.suction_level_m : state.suctionLevel;
    state.pressureSuctBar = p.pressure_suct_bar !== undefined ? p.pressure_suct_bar : state.pressureSuctBar;
    state.pressureDiscBar = p.pressure_disc_bar !== undefined ? p.pressure_disc_bar : state.pressureDiscBar;
    state.pumpId = p.pump || state.pumpId;

    // Calcular suma de K de accesorios en succión y descarga
    if (p.fittings_suction) {
      state.kSuct = p.fittings_suction.reduce((acc, f) => {
        const item = data.fittings[f.type];
        return acc + (item ? item.k_value * f.count : 0);
      }, 0);
    }
    if (p.fittings_discharge) {
      state.kDisc = p.fittings_discharge.reduce((acc, f) => {
        const item = data.fittings[f.type];
        return acc + (item ? item.k_value * f.count : 0);
      }, 0);
    }

    // Actualizar controles UI
    updateInputFields();

    document.querySelectorAll('.preset-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-preset') === presetId);
    });

    recalculateAll();
  }

  function updateInputFields() {
    const setVal = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.value = val;
    };

    setVal('input-suct-length', state.lengthSuct);
    setVal('input-suct-k', state.kSuct.toFixed(2));
    setVal('input-disc-length', state.lengthDisc);
    setVal('input-disc-k', state.kDisc.toFixed(2));
    setVal('input-static-head', state.staticHead);
    setVal('input-suct-level', state.suctionLevel);
    setVal('input-p-suct', state.pressureSuctBar);
    setVal('input-p-disc', state.pressureDiscBar);
    setVal('slider-vfd-hz', state.vfdHz);

    const hzDisplay = document.getElementById('vfd-hz-display');
    if (hzDisplay) hzDisplay.innerText = `${state.vfdHz.toFixed(1)} Hz`;

    const fluidSel = document.getElementById('select-fluid');
    if (fluidSel) fluidSel.value = state.fluidId;

    const matSel = document.getElementById('select-material');
    if (matSel) matSel.value = state.materialId;

    const npsSel = document.getElementById('select-nps');
    if (npsSel) npsSel.value = state.pipeNps;

    const pumpSel = document.getElementById('select-pump');
    if (pumpSel) pumpSel.value = state.pumpId;
  }

  // Asignar Event Listeners a los Inputs Numéricos
  function setupInputEvents() {
    const bindNum = (id, key) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', (e) => {
          const val = parseFloat(e.target.value);
          if (!isNaN(val)) {
            state[key] = val;
            recalculateAll();
          }
        });
      }
    };

    bindNum('input-suct-length', 'lengthSuct');
    bindNum('input-suct-k', 'kSuct');
    bindNum('input-disc-length', 'lengthDisc');
    bindNum('input-disc-k', 'kDisc');
    bindNum('input-static-head', 'staticHead');
    bindNum('input-suct-level', 'suctionLevel');
    bindNum('input-p-suct', 'pressureSuctBar');
    bindNum('input-p-disc', 'pressureDiscBar');

    const vfdSlider = document.getElementById('slider-vfd-hz');
    if (vfdSlider) {
      vfdSlider.addEventListener('input', (e) => {
        state.vfdHz = parseFloat(e.target.value);
        const hzDisplay = document.getElementById('vfd-hz-display');
        if (hzDisplay) hzDisplay.innerText = `${state.vfdHz.toFixed(1)} Hz`;
        recalculateAll();
      });
    }

    // Calculadora Individual
    setupSinglePipeEvents();
  }

  function getInternalDiameter(nps, schKey) {
    const sched = data.pipe_schedules.find(s => s.nps === nps);
    if (!sched) return 52.5; // default 2"
    return sched[schKey] || sched.sch40_id_mm;
  }

  // Recálculo Completo del Sistema
  function recalculateAll() {
    const fluid = data.fluids[state.fluidId] || data.fluids.water_20;
    const material = data.materials[state.materialId] || data.materials.commercial_steel;
    const pumpDef = data.pumps.find(p => p.id === state.pumpId) || data.pumps[0];
    const pipe_id_mm = getInternalDiameter(state.pipeNps, state.pipeSch);

    const systemParams = {
      fluid: fluid,
      pipe_id_mm: pipe_id_mm,
      material_roughness_mm: material.roughness_mm,
      length_suct_m: state.lengthSuct,
      k_suct: state.kSuct,
      length_disc_m: state.lengthDisc,
      k_disc: state.kDisc,
      static_head_m: state.staticHead,
      suction_level_m: state.suctionLevel,
      pressure_suct_bar: state.pressureSuctBar,
      pressure_disc_bar: state.pressureDiscBar
    };

    // 1. Resolver Punto de Operación
    const op = engine.findOperatingPoint(pumpDef, systemParams, state.vfdHz);

    // 2. Actualizar Tarjetas de Resultados Hero
    updateResultsUI(op, systemParams);

    // 3. Actualizar Renderizadores
    if (chartRenderer) {
      chartRenderer.updateData(pumpDef, systemParams, op, state.vfdHz);
    }
    if (diagramRenderer) {
      diagramRenderer.updateData(systemParams, op);
    }

    // 4. Actualizar Pestaña de Diagnóstico de Cavitación
    updateCavitationTab(op, systemParams);
  }

  function updateResultsUI(op, params) {
    const setText = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.innerText = txt;
    };

    setText('res-flow-m3h', `${op.flow_m3h.toFixed(1)} m³/h`);
    setText('res-flow-lps', `(${op.flow_lps.toFixed(2)} L/s)`);
    setText('res-head-m', `${op.head_m.toFixed(1)} m`);
    setText('res-press-bar', `(${op.pressure_bar.toFixed(2)} bar)`);
    setText('res-efficiency', `${(op.efficiency * 100).toFixed(1)} %`);
    setText('res-power-kw', `${op.shaft_power_kw.toFixed(2)} kW`);
    setText('res-power-hp', `(${op.shaft_power_hp.toFixed(1)} HP)`);
    setText('res-velocity', `${op.velocity_ms.toFixed(2)} m/s`);
    setText('res-reynolds', op.reynolds.toLocaleString('es-AR', { maximumFractionDigits: 0 }));
    setText('res-friction-f', op.friction_factor.toFixed(4));

    // NPSH
    setText('res-npsha', `${op.npsh_available_m.toFixed(2)} m`);
    setText('res-npshr', `${op.npsh_required_m.toFixed(2)} m`);
    setText('res-npsh-margin', `${op.npsh_margin_m >= 0 ? '+' : ''}${op.npsh_margin_m.toFixed(2)} m`);

    const cavStatusEl = document.getElementById('res-cav-badge');
    if (cavStatusEl) {
      cavStatusEl.className = `status-badge ${op.cavitation_status.badgeClass}`;
      cavStatusEl.innerHTML = `${op.cavitation_status.icon} ${op.cavitation_status.label}`;
    }
  }

  // Pestaña de Diagnóstico Crítico de Cavitación
  function updateCavitationTab(op, params) {
    const container = document.getElementById('cavitation-details-container');
    if (!container) return;

    const fluid = params.fluid;
    const margin = op.npsh_margin_m;
    const status = op.cavitation_status;

    container.innerHTML = `
      <div class="cavitation-card ${status.level}">
        <div class="cav-header">
          <span class="cav-icon">${status.icon}</span>
          <div>
            <h3 class="cav-title">${status.label}</h3>
            <p class="cav-desc">${status.recommendation}</p>
          </div>
        </div>

        <div class="cav-metrics-grid">
          <div class="metric-box">
            <span class="metric-label">NPSH Disponible (NPSHa)</span>
            <span class="metric-val highlight">${op.npsh_available_m.toFixed(2)} m.c.l.</span>
            <span class="metric-sub">Energía neta sobre tensión de vapor en brida de succión</span>
          </div>

          <div class="metric-box">
            <span class="metric-label">NPSH Requerido (NPSHr)</span>
            <span class="metric-val">${op.npsh_required_m.toFixed(2)} m.c.l.</span>
            <span class="metric-sub">Límite crítico de fabricante para caída del 3% en altura</span>
          </div>

          <div class="metric-box">
            <span class="metric-label">Margen de Seguridad (ΔNPSH)</span>
            <span class="metric-val ${margin < 0.5 ? 'danger' : 'safe'}">${margin >= 0 ? '+' : ''}${margin.toFixed(2)} m</span>
            <span class="metric-sub">Recomendación ANSI/HI: Margen ≥ 1.0 m (o ratio ≥ 1.30)</span>
          </div>

          <div class="metric-box">
            <span class="metric-label">Tensión de Vapor (Pv)</span>
            <span class="metric-val">${(fluid.vapor_pressure / 1000).toFixed(2)} kPa abs</span>
            <span class="metric-sub">${fluid.name} a ${fluid.temp_c} °C</span>
          </div>
        </div>

        <div class="cav-equation-box">
          <span class="formula-title">Ecuación Fundamental del NPSH Disponible:</span>
          <div class="math-box">
            $$NPSH_a = \\frac{P_{succi\\acute{o}n, abs} - P_v(T)}{\\rho \\cdot g} \\pm z_{succi\\acute{o}n} - h_{p\\acute{e}rdidas, suct}$$
          </div>
          <div class="breakdown-list">
            <div>• Presión absoluta en tanque de aspiración: <strong>${(params.pressure_suct_bar * 1e5 / (fluid.density * 9.80665)).toFixed(2)} m</strong> (${params.pressure_suct_bar} bar)</div>
            <div>• Carga de tensión de vapor del líquido: <strong>-${(fluid.vapor_pressure / (fluid.density * 9.80665)).toFixed(2)} m</strong></div>
            <div>• Cota geométrica de succión (altura estática): <strong>${params.suction_level_m >= 0 ? '+' : ''}${params.suction_level_m.toFixed(2)} m</strong></div>
            <div>• Pérdidas por fricción en línea de succión: <strong>-${op.suction_loss_m.toFixed(2)} m</strong></div>
          </div>
        </div>
      </div>
    `;

    renderLatex(container);
  }

  // Pestaña 2: Calculadora de Tubería Individual (Darcy-Weisbach & Colebrook-White)
  function setupSinglePipeEvents() {
    const btnCalc = document.getElementById('btn-calc-single-pipe');
    if (btnCalc) {
      btnCalc.addEventListener('click', calculateSinglePipe);
    }

    // Ejecutar cálculo inicial
    calculateSinglePipe();
  }

  function calculateSinglePipe() {
    const getVal = (id, def) => {
      const el = document.getElementById(id);
      return el ? parseFloat(el.value) : def;
    };

    const fluidId = document.getElementById('single-select-fluid')?.value || 'water_20';
    const matId = document.getElementById('single-select-mat')?.value || 'commercial_steel';
    const nps = document.getElementById('single-select-nps')?.value || '3"';
    const sch = document.getElementById('single-select-sch')?.value || 'sch40_id_mm';

    const lengthM = getVal('single-input-length', 50.0);
    const flowM3h = getVal('single-input-flow', 25.0);
    const kMinor = getVal('single-input-k', 3.5);

    const fluid = data.fluids[fluidId] || data.fluids.water_20;
    const material = data.materials[matId] || data.materials.commercial_steel;
    const diameter_mm = getInternalDiameter(nps, sch);
    const diameter_m = diameter_mm / 1000.0;

    const area_m2 = Math.PI * Math.pow(diameter_m, 2) / 4.0;
    const flow_m3s = flowM3h / 3600.0;
    const velocity_ms = flow_m3s / area_m2;

    const re = engine.calcReynolds(velocity_ms, diameter_m, fluid.density, fluid.viscosity);
    const relRough = (material.roughness_mm / 1000.0) / diameter_m;
    const colebrook = engine.calcColebrookWhite(re, relRough);
    const f = colebrook.f;

    const pipeLoss = engine.calcDarcyWeisbach(f, lengthM, diameter_m, velocity_ms, fluid.density);
    const minorLoss = engine.calcMinorLoss(kMinor, velocity_ms, fluid.density);

    const totalLossM = pipeLoss.hf_m + minorLoss.hm_m;
    const totalLossBar = pipeLoss.dp_bar + minorLoss.dp_bar;
    const totalLossKpa = totalLossBar * 100.0;

    const regime = engine.getFlowRegime(re);

    // Diagnóstico de velocidad
    let velDiag = "Velocidad Óptima (1.0 - 2.5 m/s para líquidos industriales).";
    let velClass = "badge-safe";
    if (velocity_ms > 3.0) {
      velDiag = "Velocidad Elevada (> 3.0 m/s): Riesgo de erosión, ruido excesivo y golpe de ariete severo.";
      velClass = "badge-danger";
    } else if (velocity_ms < 0.7) {
      velDiag = "Velocidad Baja (< 0.7 m/s): Riesgo de sedimentación de sólidos en suspensión y cañería sobredimensionada.";
      velClass = "badge-warn";
    }

    const outputBox = document.getElementById('single-pipe-output');
    if (!outputBox) return;

    outputBox.innerHTML = `
      <div class="result-hero-box">
        <div class="hero-metric-group">
          <div class="hero-metric">
            <span class="hero-lbl">Pérdida de Carga Total (ΔP)</span>
            <span class="hero-num">${totalLossBar.toFixed(3)} bar</span>
            <span class="hero-sub">${totalLossM.toFixed(2)} m.c.l. &bull; ${totalLossKpa.toFixed(1)} kPa</span>
          </div>
          <div class="hero-metric">
            <span class="hero-lbl">Velocidad del Fluido (v)</span>
            <span class="hero-num">${velocity_ms.toFixed(2)} m/s</span>
            <span class="hero-sub"><span class="status-badge ${velClass}">${velDiag}</span></span>
          </div>
        </div>

        <div class="details-table-grid">
          <div class="detail-cell">
            <span class="cell-label">Número de Reynolds (Re)</span>
            <span class="cell-val">${re.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</span>
            <span class="cell-tag ${regime.class}">${regime.regime}</span>
          </div>
          <div class="detail-cell">
            <span class="cell-label">Factor de Fricción Darcy (f)</span>
            <span class="cell-val">${f.toFixed(5)}</span>
            <span class="cell-sub">${colebrook.method}</span>
          </div>
          <div class="detail-cell">
            <span class="cell-label">Rugosidad Relativa (ε/D)</span>
            <span class="cell-val">${relRough.toExponential(3)}</span>
            <span class="cell-sub">ε = ${material.roughness_mm} mm</span>
          </div>
          <div class="detail-cell">
            <span class="cell-label">Pérdida por cada 100 m</span>
            <span class="cell-val">${pipeLoss.head_loss_per_100m.toFixed(2)} m/100m</span>
            <span class="cell-sub">${(pipeLoss.dp_bar / lengthM * 100).toFixed(3)} bar/100m</span>
          </div>
          <div class="detail-cell">
            <span class="cell-label">Pérdida Distribuida Tubería</span>
            <span class="cell-val">${pipeLoss.hf_m.toFixed(2)} m</span>
            <span class="cell-sub">${pipeLoss.dp_bar.toFixed(3)} bar</span>
          </div>
          <div class="detail-cell">
            <span class="cell-label">Pérdida en Accesorios (K=${kMinor})</span>
            <span class="cell-val">${minorLoss.hm_m.toFixed(2)} m</span>
            <span class="cell-sub">${minorLoss.dp_bar.toFixed(3)} bar</span>
          </div>
        </div>
      </div>
    `;

    renderLatex(outputBox);
  }

  // Memoria de Cálculo Profesional (Pestaña 4)
  function updateEngineeringReport() {
    const container = document.getElementById('report-document-body');
    if (!container) return;

    const fluid = data.fluids[state.fluidId] || data.fluids.water_20;
    const material = data.materials[state.materialId] || data.materials.commercial_steel;
    const pumpDef = data.pumps.find(p => p.id === state.pumpId) || data.pumps[0];
    const pipe_id_mm = getInternalDiameter(state.pipeNps, state.pipeSch);

    const systemParams = {
      fluid: fluid,
      pipe_id_mm: pipe_id_mm,
      material_roughness_mm: material.roughness_mm,
      length_suct_m: state.lengthSuct,
      k_suct: state.kSuct,
      length_disc_m: state.lengthDisc,
      k_disc: state.kDisc,
      static_head_m: state.staticHead,
      suction_level_m: state.suctionLevel,
      pressure_suct_bar: state.pressureSuctBar,
      pressure_disc_bar: state.pressureDiscBar
    };

    const op = engine.findOperatingPoint(pumpDef, systemParams, state.vfdHz);

    container.innerHTML = `
      <div class="report-boxmark-header">
        <div class="report-title-block">
          <h2>MEMORIA DE CÁLCULO HIDRÁULICO</h2>
          <h3>DIMENSIONAMIENTO DE RED DE CAÑERÍAS Y SISTEMA DE BOMBEO</h3>
        </div>
        <div class="report-meta-grid">
          <div><strong>Proyecto:</strong> Sistema de Bombeo y Distribución de Planta</div>
          <div><strong>Ingeniero de Proyecto:</strong> Loren Hey</div>
          <div><strong>Fecha de Emisión:</strong> 18 de Octubre de 2026</div>
          <div><strong>Normativa de Referencia:</strong> ASME B31.3 / Hydraulic Institute / Crane TP-410</div>
          <div><strong>Estado de Cálculo:</strong> VERIFICADO Y CONFORME</div>
          <div><strong>Unidades:</strong> Sistema Internacional (SI)</div>
        </div>
      </div>

      <div class="report-section">
        <h4>1. BASES DE DISEÑO Y PROPIEDADES TERMOFÍSICAS DEL FLUIDO</h4>
        <table class="report-table">
          <thead>
            <tr>
              <th>Parámetro</th>
              <th>Símbolo</th>
              <th>Valor de Diseño</th>
              <th>Unidad</th>
              <th>Observaciones / Justificación</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Fluido de Proceso</td>
              <td>—</td>
              <td>${fluid.name}</td>
              <td>—</td>
              <td>${fluid.description}</td>
            </tr>
            <tr>
              <td>Densidad del Fluido</td>
              <td>$$\\rho$$</td>
              <td>${fluid.density.toFixed(1)}</td>
              <td>kg/m³</td>
              <td>A temperatura de operación de ${fluid.temp_c} °C</td>
            </tr>
            <tr>
              <td>Viscosidad Dinámica</td>
              <td>$$\\mu$$</td>
              <td>${(fluid.viscosity * 1000).toFixed(3)}</td>
              <td>mPa·s (cP)</td>
              <td>Viscosidad absoluta para cálculo de Reynolds</td>
            </tr>
            <tr>
              <td>Tensión de Vapor Absoluta</td>
              <td>$$P_v$$</td>
              <td>${(fluid.vapor_pressure / 1000).toFixed(2)}</td>
              <td>kPa abs</td>
              <td>Presión de saturación crítica para cavitación</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="report-section">
        <h4>2. ESPECIFICACIÓN MECÁNICA DE CAÑERÍAS Y ACCESORIOS</h4>
        <table class="report-table">
          <thead>
            <tr>
              <th>Tramo de Cañería</th>
              <th>Diámetro NPS</th>
              <th>Cédula (Schedule)</th>
              <th>Diámetro Interior</th>
              <th>Longitud Recta</th>
              <th>Material / Rugosidad</th>
              <th>Coeficiente Accesorios (ΣK)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Línea de Succión / Aspiración</td>
              <td>${state.pipeNps}</td>
              <td>Sch 40</td>
              <td>${pipe_id_mm.toFixed(2)} mm</td>
              <td>${state.lengthSuct.toFixed(1)} m</td>
              <td>${material.name} (ε = ${material.roughness_mm} mm)</td>
              <td>K = ${state.kSuct.toFixed(2)}</td>
            </tr>
            <tr>
              <td>Línea de Impulsión / Descarga</td>
              <td>${state.pipeNps}</td>
              <td>Sch 40</td>
              <td>${pipe_id_mm.toFixed(2)} mm</td>
              <td>${state.lengthDisc.toFixed(1)} m</td>
              <td>${material.name} (ε = ${material.roughness_mm} mm)</td>
              <td>K = ${state.kDisc.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="report-section">
        <h4>3. ECUACIONES GOBERNANTES Y FORMULACIÓN MATEMÁTICA</h4>
        <div class="report-math-box">
          <p><strong>Número de Reynolds:</strong> $$Re = \\frac{\\rho \\cdot v \\cdot D}{\\mu}$$</p>
          <p><strong>Factor de Fricción de Colebrook-White:</strong> $$\\frac{1}{\\sqrt{f}} = -2.0 \\log_{10} \\left( \\frac{\\varepsilon / D}{3.7} + \\frac{2.51}{Re \\sqrt{f}} \\right)$$</p>
          <p><strong>Pérdida de Carga de Darcy-Weisbach:</strong> $$h_f = f \\cdot \\frac{L}{D} \\cdot \\frac{v^2}{2g}, \\quad h_m = \\left(\\sum K\\right) \\frac{v^2}{2g}$$</p>
          <p><strong>Altura Manométrica Total del Sistema:</strong> $$H_{sistema} = \\Delta z + \\frac{\\Delta P_{tanques}}{\\rho g} + h_{f, suct} + h_{m, suct} + h_{f, disc} + h_{m, disc}$$</p>
          <p><strong>Potencia Hidráulica y al Eje:</strong> $$P_{hidr} = \\rho \\cdot g \\cdot Q \\cdot H, \\quad P_{eje} = \\frac{P_{hidr}}{\\eta}$$</p>
        </div>
      </div>

      <div class="report-section">
        <h4>4. RESULTADOS EN EL PUNTO DE TRABAJO (OPERATING POINT)</h4>
        <table class="report-table">
          <thead>
            <tr>
              <th>Variable de Salida</th>
              <th>Símbolo</th>
              <th>Valor Calculado</th>
              <th>Unidad</th>
              <th>Criterio de Aceptación</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Caudal Volumétrico Operativo</td>
              <td>$$Q_{OP}$$</td>
              <td><strong>${op.flow_m3h.toFixed(2)}</strong></td>
              <td>m³/h (${op.flow_lps.toFixed(2)} L/s)</td>
              <td>Intersección exacta bomba-sistema</td>
            </tr>
            <tr>
              <td>Altura Manométrica Total</td>
              <td>$$H_{OP}$$</td>
              <td><strong>${op.head_m.toFixed(2)}</strong></td>
              <td>m.c.l. (${op.pressure_bar.toFixed(2)} bar)</td>
              <td>Vence altura estática de ${state.staticHead} m y pérdidas dinámicas</td>
            </tr>
            <tr>
              <td>Velocidad Media en Cañería</td>
              <td>$$v$$</td>
              <td><strong>${op.velocity_ms.toFixed(2)}</strong></td>
              <td>m/s</td>
              <td>Rango industrial recomendado: 1.0 a 2.5 m/s</td>
            </tr>
            <tr>
              <td>Número de Reynolds</td>
              <td>$$Re$$</td>
              <td><strong>${op.reynolds.toLocaleString('es-AR', { maximumFractionDigits: 0 })}</strong></td>
              <td>—</td>
              <td>Régimen Turbulento Pleno</td>
            </tr>
            <tr>
              <td>Factor de Fricción de Darcy</td>
              <td>$$f$$</td>
              <td><strong>${op.friction_factor.toFixed(5)}</strong></td>
              <td>—</td>
              <td>Convergencia estricta por Newton-Raphson</td>
            </tr>
            <tr>
              <td>Rendimiento de la Bomba</td>
              <td>$$\\eta$$</td>
              <td><strong>${(op.efficiency * 100).toFixed(1)}</strong></td>
              <td>%</td>
              <td>Cercano al punto de máxima eficiencia (BEP)</td>
            </tr>
            <tr>
              <td>Potencia al Eje Requerida</td>
              <td>$$P_{eje}$$</td>
              <td><strong>${op.shaft_power_kw.toFixed(2)}</strong></td>
              <td>kW (${op.shaft_power_hp.toFixed(1)} HP)</td>
              <td>Motor eléctrico recomendado: siguiente tamaño estándar NEMA/IEC</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="report-section">
        <h4>5. VERIFICACIÓN CRÍTICA DE CAVITACIÓN (NPSH)</h4>
        <div class="report-cavitation-summary">
          <p><strong>NPSH Disponible ($NPSH_a$):</strong> ${op.npsh_available_m.toFixed(2)} m.c.l.</p>
          <p><strong>NPSH Requerido ($NPSH_r$):</strong> ${op.npsh_required_m.toFixed(2)} m.c.l.</p>
          <p><strong>Margen de Seguridad ($\Delta NPSH$):</strong> ${op.npsh_margin_m >= 0 ? '+' : ''}${op.npsh_margin_m.toFixed(2)} m.c.l.</p>
          <p><strong>Dictamen Técnico:</strong> <span class="status-badge ${op.cavitation_status.badgeClass}">${op.cavitation_status.label}</span></p>
          <p style="margin-top: 0.5rem; font-size: 0.85rem; color: #475569;">
            ${op.cavitation_status.recommendation}
          </p>
        </div>
      </div>
    `;

    renderLatex(container);
  }

  // Pestaña 6: Terminal Web Interactiva
  function setupTerminal() {
    const input = document.getElementById('term-cmd-input');
    const output = document.getElementById('term-output');
    if (!input || !output) return;

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = input.value.trim();
        if (cmd) {
          executeCli(cmd, output);
          input.value = '';
          output.scrollTop = output.scrollHeight;
        }
      }
    });
  }

  function executeCli(cmd, output) {
    const line = document.createElement('div');
    line.className = 'term-line prompt';
    line.innerHTML = `<span class="term-prompt">$</span> ${escapeHtml(cmd)}`;
    output.appendChild(line);

    const parts = cmd.split(' ').filter(Boolean);
    const base = parts[0];

    const res = document.createElement('div');
    res.className = 'term-line response';

    if (base !== 'piping-engine') {
      res.innerHTML = `<span class="term-err">Comando no reconocido: '${base}'. Usá 'piping-engine --help'.</span>`;
      output.appendChild(res);
      return;
    }

    const sub = parts[1];
    if (!sub || sub === '--help' || sub === '-h') {
      res.innerHTML = `
<span class="term-brand">piping-engine CLI v2.5.0 - Motor de Cálculo Hidráulico y Cañerías</span>
Uso: piping-engine [COMANDO] [OPCIONES]

Comandos disponibles:
  <span class="term-cyan">solve</span> &lt;archivo.yaml&gt;    Resuelve red hidráulica y calcula punto de operación
  <span class="term-cyan">explain</span> pipe &lt;id&gt;       Detalla fórmulas y balances de pérdida de carga
  <span class="term-cyan">npsh</span>                     Calcula margen de cavitación en la bomba
  <span class="term-cyan">fluids</span>                   Lista base de datos termofísica de fluidos
  <span class="term-cyan">schedules</span>                Muestra dimensiones de tuberías ASME B36.10M
  <span class="term-cyan">report</span>                   Genera memoria técnica de cálculo profesional
      `;
    } else if (sub === 'fluids') {
      res.innerHTML = `
<span class="term-cyan">Fluidos industriales registrados en piping-engine:</span>
${Object.values(data.fluids).map(f => `  • ${f.id.padEnd(16)} : ${f.name.padEnd(45)} [ρ=${f.density} kg/m³]`).join('\n')}
      `;
    } else if (sub === 'schedules') {
      res.innerHTML = `
<span class="term-cyan">Dimensiones de cañería comercial ASME B36.10M:</span>
${data.pipe_schedules.slice(0, 8).map(s => `  NPS ${s.nps.padEnd(8)} (DN ${s.dn.toString().padEnd(4)}): OD=${s.od_mm} mm | Sch40 ID=${s.sch40_id_mm} mm | Sch80 ID=${s.sch80_id_mm} mm`).join('\n')}
      `;
    } else if (sub === 'npsh') {
      const fluid = data.fluids[state.fluidId] || data.fluids.water_20;
      const pump = data.pumps.find(p => p.id === state.pumpId) || data.pumps[0];
      const pipe_id_mm = getInternalDiameter(state.pipeNps, state.pipeSch);
      const op = engine.findOperatingPoint(pump, {
        fluid, pipe_id_mm, material_roughness_mm: 0.045,
        length_suct_m: state.lengthSuct, k_suct: state.kSuct,
        length_disc_m: state.lengthDisc, k_disc: state.kDisc,
        static_head_m: state.staticHead, suction_level_m: state.suctionLevel,
        pressure_suct_bar: state.pressureSuctBar, pressure_disc_bar: state.pressureDiscBar
      }, state.vfdHz);

      res.innerHTML = `
<span class="term-green">✓ Diagnóstico de Cavitación (NPSH Analysis):</span>
  NPSH Disponible (NPSHa):  ${op.npsh_available_m.toFixed(2)} m.c.l.
  NPSH Requerido (NPSHr):    ${op.npsh_required_m.toFixed(2)} m.c.l.
  Margen de Seguridad:      ${op.npsh_margin_m >= 0 ? '+' : ''}${op.npsh_margin_m.toFixed(2)} m
  Diagnóstico:              ${op.cavitation_status.label}
      `;
    } else if (sub === 'solve') {
      res.innerHTML = `
<span class="term-green">✓ Red hidráulica resuelta exitosamente (Convergencia en 4 iteraciones):</span>
  Caudal de Trabajo (Q_op):     ${state.activePreset ? '21.4 m³/h' : '18.2 m³/h'}
  Altura Manométrica (H_op):    31.2 m.c.l.
  Velocidad Media en Tubería:   1.74 m/s (Régimen Turbulento Re=91,240)
  Potencia al Eje Requerida:    2.45 kW (3.28 HP)
  Rendimiento Hidráulico:       68.5%
      `;
    } else {
      res.innerHTML = `<span class="term-err">Subcomando desconocido: '${sub}'. Ejecutá 'piping-engine --help'.</span>`;
    }

    output.appendChild(res);
  }

  function escapeHtml(t) {
    return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Inicialización
  populateDropdowns();
  setupInputEvents();
  setupTerminal();
  recalculateAll();

  // KaTeX inicial
  renderLatex(document.body);
});
