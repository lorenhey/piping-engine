/**
 * PIPING ENGINE - Renderizador Gráfico de Curvas de Bomba y Sistema (H-Q & NPSH)
 * Canvas HTML5 de alta resolución, ejes cartesianos dobles, punto de trabajo y crosshair interactivo.
 */

class PumpChartRenderer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;

    this.padding = { top: 35, right: 65, bottom: 50, left: 65 };
    this.mouseX = -1;
    this.mouseY = -1;
    this.isHovering = false;

    // Datos del cálculo actual
    this.pumpDef = null;
    this.systemParams = null;
    this.operatingPoint = null;
    this.currentHz = 50.0;

    this.setupEvents();
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.width = rect.width;
    this.height = rect.height;

    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.resetTransform();
    this.ctx.scale(dpr, dpr);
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
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    if (!this.pumpDef || !this.systemParams) {
      this.renderEmptyState(ctx);
      return;
    }

    const plotW = this.width - this.padding.left - this.padding.right;
    const plotH = this.height - this.padding.top - this.padding.bottom;

    // Rangos de escala
    const maxQ = Math.max(50.0, (this.operatingPoint ? this.operatingPoint.flow_m3h * 1.6 : 60.0));
    const maxH = Math.max(40.0, (this.operatingPoint ? this.operatingPoint.head_m * 1.5 : 50.0));

    // Funciones de mapeo de coordenadas
    const mapX = (q) => this.padding.left + (q / maxQ) * plotW;
    const mapY = (h) => this.padding.top + plotH - (h / maxH) * plotH;
    const mapYEta = (eta) => this.padding.top + plotH - (eta / 1.0) * plotH; // 0% a 100%

    // 1. Rejilla y Ejes Cartesianos
    this.renderGrid(ctx, plotW, plotH, maxQ, maxH);

    // 2. Curva del Sistema H_sys(Q)
    this.renderSystemCurve(ctx, mapX, mapY, maxQ);

    // 3. Curva de la Bomba H_bomba(Q)
    this.renderPumpCurve(ctx, mapX, mapY, maxQ);

    // 4. Curva de Rendimiento eta(Q)
    this.renderEfficiencyCurve(ctx, mapX, mapYEta, maxQ);

    // 5. Curva de NPSHr(Q)
    this.renderNPSHRCurve(ctx, mapX, mapY, maxQ);

    // 6. Punto de Operación (Intersección)
    if (this.operatingPoint && this.operatingPoint.flow_m3h > 0) {
      this.renderOperatingPoint(ctx, mapX, mapY);
    }

    // 7. Crosshair y Tooltip interactivo si el mouse está sobre el gráfico
    if (this.isHovering && this.mouseX >= this.padding.left && this.mouseX <= this.width - this.padding.right) {
      this.renderCrosshair(ctx, mapX, mapY, maxQ, maxH, plotH);
    }
  }

  renderEmptyState(ctx) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.font = '14px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Configurá los parámetros para generar las curvas características H-Q', this.width / 2, this.height / 2);
  }

  renderGrid(ctx, plotW, plotH, maxQ, maxH) {
    ctx.save();

    // Fondo del área de trazado
    ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.fillRect(this.padding.left, this.padding.top, plotW, plotH);

    // Líneas de grilla horizontales (Altura H)
    const hSteps = 5;
    ctx.lineWidth = 1;
    ctx.font = '11px "JetBrains Mono", monospace';

    for (let i = 0; i <= hSteps; i++) {
      const hVal = (maxH / hSteps) * i;
      const y = this.padding.top + plotH - (i / hSteps) * plotH;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.moveTo(this.padding.left, y);
      ctx.lineTo(this.width - this.padding.right, y);
      ctx.stroke();

      // Etiqueta Eje Y Izquierdo (H [m])
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${hVal.toFixed(0)} m`, this.padding.left - 10, y);

      // Etiqueta Eje Y Derecho (Rendimiento %)
      const etaVal = (100 / hSteps) * i;
      ctx.fillStyle = '#34d399';
      ctx.textAlign = 'left';
      ctx.fillText(`${etaVal.toFixed(0)}%`, this.width - this.padding.right + 10, y);
    }

    // Líneas de grilla verticales (Caudal Q)
    const qSteps = 6;
    for (let i = 0; i <= qSteps; i++) {
      const qVal = (maxQ / qSteps) * i;
      const x = this.padding.left + (i / qSteps) * plotW;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.moveTo(x, this.padding.top);
      ctx.lineTo(x, this.height - this.padding.bottom);
      ctx.stroke();

      // Etiqueta Eje X (Q [m3/h])
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${qVal.toFixed(0)}`, x, this.height - this.padding.bottom + 10);
    }

    // Marco del gráfico
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.strokeRect(this.padding.left, this.padding.top, plotW, plotH);

    // Títulos de los Ejes
    ctx.font = '600 12px Inter, sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'center';
    ctx.fillText('Caudal Volumétrico Q [m³/h]', this.padding.left + plotW / 2, this.height - 15);

    ctx.save();
    ctx.translate(18, this.padding.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Altura Manométrica H [m.c.l.]', 0, 0);
    ctx.restore();

    ctx.save();
    ctx.translate(this.width - 15, this.padding.top + plotH / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#34d399';
    ctx.fillText('Rendimiento η [%]', 0, 0);
    ctx.restore();

    ctx.restore();
  }

  renderSystemCurve(ctx, mapX, mapY, maxQ) {
    ctx.save();
    ctx.strokeStyle = '#f59e0b'; // Dorado / Ámbar
    ctx.lineWidth = 2.5;
    ctx.beginPath();

    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const q = (maxQ / steps) * i;
      const res = this.engine.calcSystemCurve({ ...this.systemParams, flow_m3h: q });
      const x = mapX(q);
      const y = mapY(res.h_total_m);

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Relleno suave bajo la curva del sistema
    ctx.lineTo(mapX(maxQ), mapY(0));
    ctx.lineTo(mapX(0), mapY(0));
    ctx.closePath();
    ctx.fillStyle = 'rgba(245, 158, 11, 0.05)';
    ctx.fill();
    ctx.restore();
  }

  renderPumpCurve(ctx, mapX, mapY, maxQ) {
    ctx.save();
    ctx.strokeStyle = '#38bdf8'; // Azul Cian Neón
    ctx.lineWidth = 3.0;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 8;
    ctx.beginPath();

    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const q = (maxQ / steps) * i;
      const res = this.engine.evalPumpCurve(this.pumpDef, q, this.currentHz);
      const x = mapX(q);
      const y = mapY(res.head_m);

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderEfficiencyCurve(ctx, mapX, mapYEta, maxQ) {
    ctx.save();
    ctx.strokeStyle = '#34d399'; // Verde Esmeralda
    ctx.lineWidth = 2.0;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();

    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const q = (maxQ / steps) * i;
      const res = this.engine.evalPumpCurve(this.pumpDef, q, this.currentHz);
      const x = mapX(q);
      const y = mapYEta(res.eta);

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderNPSHRCurve(ctx, mapX, mapY, maxQ) {
    ctx.save();
    ctx.strokeStyle = '#ef4444'; // Rojo Carmesí
    ctx.lineWidth = 1.8;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();

    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const q = (maxQ / steps) * i;
      const res = this.engine.evalPumpCurve(this.pumpDef, q, this.currentHz);
      const x = mapX(q);
      const y = mapY(res.npshr_m);

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  renderOperatingPoint(ctx, mapX, mapY) {
    const q_op = this.operatingPoint.flow_m3h;
    const h_op = this.operatingPoint.head_m;

    const opX = mapX(q_op);
    const opY = mapY(h_op);

    ctx.save();

    // Líneas de proyección punteadas
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 4]);

    // Hacia eje X
    ctx.beginPath();
    ctx.moveTo(opX, opY);
    ctx.lineTo(opX, this.height - this.padding.bottom);
    ctx.stroke();

    // Hacia eje Y
    ctx.beginPath();
    ctx.moveTo(opX, opY);
    ctx.lineTo(this.padding.left, opY);
    ctx.stroke();

    // Círculo del Punto de Trabajo con halo pulsante
    ctx.beginPath();
    ctx.arc(opX, opY, 9, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(opX, opY, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 12;
    ctx.fill();

    // Cartel flotante del Punto de Trabajo
    const badgeW = 160;
    const badgeH = 46;
    let bx = opX + 15;
    let by = opY - badgeH - 10;

    if (bx + badgeW > this.width - this.padding.right) bx = opX - badgeW - 15;
    if (by < this.padding.top) by = opY + 15;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, badgeW, badgeH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Punto de Operación (OP)', bx + 8, by + 16);

    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`Q = ${q_op.toFixed(1)} m³/h`, bx + 8, by + 32);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`H = ${h_op.toFixed(1)} m`, bx + 95, by + 32);

    ctx.restore();
  }

  renderCrosshair(ctx, mapX, mapY, maxQ, maxH, plotH) {
    const plotW = this.width - this.padding.left - this.padding.right;
    const q_cursor = ((this.mouseX - this.padding.left) / plotW) * maxQ;

    if (q_cursor < 0 || q_cursor > maxQ) return;

    ctx.save();
    // Línea vertical de mira
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(this.mouseX, this.padding.top);
    ctx.lineTo(this.mouseX, this.height - this.padding.bottom);
    ctx.stroke();

    // Evaluar valores en Q cursor
    const pump_val = this.engine.evalPumpCurve(this.pumpDef, q_cursor, this.currentHz);
    const sys_val = this.engine.calcSystemCurve({ ...this.systemParams, flow_m3h: q_cursor });

    // Puntos sobre las curvas
    const py = mapY(pump_val.head_m);
    const sy = mapY(sys_val.h_total_m);

    ctx.beginPath();
    ctx.arc(this.mouseX, py, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(this.mouseX, sy, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();

    // Caja de lectura
    const boxW = 150;
    const boxH = 70;
    let rx = this.mouseX + 12;
    let ry = this.mouseY - boxH / 2;
    if (rx + boxW > this.width - this.padding.right) rx = this.mouseX - boxW - 12;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(rx, ry, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`Q: ${q_cursor.toFixed(1)} m³/h`, rx + 8, ry + 16);
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(`H_bomba: ${pump_val.head_m.toFixed(1)} m`, rx + 8, ry + 32);
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`H_sistema: ${sys_val.h_total_m.toFixed(1)} m`, rx + 8, ry + 48);
    ctx.fillStyle = '#34d399';
    ctx.fillText(`η: ${(pump_val.eta * 100).toFixed(1)}% | NPSHr: ${pump_val.npshr_m.toFixed(1)}m`, rx + 8, ry + 64);

    ctx.restore();
  }
}

window.PumpChartRenderer = PumpChartRenderer;
