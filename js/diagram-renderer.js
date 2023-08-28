/**
 * piping-engine — Esquema unifilar de elevación y perfil de línea piezométrica (HGL).
 * Dibujo técnico estático actualizado por recálculo (sin partículas animadas ni bucles RAF),
 * adaptado a modo claro (blanco clásico) y modo oscuro (negro clásico).
 */

class PipingDiagramRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.params = null;
    this.results = null;
    this.meta = { nps: '2"', schLabel: 'Sch 40', hz: 50.0 };

    window.addEventListener('resize', () => {
      this.resize();
      this.render();
    });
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
        ink: '#f2f2f2',
        muted: '#aaaaaa',
        pipe: '#e0e0e0',
        liquid: 'rgba(106, 176, 243, 0.22)',
        accent: '#6ab0f3',
        hgl: '#66cc80',
        warn: '#f26d6d',
        datum: '#444444'
      };
    }
    return {
      bg: '#ffffff',
      ink: '#000000',
      muted: '#444444',
      pipe: '#111111',
      liquid: 'rgba(0, 68, 136, 0.14)',
      accent: '#004488',
      hgl: '#146630',
      warn: '#a31212',
      datum: '#bbbbbb'
    };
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

  updateData(systemParams, operatingPoint, meta) {
    this.params = systemParams;
    this.results = operatingPoint;
    if (meta) this.meta = meta;
    this.render();
  }

  render() {
    if (!this.width || !this.height) this.resize();
    if (!this.width || !this.height) return;

    const ctx = this.ctx;
    const pal = this.getPalette();
    const w = this.width;
    const h = this.height;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, w, h);

    // Coordenadas con márgenes amplios para evitar cualquier recorte de texto
    const pumpY = Math.round(h * 0.72);
    const pumpX = Math.round(w * 0.34);
    const pumpR = 18;

    const t1W = 74;
    const t1H = 72;
    const t1X = 32;
    const t1TopY = pumpY - t1H + 14;
    const t1RightX = t1X + t1W;
    const suctPipeY = pumpY;

    const t2W = 74;
    const t2H = 72;
    const t2X = w - t2W - 32;
    const t2TopY = 34;
    const discLineY = t2TopY + 26;
    const riserX = Math.round(w * 0.68);
    const headerY = pumpY - 46;

    // 1. Línea de referencia de cota del eje de bomba (z = 0)
    ctx.save();
    ctx.strokeStyle = pal.datum;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(18, pumpY);
    ctx.lineTo(w - 18, pumpY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = pal.muted;
    ctx.font = '10px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(this._t('diag_datum'), w - 22, pumpY - 3);
    ctx.restore();

    // 2. Tanques T-1 y T-2
    const zSuct = this.params ? this.params.suction_level_m : 1.5;
    const pSuct = this.params ? this.params.pressure_suct_bar : 1.013;
    const dz = this.params ? this.params.static_head_m : 15.0;
    const pDisc = this.params ? this.params.pressure_disc_bar : 1.013;

    this.drawTank(ctx, pal, t1X, t1TopY, t1W, t1H, this._t('diag_tank1'), `z = ${zSuct >= 0 ? '+' : ''}${zSuct.toFixed(1)} m`, `${pSuct.toFixed(2)} bar abs`);
    this.drawTank(ctx, pal, t2X, t2TopY, t2W, t2H, this._t('diag_tank2'), `Δz = ${dz >= 0 ? '+' : ''}${dz.toFixed(1)} m`, `${pDisc.toFixed(2)} bar abs`);

    // 3. Trazado de cañerías (trazo técnico unifilar limpio)
    ctx.save();
    ctx.strokeStyle = pal.pipe;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'miter';
    ctx.lineCap = 'butt';

    // Succión: T-1 -> entrada bomba
    ctx.beginPath();
    ctx.moveTo(t1RightX, suctPipeY);
    ctx.lineTo(pumpX - pumpR, suctPipeY);
    ctx.stroke();

    // Impulsión: salida superior bomba -> horizontal -> montante -> T-2
    ctx.beginPath();
    ctx.moveTo(pumpX, pumpY - pumpR);
    ctx.lineTo(pumpX, headerY);
    ctx.lineTo(riserX, headerY);
    ctx.lineTo(riserX, discLineY);
    ctx.lineTo(t2X, discLineY);
    ctx.stroke();

    // Flecha de sentido de flujo en impulsión (si hay caudal)
    if (!this.results || !this.results.no_operating_point) {
      const arrowX = Math.round((pumpX + riserX) * 0.56);
      this.drawFlowArrow(ctx, pal.accent, arrowX, headerY);
    }
    ctx.restore();

    // 4. Línea piezométrica esquemática (HGL) si hay punto de operación
    if (this.results && !this.results.no_operating_point) {
      const t1SurfY = t1TopY + t1H * 0.35;
      const t2SurfY = t2TopY + t2H * 0.35;
      const suctDropPx = 10;
      const pumpJumpY = Math.max(14, t2SurfY - 24);

      ctx.save();
      ctx.strokeStyle = pal.hgl;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(t1RightX, t1SurfY);
      ctx.lineTo(pumpX - pumpR, t1SurfY + suctDropPx);
      ctx.lineTo(pumpX + 4, pumpJumpY);
      ctx.lineTo(t2X, t2SurfY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = pal.hgl;
      ctx.font = '10px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(this._t('diag_hgl'), pumpX + 12, pumpJumpY - 3);
      ctx.restore();
    }

    // 5. Válvulas simbólicas (esclusa en succión, retención y corte en descarga)
    const vSuctX = Math.round((t1RightX + pumpX - pumpR) * 0.5);
    this.drawGateValve(ctx, pal, vSuctX, suctPipeY, 'V-101');

    const nrvX = Math.round(pumpX + (riserX - pumpX) * 0.25);
    this.drawCheckValve(ctx, pal, nrvX, headerY, 'NRV');

    const vDiscX = Math.round((riserX + t2X) * 0.5);
    this.drawGateValve(ctx, pal, vDiscX, discLineY, 'V-102');

    // 6. Bomba centrífuga P-101 (símbolo técnico estándar)
    this.drawPump(ctx, pal, pumpX, pumpY, pumpR);

    // 7. Anotaciones de tramos (L, NPS, ΣK) y datos operativos
    const lSuct = this.params ? this.params.length_suct_m : 4.0;
    const kSuct = this.params ? this.params.k_suct : 3.25;
    const lDisc = this.params ? this.params.length_disc_m : 80.0;
    const kDisc = this.params ? this.params.k_disc : 5.85;

    ctx.save();
    ctx.font = '11px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillStyle = pal.muted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${this._t('diag_suct')}: L=${lSuct.toFixed(1)} m, ΣK=${kSuct.toFixed(2)}`, vSuctX, suctPipeY + 14);

    ctx.textBaseline = 'top';
    ctx.fillText(
      `${this._t('diag_disc')} (${this.meta.nps} ${this.meta.schLabel}): L=${lDisc.toFixed(1)} m, ΣK=${kDisc.toFixed(2)}`,
      Math.round((pumpX + riserX) * 0.52),
      headerY + 12
    );

    if (this.results) {
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.accent;
      ctx.font = 'bold 11px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
      const opLabel = this.results.no_operating_point
        ? `P-101 (${this.meta.hz.toFixed(1)} Hz) — ${this._t('diag_no_flow')}`
        : `P-101 (${this.meta.hz.toFixed(1)} Hz) · Q=${this.results.flow_m3h.toFixed(1)} m³/h · H=${this.results.head_m.toFixed(1)} m`;
      ctx.fillText(opLabel, pumpX + 20, pumpY + pumpR + 10);

      if (this.results.cavitation_status && this.results.cavitation_status.level === 'danger' && !this.results.no_operating_point) {
        ctx.fillStyle = pal.warn;
        ctx.font = 'bold 11px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          this._t('diag_warn', { npsha: this.results.npsh_available_m.toFixed(2), npshr: this.results.npsh_required_m.toFixed(2) }),
          t1X,
          h - 16
        );
      }
    }
    ctx.restore();
  }

  drawTank(ctx, pal, x, y, w, h, title, cotaLine, pressLine) {
    ctx.save();

    // Nivel de líquido (65 %)
    const liqH = Math.round(h * 0.65);
    ctx.fillStyle = pal.liquid;
    ctx.fillRect(x + 1, y + h - liqH, w - 2, liqH - 1);

    // Superficie libre
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 1, y + h - liqH);
    ctx.lineTo(x + w - 1, y + h - liqH);
    ctx.stroke();

    // Contorno del recipiente
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(x, y, w, h);

    // Etiqueta superior (dentro del margen superior)
    ctx.fillStyle = pal.ink;
    ctx.font = 'bold 11px Arial, Helvetica, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(title, x + w / 2, y - 5);

    // Cotas y presión debajo o dentro sin desbordar
    ctx.font = '10px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
    ctx.fillStyle = pal.ink;
    ctx.textBaseline = 'middle';
    ctx.fillText(cotaLine, x + w / 2, y + h * 0.56);
    ctx.fillStyle = pal.muted;
    ctx.fillText(pressLine, x + w / 2, y + h * 0.78);

    ctx.restore();
  }

  drawPump(ctx, pal, cx, cy, r) {
    ctx.save();

    // Voluta
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = pal.bg;
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Triángulo direccional hacia arriba
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.62, cy + r * 0.55);
    ctx.lineTo(cx, cy - r * 0.92);
    ctx.lineTo(cx + r * 0.62, cy + r * 0.55);
    ctx.closePath();
    ctx.fillStyle = pal.accent;
    ctx.fill();

    // Motor acoplado
    const mW = 26;
    const mH = 22;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.3;
    ctx.fillStyle = pal.bg;
    ctx.fillRect(cx + r + 5, cy - mH / 2, mW, mH);
    ctx.strokeRect(cx + r + 5, cy - mH / 2, mW, mH);

    // Eje
    ctx.beginPath();
    ctx.moveTo(cx + r, cy);
    ctx.lineTo(cx + r + 5, cy);
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = 'bold 10px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('M', cx + r + 5 + mW / 2, cy + 0.5);

    ctx.restore();
  }

  drawGateValve(ctx, pal, x, y, label) {
    ctx.save();
    const s = 6;
    ctx.fillStyle = pal.bg;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - s, y - s);
    ctx.lineTo(x + s, y + s);
    ctx.lineTo(x + s, y - s);
    ctx.lineTo(x - s, y + s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.font = '10px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, x, y - 9);
    ctx.restore();
  }

  drawCheckValve(ctx, pal, x, y, label) {
    ctx.save();
    const s = 6;
    ctx.fillStyle = pal.bg;
    ctx.strokeStyle = pal.ink;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - s, y - s);
    ctx.lineTo(x + s, y);
    ctx.lineTo(x - s, y + s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Barra vertical de cierre en la punta derecha
    ctx.beginPath();
    ctx.moveTo(x + s, y - s);
    ctx.lineTo(x + s, y + s);
    ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.font = '10px Consolas, "DejaVu Sans Mono", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, x, y - 9);
    ctx.restore();
  }

  drawFlowArrow(ctx, color, x, y) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x - 4, y - 4.5);
    ctx.lineTo(x - 4, y + 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

window.PipingDiagramRenderer = PipingDiagramRenderer;
