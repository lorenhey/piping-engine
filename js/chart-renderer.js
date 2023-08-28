/**
 * piping-engine — Gráfico técnico de curvas H-Q, sistema, rendimiento y NPSHr.
 * Canvas HTML5 adaptado a tema claro (blanco clásico) y oscuro (negro clásico),
 * con escalas redondas, sin resplandores ni superposición de rótulos.
 */

class PumpChartRenderer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;

    this.padding = { top: 26, right: 64, bottom: 48, left: 64 };
    this.mouseX = -1;
    this.mouseY = -1;
    this.isHovering = false;

    this.pumpDef = null;
    this.systemParams = null;
    this.operatingPoint = null;
    this.currentHz = 50.0;

    this.setupEvents();
    this.resize();
  }

  _t(key, params) {
    return window.PIPING_I18N ? window.PIPING_I18N.t(key, params) : key;
  }

  getPalette() {
    const isDark = document.documentElement.getAttribute('data-resolved-theme') === 'dark';
    if (isDark) {
      return {
        bg: '#000000',
        plotBg: '#080808',
        grid: '#242424',
        frame: '#888888',
        text: '#f2f2f2',
        textMuted: '#b0b0b0',
        pump: '#6ab0f3',
        system: '#f2f2f2',
        eta: '#66cc80',
        npshr: '#f26d6d',
        guide: '#777777',
        tooltipBg: '#0d0d0d',
        tooltipBorder: '#777777',
        opFill: '#000000',
        opStroke: '#6ab0f3'
      };
    }
    return {
      bg: '#ffffff',
      plotBg: '#ffffff',
      grid: '#e2e2e2',
      frame: '#222222',
      text: '#000000',
      textMuted: '#444444',
      pump: '#004488',
      system: '#111111',
      eta: '#146630',
      npshr: '#a31212',
      guide: '#666666',
      tooltipBg: '#ffffff',
      tooltipBorder: '#222222',
      opFill: '#ffffff',
      opStroke: '#004488'
    };
  }

  niceMaxAndStep(rawMax, targetTicks = 5) {
    const safeMax = Math.max(1, rawMax);
    const roughStep = safeMax / targetTicks;
    const pow10 = Math.pow(10, Math.floor(Math.log10(roughStep)));
    const frac = roughStep / pow10;
    let niceFrac = 1;
    if (frac <= 1) niceFrac = 1;
    else if (frac <= 2) niceFrac = 2;
    else if (frac <= 2.5) niceFrac = 2.5;
    else if (frac <= 5) niceFrac = 5;
    else niceFrac = 10;

    const step = niceFrac * pow10;
    const max = Math.ceil(safeMax / step) * step;
    return { max, step };
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = window.devicePixelRatio || 1;
    this.width = rect.width;
    this.height = rect.height;

    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setupEvents() {
    window.addEventListener('resize', () => {
      this.resize();
      this.render();
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = e.clientX - rect.left;
      this.mouseY = e.clientY - rect.top;
      this.isHovering = true;
      this.render();
    });

    this.canvas.addEventListener('mouseleave', () => {
      this.isHovering = false;
      this.render();
    });
  }

  updateData(pumpDef, systemParams, operatingPoint, currentHz = 50.0) {
    this.pumpDef = pumpDef;
    this.systemParams = systemParams;
    this.operatingPoint = operatingPoint;
    this.currentHz = currentHz;
    this.render();
  }

  render() {
    if (!this.width || !this.height) this.resize();
    if (!this.width || !this.height) return;

    const ctx = this.ctx;
    const pal = this.getPalette();

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, this.width, this.height);

    if (!this.pumpDef || !this.systemParams) {
      ctx.fillStyle = pal.textMuted;
      ctx.font = '13px Arial, Helvetica, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(this._t('chart_empty'), this.width / 2, this.height / 2);
      return;
    }

    const plotW = this.width - this.padding.left - this.padding.right;
    const plotH = this.height - this.padding.top - this.padding.bottom;
    if (plotW <= 40 || plotH <= 40) return;

    const runoutQ = this.engine.getPumpRunoutFlow(this.pumpDef, this.currentHz);
    const shutoffH = this.engine.evalPumpCurve(this.pumpDef, 0, this.currentHz).head_m;
    const opQ = this.operatingPoint ? this.operatingPoint.flow_m3h : 0;
    const opH = this.operatingPoint ? this.operatingPoint.head_m : 0;
    const reqStaticH = this.operatingPoint ? this.operatingPoint.required_static_head_m : 0;

    const rawMaxQ = Math.max(runoutQ * 1.05, opQ * 1.45, 25);
    const rawMaxH = Math.max(shutoffH * 1.15, opH * 1.35, reqStaticH * 1.15, 20);

    const qAxis = this.niceMaxAndStep(rawMaxQ, 6);
    const hAxis = this.niceMaxAndStep(rawMaxH, 5);
    const maxQ = qAxis.max;
    const maxH = hAxis.max;

    const mapX = (q) => this.padding.left + (q / maxQ) * plotW;
    const mapY = (h) => this.padding.top + plotH - (h / maxH) * plotH;
    const mapYEta = (eta) => this.padding.top + plotH - eta * plotH;

    this.renderGrid(ctx, pal, plotW, plotH, qAxis, hAxis);

    // Recortar trazos dentro del área de gráfico para evitar desbordes
    ctx.save();
    ctx.beginPath();
    ctx.rect(this.padding.left, this.padding.top, plotW, plotH);
    ctx.clip();

    this.renderSystemCurve(ctx, pal, mapX, mapY, maxQ);
    this.renderPumpCurve(ctx, pal, mapX, mapY, maxQ);
    this.renderEfficiencyCurve(ctx, pal, mapX, mapYEta, maxQ);
    this.renderNPSHRCurve(ctx, pal, mapX, mapY, maxQ);

    ctx.restore();

    if (this.operatingPoint) {
      if (this.operatingPoint.no_operating_point) {
        this.renderNoIntersectionBanner(ctx, pal, plotW);
      } else if (this.operatingPoint.flow_m3h > 0) {
        this.renderOperatingPoint(ctx, pal, mapX, mapY);
      }
    }

    if (
      this.isHovering &&
      this.mouseX >= this.padding.left &&
      this.mouseX <= this.width - this.padding.right &&
      this.mouseY >= this.padding.top &&
      this.mouseY <= this.height - this.padding.bottom
    ) {
      this.renderCrosshair(ctx, pal, mapX, mapY, maxQ, maxH);
    }
  }

  renderGrid(ctx, pal, plotW, plotH, qAxis, hAxis) {
    ctx.save();

    ctx.fillStyle = pal.plotBg;
    ctx.fillRect(this.padding.left, this.padding.top, plotW, plotH);

    ctx.lineWidth = 1;
    ctx.font = '11px Consolas, "DejaVu Sans Mono", "Courier New", monospace';

    // Horizontales (Altura H izquierda, Rendimiento % derecha)
    const hTicks = Math.round(hAxis.max / hAxis.step);
    for (let i = 0; i <= hTicks; i++) {
      const hVal = i * hAxis.step;
      const ratio = hVal / hAxis.max;
      const y = this.padding.top + plotH - ratio * plotH;

      ctx.strokeStyle = pal.grid;
      ctx.beginPath();
      ctx.moveTo(this.padding.left, Math.round(y) + 0.5);
      ctx.lineTo(this.width - this.padding.right, Math.round(y) + 0.5);
      ctx.stroke();

      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(Number.isInteger(hVal) ? `${hVal}` : hVal.toFixed(1), this.padding.left - 8, y);
    }

    // Eje derecho fijo 0, 20, 40, 60, 80, 100 %
    for (let pct = 0; pct <= 100; pct += 20) {
      const y = this.padding.top + plotH - (pct / 100) * plotH;
      ctx.fillStyle = pal.eta;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${pct}%`, this.width - this.padding.right + 8, y);
    }

    // Verticales (Caudal Q)
    const qTicks = Math.round(qAxis.max / qAxis.step);
    for (let i = 0; i <= qTicks; i++) {
      const qVal = i * qAxis.step;
      const ratio = qVal / qAxis.max;
      const x = this.padding.left + ratio * plotW;

      ctx.strokeStyle = pal.grid;
      ctx.beginPath();
      ctx.moveTo(Math.round(x) + 0.5, this.padding.top);
      ctx.lineTo(Math.round(x) + 0.5, this.height - this.padding.bottom);
      ctx.stroke();

      ctx.fillStyle = pal.textMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(Number.isInteger(qVal) ? `${qVal}` : qVal.toFixed(1), x, this.height - this.padding.bottom + 8);
    }

    // Marco del gráfico
    ctx.strokeStyle = pal.frame;
    ctx.lineWidth = 1;
    ctx.strokeRect(
      Math.round(this.padding.left) + 0.5,
      Math.round(this.padding.top) + 0.5,
      Math.round(plotW),
      Math.round(plotH)
    );

    // Títulos de ejes
    ctx.font = 'bold 12px Arial, Helvetica, sans-serif';
    ctx.fillStyle = pal.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(this._t('chart_axis_q'), this.padding.left + plotW / 2, this.height - 8);

    ctx.save();
    ctx.translate(16, this.padding.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top';
    ctx.fillText(this._t('chart_axis_h'), 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(this.width - 14, this.padding.top + plotH / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = pal.eta;
    ctx.textBaseline = 'top';
    ctx.fillText(this._t('chart_axis_eta'), 0, 0);
    ctx.restore();

    ctx.restore();
  }

  renderSystemCurve(ctx, pal, mapX, mapY, maxQ) {
    ctx.save();
    ctx.strokeStyle = pal.system;
    ctx.lineWidth = 2.0;
    ctx.beginPath();

    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const q = (maxQ / steps) * i;
      const res = this.engine.calcSystemCurve({ ...this.systemParams, flow_m3h: q });
      const x = mapX(q);
      const y = mapY(res.h_total_m);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderPumpCurve(ctx, pal, mapX, mapY, maxQ) {
    ctx.save();
    ctx.strokeStyle = pal.pump;
    ctx.lineWidth = 2.4;
    ctx.beginPath();

    const steps = 80;
    let started = false;
    for (let i = 0; i <= steps; i++) {
      const q = (maxQ / steps) * i;
      const res = this.engine.evalPumpCurve(this.pumpDef, q, this.currentHz);
      const x = mapX(q);
      const y = mapY(res.head_m);
      if (!started) {
        ctx.moveTo(x, y);
        started = true;
      } else {
        ctx.lineTo(x, y);
      }
      if (res.head_m <= 0) break;
    }
    ctx.stroke();
    ctx.restore();
  }

  renderEfficiencyCurve(ctx, pal, mapX, mapYEta, maxQ) {
    ctx.save();
    ctx.strokeStyle = pal.eta;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();

    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const q = (maxQ / steps) * i;
      const res = this.engine.evalPumpCurve(this.pumpDef, q, this.currentHz);
      const x = mapX(q);
      const y = mapYEta(res.eta);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      if (res.head_m <= 0) break;
    }
    ctx.stroke();
    ctx.restore();
  }

  renderNPSHRCurve(ctx, pal, mapX, mapY, maxQ) {
    ctx.save();
    ctx.strokeStyle = pal.npshr;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([2, 3]);
    ctx.beginPath();

    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const q = (maxQ / steps) * i;
      const res = this.engine.evalPumpCurve(this.pumpDef, q, this.currentHz);
      const x = mapX(q);
      const y = mapY(res.npshr_m);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      if (res.head_m <= 0) break;
    }
    ctx.stroke();
    ctx.restore();
  }

  renderNoIntersectionBanner(ctx, pal, plotW) {
    ctx.save();
    const msg = this._t('chart_no_inter');
    ctx.font = 'bold 12px Arial, Helvetica, sans-serif';
    const w = ctx.measureText(msg).width + 20;
    const x = this.padding.left + (plotW - w) / 2;
    const y = this.padding.top + 14;
    ctx.fillStyle = pal.tooltipBg;
    ctx.strokeStyle = pal.npshr;
    ctx.lineWidth = 1.2;
    ctx.fillRect(x, y, w, 26);
    ctx.strokeRect(x, y, w, 26);
    ctx.fillStyle = pal.npshr;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(msg, x + w / 2, y + 13);
    ctx.restore();
  }

  renderOperatingPoint(ctx, pal, mapX, mapY) {
    const q_op = this.operatingPoint.flow_m3h;
    const h_op = this.operatingPoint.head_m;
    const opX = mapX(q_op);
    const opY = mapY(h_op);

    ctx.save();

    // Proyecciones a los ejes
    ctx.strokeStyle = pal.guide;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);

    ctx.beginPath();
    ctx.moveTo(opX, opY);
    ctx.lineTo(opX, this.height - this.padding.bottom);
    ctx.moveTo(opX, opY);
    ctx.lineTo(this.padding.left, opY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Marcador de intersección limpio
    ctx.beginPath();
    ctx.arc(opX, opY, 5, 0, Math.PI * 2);
    ctx.fillStyle = pal.opFill;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = pal.opStroke;
    ctx.stroke();

    // Rótulo dimensionado dinámicamente para evitar superposición
    const line1 = this._t('chart_op_title');
    const line2 = `Q = ${q_op.toFixed(2)} m³/h  |  H = ${h_op.toFixed(2)} m`;

    ctx.font = 'bold 11px Arial, Helvetica, sans-serif';
    const w1 = ctx.measureText(line1).width;
    ctx.font = '11px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
    const w2 = ctx.measureText(line2).width;

    const padX = 9;
    const boxW = Math.ceil(Math.max(w1, w2) + padX * 2);
    const boxH = 40;

    let bx = opX + 12;
    let by = opY - boxH - 10;
    if (bx + boxW > this.width - this.padding.right - 4) {
      bx = opX - boxW - 12;
    }
    if (bx < this.padding.left + 4) {
      bx = this.padding.left + 4;
    }
    if (by < this.padding.top + 4) {
      by = opY + 12;
    }

    ctx.fillStyle = pal.tooltipBg;
    ctx.strokeStyle = pal.opStroke;
    ctx.lineWidth = 1.2;
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeRect(bx, by, boxW, boxH);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = pal.text;
    ctx.font = 'bold 11px Arial, Helvetica, sans-serif';
    ctx.fillText(line1, bx + padX, by + 6);

    ctx.font = '11px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillStyle = pal.opStroke;
    ctx.fillText(line2, bx + padX, by + 22);

    ctx.restore();
  }

  renderCrosshair(ctx, pal, mapX, mapY, maxQ, maxH) {
    const plotW = this.width - this.padding.left - this.padding.right;
    const q_cursor = ((this.mouseX - this.padding.left) / plotW) * maxQ;
    if (q_cursor < 0 || q_cursor > maxQ) return;

    ctx.save();
    ctx.strokeStyle = pal.guide;
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(this.mouseX, this.padding.top);
    ctx.lineTo(this.mouseX, this.height - this.padding.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    const pumpVal = this.engine.evalPumpCurve(this.pumpDef, q_cursor, this.currentHz);
    const sysVal = this.engine.calcSystemCurve({ ...this.systemParams, flow_m3h: q_cursor });

    const py = mapY(pumpVal.head_m);
    const sy = mapY(sysVal.h_total_m);

    if (py >= this.padding.top && py <= this.height - this.padding.bottom) {
      ctx.beginPath();
      ctx.arc(this.mouseX, py, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.pump;
      ctx.fill();
    }
    if (sy >= this.padding.top && sy <= this.height - this.padding.bottom) {
      ctx.beginPath();
      ctx.arc(this.mouseX, sy, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.system;
      ctx.fill();
    }

    const lines = [
      { text: `Q = ${q_cursor.toFixed(1)} m³/h`, color: pal.text },
      { text: `${this._t('chart_hpump')} = ${pumpVal.head_m.toFixed(1)} m`, color: pal.pump },
      { text: `${this._t('chart_hsys')} = ${sysVal.h_total_m.toFixed(1)} m`, color: pal.system },
      { text: `η = ${(pumpVal.eta * 100).toFixed(1)} %  |  NPSHr = ${pumpVal.npshr_m.toFixed(1)} m`, color: pal.eta }
    ];

    ctx.font = '11px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
    let maxW = 0;
    for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l.text).width);

    const boxW = Math.ceil(maxW + 18);
    const boxH = lines.length * 16 + 10;
    let rx = this.mouseX + 12;
    let ry = this.mouseY - boxH / 2;
    if (rx + boxW > this.width - this.padding.right - 4) rx = this.mouseX - boxW - 12;
    if (ry < this.padding.top + 4) ry = this.padding.top + 4;
    if (ry + boxH > this.height - this.padding.bottom - 4) ry = this.height - this.padding.bottom - boxH - 4;

    ctx.fillStyle = pal.tooltipBg;
    ctx.strokeStyle = pal.tooltipBorder;
    ctx.lineWidth = 1;
    ctx.fillRect(rx, ry, boxW, boxH);
    ctx.strokeRect(rx, ry, boxW, boxH);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    lines.forEach((l, idx) => {
      ctx.fillStyle = l.color;
      ctx.fillText(l.text, rx + 9, ry + 6 + idx * 16);
    });

    ctx.restore();
  }
}

window.PumpChartRenderer = PumpChartRenderer;
