/**
 * PIPING ENGINE - Renderizador del Esquema P&ID y Diagrama de Cañería de Planta
 * Animación continua de partículas de flujo proporcionales a la velocidad v [m/s],
 * tanques con niveles hidrostáticos y diagnóstico visual de cavitación en la succión.
 */

class PipingDiagramRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.particles = [];
    this.numParticles = 24;
    this.particleOffset = 0;
    this.flowVelocity = 1.8; // m/s por defecto
    this.cavitationAlert = false;

    this.params = null;
    this.results = null;

    this.initParticles();
    this.resize();
    this.animate();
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

  initParticles() {
    this.particles = [];
    for (let i = 0; i < this.numParticles; i++) {
      this.particles.push({
        progress: (i / this.numParticles),
        offsetY: (Math.random() - 0.5) * 6
      });
    }
  }

  updateData(systemParams, operatingPoint) {
    this.params = systemParams;
    this.results = operatingPoint;
    if (operatingPoint) {
      this.flowVelocity = Math.max(0.1, operatingPoint.velocity_ms);
      this.cavitationAlert = operatingPoint.cavitation_status.level === 'danger';
    }
  }

  animate() {
    // La velocidad de avance de las partículas se ajusta a la velocidad calculada
    const speed = 0.002 * Math.min(5.0, this.flowVelocity);
    this.particleOffset = (this.particleOffset + speed) % 1.0;

    this.render();
    requestAnimationFrame(() => this.animate());
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const w = this.width;
    const h = this.height;

    // Puntos geométricos clave del recorrido P&ID
    // Tanque 1 -> Cañería Succión -> Bomba -> Cañería Descarga Ascendente -> Tanque 2
    const t1_x = 90;
    const t1_y = h - 130;
    const t1_w = 70;
    const t1_h = 95;

    const pump_x = w * 0.36;
    const pump_y = h - 110;
    const pump_r = 22;

    const riser_x = w * 0.68;
    const t2_x = w - 100;
    const t2_y = 70;
    const t2_w = 70;
    const t2_h = 95;

    // 1. Trazado de Cañerías (Líneas principales)
    this.renderPipes(ctx, t1_x, t1_y, pump_x, pump_y, riser_x, t2_x, t2_y);

    // 2. Partículas animadas de flujo
    this.renderFlowParticles(ctx, t1_x, t1_y, pump_x, pump_y, riser_x, t2_x, t2_y);

    // 3. Tanques de Almacenamiento (Succión y Destino)
    this.renderTank(ctx, t1_x - t1_w / 2, t1_y - t1_h, t1_w, t1_h, "Tanque Cisterna T-1", "0.0 m", true);
    this.renderTank(ctx, t2_x - t2_w / 2, t2_y - t2_h / 2, t2_w, t2_h, "Tanque Elevado T-2", `+${(this.params ? this.params.static_head_m : 15).toFixed(1)} m`, false);

    // 4. Bomba Centrífuga P&ID
    this.renderCentrifugalPump(ctx, pump_x, pump_y, pump_r);

    // 5. Válvulas y Accesorios en línea
    this.renderFittings(ctx, t1_x, pump_x, pump_y, riser_x, t2_x, t2_y);

    // 6. Alerta Visual de Cavitación si corresponde
    if (this.cavitationAlert) {
      this.renderCavitationAura(ctx, pump_x - pump_r - 15, pump_y);
    }
  }

  renderPipes(ctx, t1_x, t1_y, pump_x, pump_y, riser_x, t2_x, t2_y) {
    ctx.save();

    // Tubo exterior (Carcasa metálica)
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    // Línea de Succión: Tanque 1 -> Eje de bomba
    ctx.moveTo(t1_x, t1_y);
    ctx.lineTo(pump_x - 22, pump_y);
    // Línea de Descarga: Salida vertical bomba -> Codo -> Tramo horizontal -> Riser ascendente -> Entrada Tanque 2
    ctx.moveTo(pump_x, pump_y - 22);
    ctx.lineTo(pump_x, pump_y - 50);
    ctx.lineTo(riser_x, pump_y - 50);
    ctx.lineTo(riser_x, t2_y);
    ctx.lineTo(t2_x - 35, t2_y);
    ctx.stroke();

    // Fluido interior (Lumen líquido)
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.restore();
  }

  renderFlowParticles(ctx, t1_x, t1_y, pump_x, pump_y, riser_x, t2_x, t2_y) {
    // Puntos de inflexión de la trayectoria completa
    const path = [
      { x: t1_x, y: t1_y },
      { x: pump_x - 22, y: pump_y },
      { x: pump_x, y: pump_y - 50 },
      { x: riser_x, y: pump_y - 50 },
      { x: riser_x, y: t2_y },
      { x: t2_x - 35, y: t2_y }
    ];

    ctx.save();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const prog = (p.progress + this.particleOffset) % 1.0;
      const pt = this.getPointOnPolyline(path, prog);

      if (pt) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#bae6fd';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 6;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  getPointOnPolyline(points, t) {
    let totalLen = 0;
    const segLens = [];

    for (let i = 0; i < points.length - 1; i++) {
      const d = Math.hypot(points[i+1].x - points[i].x, points[i+1].y - points[i].y);
      segLens.push(d);
      totalLen += d;
    }

    let targetDist = t * totalLen;
    for (let i = 0; i < segLens.length; i++) {
      if (targetDist <= segLens[i]) {
        const segRatio = targetDist / segLens[i];
        return {
          x: points[i].x + (points[i+1].x - points[i].x) * segRatio,
          y: points[i].y + (points[i+1].y - points[i].y) * segRatio
        };
      }
      targetDist -= segLens[i];
    }
    return points[points.length - 1];
  }

  renderTank(ctx, x, y, w, h, label, levelText, isSuction) {
    ctx.save();

    // Carcasa cilíndrica del tanque
    ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.fill();
    ctx.stroke();

    // Nivel de líquido dentro del tanque
    const liquidH = h * 0.65;
    ctx.fillStyle = 'rgba(14, 165, 233, 0.35)';
    ctx.fillRect(x + 2, y + h - liquidH, w - 4, liquidH - 2);

    // Superficie libre de líquido
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 2, y + h - liquidH);
    ctx.lineTo(x + w - 2, y + h - liquidH);
    ctx.stroke();

    // Etiquetas del tanque
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 10px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y - 10);

    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`Cota: ${levelText}`, x + w / 2, y + 20);

    ctx.restore();
  }

  renderCentrifugalPump(ctx, cx, cy, r) {
    ctx.save();

    // Base de fijación / bancada
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - r - 6, cy + r - 2, (r + 6) * 2, 8);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - r - 6, cy + r - 2, (r + 6) * 2, 8);

    // Carcasa de voluta (Círculo P&ID)
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Triángulo interno de impulsión P&ID
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.7, cy + r * 0.7);
    ctx.lineTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.7, cy + r * 0.7);
    ctx.closePath();
    ctx.fillStyle = '#0284c7';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Motor eléctrico adyacente (rectángulo con eje)
    const motorW = 32;
    const motorH = 28;
    ctx.fillStyle = '#334155';
    ctx.fillRect(cx + r + 4, cy - motorH / 2, motorW, motorH);
    ctx.strokeStyle = '#94a3b8';
    ctx.strokeRect(cx + r + 4, cy - motorH / 2, motorW, motorH);

    ctx.fillStyle = '#fff';
    ctx.font = '9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText("M", cx + r + 4 + motorW / 2, cy + 3);

    // Etiqueta de la bomba
    ctx.fillStyle = '#38bdf8';
    ctx.font = '600 11px Inter, sans-serif';
    ctx.fillText("BOMBA P-101", cx, cy + r + 24);

    ctx.restore();
  }

  renderFittings(ctx, t1_x, pump_x, pump_y, riser_x, t2_x, t2_y) {
    ctx.save();

    // 1. Válvula de bloqueo en succión
    const v_suct_x = (t1_x + pump_x - 22) / 2;
    this.drawValveSymbol(ctx, v_suct_x, pump_y, "V-101 (Suct)");

    // 2. Válvula de retención (check) en descarga vertical
    const check_y = pump_y - 36;
    this.drawCheckValve(ctx, pump_x, check_y);

    // 3. Válvula de control modulante en tramo horizontal
    const v_ctrl_x = (pump_x + riser_x) / 2;
    this.drawControlValveSymbol(ctx, v_ctrl_x, pump_y - 50, "FCV-102");

    // 4. Válvula de corte en llegada a tanque destino
    const v_disc_x = t2_x - 65;
    this.drawValveSymbol(ctx, v_disc_x, t2_y, "V-102");

    ctx.restore();
  }

  drawValveSymbol(ctx, x, y, label) {
    ctx.save();
    const size = 7;
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(x - size, y - size);
    ctx.lineTo(x + size, y + size);
    ctx.lineTo(x + size, y - size);
    ctx.lineTo(x - size, y + size);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#64748b';
    ctx.font = '8px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x, y - 12);
    ctx.restore();
  }

  drawCheckValve(ctx, x, y) {
    ctx.save();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '7px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText("NRV", x, y);
    ctx.restore();
  }

  drawControlValveSymbol(ctx, x, y, label) {
    ctx.save();
    this.drawValveSymbol(ctx, x, y, label);
    // Actuador de diafragma superior
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x, y - 18);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(x, y - 22, 6, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  renderCavitationAura(ctx, x, y) {
    ctx.save();
    const pulse = 10 + Math.sin(Date.now() * 0.01) * 4;

    ctx.beginPath();
    ctx.arc(x, y, pulse, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 15;
    ctx.fill();

    // Burbujas de vapor microscópicas
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      const bx = x + (Math.random() - 0.5) * 16;
      const by = y + (Math.random() - 0.5) * 16;
      ctx.beginPath();
      ctx.arc(bx, by, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#ef4444';
    ctx.font = '700 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('¡CAVITACIÓN!', x, y - 18);

    ctx.restore();
  }
}

window.PipingDiagramRenderer = PipingDiagramRenderer;
