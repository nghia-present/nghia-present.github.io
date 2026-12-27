/* Figures for Chapters 3 and 4: Slides 8, 9, 10, 11, and 12.
 * Attaches builders to window.Deck.ch34.
 */
(function (root) {
  'use strict';

  const Deck = (root.Deck = root.Deck || {});

  /* Deterministic PRNG (Mulberry32) so all 20,000 dots share identical
   * jitter and shuffled draw order across Slide 8 and Slide 10.
   */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let cachedCloud = null;
  function getInstanceCloud() {
    if (cachedCloud) return cachedCloud;
    const dec = Deck.model.decodeInstances();
    const n = dec.n;
    const rng = mulberry32(20261226);

    // Normalized x in [0, 1] across the 20 columns (N = 5..100) + jitter inside each column
    const nx = new Float32Array(n);
    const ny = new Float32Array(n); // saving / 36 in [0, 1]
    for (let i = 0; i < n; i++) {
      const col = Math.floor(i / 1000); // 0..19
      const jitter = (rng() - 0.5) * 0.72;
      nx[i] = (col + 0.5 + jitter) / 20;
      ny[i] = Math.min(1, dec.saving100[i] / 3600);
    }

    // Fixed-seed Fisher-Yates shuffle order so no colour hides another
    const order = new Uint32Array(n);
    for (let i = 0; i < n; i++) order[i] = i;
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }

    cachedCloud = { n, nx, ny, versus: dec.versus, order, gap1000: dec.gap1000, N: dec.N };
    return cachedCloud;
  }

  // Indexed by cloud.versus: heuristic cheaper, same cost, heuristic dearer
  const { accent, mark, ink } = Deck.svg.COLORS;
  const CLOUD_COLORS = [accent, mark, ink];

  /* ==========================================================================
   * SLIDE 8: Opener — 20,000 instances in exact Slide 10 coordinates
   * ========================================================================== */
  function buildSlide8() {
    const canvas = document.getElementById('s8-canvas');
    if (!canvas) return null;

    const cloud = getInstanceCloud();

    // Stage coordinates matching Slide 10's scatter box on 1920x1080
    const BOX = { x0: 225, x1: 1765, y0: 325, y1: 795 };

    let rafId = null;
    let active = false;
    let drawnCount = 0;

    function setupCanvas() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(300, Math.round(rect.width * dpr));
      const ch = Math.max(200, Math.round(rect.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      return { ctx: canvas.getContext('2d'), cw, ch, dpr };
    }

    function mapCoords(cw, ch) {
      // On desktop 16:9 stage, map exact 1920x1080 proportions; on portrait phone, fill canvas comfortably
      const portrait = ch > cw * 0.72;
      if (portrait) {
        return {
          x0: cw * 0.05,
          x1: cw * 0.95,
          y0: ch * 0.08,
          y1: ch * 0.92,
          r: Math.max(1.2, cw * 0.0014),
        };
      }
      return {
        x0: (BOX.x0 / 1920) * cw,
        x1: (BOX.x1 / 1920) * cw,
        y0: (BOX.y0 / 1080) * ch,
        y1: (BOX.y1 / 1080) * ch,
        r: Math.max(1.25, (1.6 / 1920) * cw),
      };
    }

    function drawBatch(ctx, m, fromIdx, toIdx) {
      const spanX = m.x1 - m.x0;
      const spanY = m.y1 - m.y0;
      const d = m.r * 2;
      for (let k = fromIdx; k < toIdx; k++) {
        const idx = cloud.order[k];
        const x = m.x0 + cloud.nx[idx] * spanX;
        const y = m.y1 - cloud.ny[idx] * spanY;
        ctx.fillStyle = CLOUD_COLORS[cloud.versus[idx]];
        ctx.fillRect(x - m.r, y - m.r, d, d);
      }
    }

    function renderFull() {
      const { ctx, cw, ch } = setupCanvas();
      ctx.clearRect(0, 0, cw, ch);
      const m = mapCoords(cw, ch);
      ctx.globalAlpha = 0.62;
      drawBatch(ctx, m, 0, cloud.n);
      ctx.globalAlpha = 1;
      drawnCount = cloud.n;
    }

    function enter(reducedMotion) {
      leave();
      active = true;
      const { ctx, cw, ch } = setupCanvas();
      ctx.clearRect(0, 0, cw, ch);
      const m = mapCoords(cw, ch);

      if (reducedMotion) {
        ctx.globalAlpha = 0.62;
        drawBatch(ctx, m, 0, cloud.n);
        ctx.globalAlpha = 1;
        drawnCount = cloud.n;
        return;
      }

      drawnCount = 0;
      const duration = 2000;
      const t0 = performance.now();

      function tick(now) {
        if (!active) return;
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 2.2);
        const target = Math.floor(cloud.n * eased);
        if (target > drawnCount) {
          ctx.globalAlpha = 0.62;
          drawBatch(ctx, m, drawnCount, target);
          ctx.globalAlpha = 1;
          drawnCount = target;
        }
        if (p < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = null;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    function leave() {
      active = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function resize() {
      if (active) renderFull();
    }

    return { enter, leave, resize };
  }

  /* ==========================================================================
   * SLIDE 9: Benchmark and Lower Bound on one horizontal cost line
   * ========================================================================== */
  function buildSlide9() {
    const host = document.getElementById('fig-s9');
    if (!host) return null;

    const { el, textEl, COLORS, ensureHatchPattern, easeOutCubic } = Deck.svg;
    const ex = root.DECK_DATA.example;
    const lb = ex.lowerBound; // 1506.68
    const heur = ex.best.cost; // 1510.99
    const p2 = ex.powerOfTwo.cost; // 1524.47
    const startCost = ex.start.cost; // 1732.95

    const W = 1680;
    const H = 600;
    const lineY = 320;
    const mainX0 = 110;
    const mainX1 = 1220; // 1500 .. 1530
    const breakL = 1255;
    const breakR = 1315;
    const rightX0 = 1350;
    const rightX1 = 1600;
    const startX = 1515;

    const mapMainX = (v) => mainX0 + ((v - 1500) / 30) * (mainX1 - mainX0);

    const xLB = mapMainX(lb); // ~357
    const xHeur = mapMainX(heur); // ~516.6
    const xP2 = mapMainX(p2); // ~1015.4

    const svg = el('svg', {
      viewBox: `0 0 ${W} ${H}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Cost per day comparison from lower bound 1506.68 to ordering together 1732.95',
    });

    const defs = el('defs', {}, svg);
    ensureHatchPattern(defs, 's9-wall-hatch', COLORS.soft, COLORS.paper);

    // Group 1: Axis line + ticks + break
    const gAxis = el('g', {}, svg);
    el('line', { x1: mainX0, y1: lineY, x2: breakL, y2: lineY, stroke: COLORS.ink, 'stroke-width': 2.6 }, gAxis);
    el('line', { x1: breakR, y1: lineY, x2: rightX1, y2: lineY, stroke: COLORS.ink, 'stroke-width': 2.6 }, gAxis);

    // Axis break slash marks
    el('line', { x1: breakL - 6, y1: lineY + 18, x2: breakL + 14, y2: lineY - 18, stroke: COLORS.soft, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, gAxis);
    el('line', { x1: breakR - 14, y1: lineY + 18, x2: breakR + 6, y2: lineY - 18, stroke: COLORS.soft, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, gAxis);

    for (const tk of [1500, 1510, 1520, 1530]) {
      const tx = mapMainX(tk);
      el('line', { x1: tx.toFixed(1), y1: lineY, x2: tx.toFixed(1), y2: lineY + 11, stroke: COLORS.ink, 'stroke-width': 2 }, gAxis);
      textEl(tk.toLocaleString('en-US'), { x: tx.toFixed(1), y: lineY + 42, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26, 'font-variant-numeric': 'tabular-nums' }, gAxis);
    }
    textEl('Cost per day, five-retailer example', { x: W / 2, y: H - 22, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 28 }, gAxis);

    // Group 2: All order together (1732.95)
    const gStart = el('g', {}, svg);
    el('circle', { cx: startX, cy: lineY, r: 10.5, fill: COLORS.paper, stroke: COLORS.mark, 'stroke-width': 3.4 }, gStart);
    textEl('All order together', { x: startX, y: lineY + 52, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26 }, gStart);
    textEl(startCost.toLocaleString('en-US', { minimumFractionDigits: 2 }), { x: startX, y: lineY + 86, 'text-anchor': 'middle', fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, gStart);

    // Group 3: Power-of-two (1524.47)
    const gP2 = el('g', {}, svg);
    el('rect', { x: (xP2 - 9.5).toFixed(1), y: (lineY - 9.5).toFixed(1), width: 19, height: 19, fill: COLORS.ink }, gP2);
    el('line', { x1: xP2.toFixed(1), y1: lineY + 14, x2: xP2.toFixed(1), y2: lineY + 92, stroke: COLORS.line, 'stroke-width': 1.8 }, gP2);
    textEl('Power-of-two 1,524.47', { x: xP2.toFixed(1), y: lineY + 122, 'text-anchor': 'middle', fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, gP2);
    textEl('+0.89%', { x: xP2.toFixed(1), y: lineY + 156, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26, 'font-variant-numeric': 'tabular-nums' }, gP2);

    // Group 4: Published paper hollow ring (1510.99)
    const gPub = el('g', {}, svg);
    el('circle', { cx: xHeur.toFixed(1), cy: lineY, r: 17, fill: COLORS.paper, stroke: COLORS.ink, 'stroke-width': 3.4 }, gPub);
    el('line', { x1: xHeur.toFixed(1), y1: lineY - 22, x2: xHeur.toFixed(1), y2: lineY - 96, stroke: COLORS.line, 'stroke-width': 1.8 }, gPub);
    textEl('Published paper 1,510.99', { x: (xHeur + 14).toFixed(1), y: lineY - 104, 'text-anchor': 'start', fill: COLORS.ink, 'font-size': 28, 'font-weight': 500, 'font-variant-numeric': 'tabular-nums' }, gPub);

    // Group 5: Our program solid cobalt dot dropping into ring + 12.8% span
    const gOur = el('g', {}, svg);
    const ourDot = el('circle', { cx: xHeur.toFixed(1), cy: lineY, r: 9.2, fill: COLORS.accent }, gOur);
    el('line', { x1: xHeur.toFixed(1), y1: lineY + 22, x2: xHeur.toFixed(1), y2: lineY + 92, stroke: COLORS.accent, 'stroke-width': 2 }, gOur);
    textEl('Our program 1,510.99', { x: (xHeur + 14).toFixed(1), y: lineY + 122, 'text-anchor': 'start', fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, gOur);

    // Measured span "12.8% less" from xHeur to startX
    const gSpan = el('g', {}, svg);
    const spanY = lineY - 178;
    el('path', {
      d: `M ${xHeur.toFixed(1)} ${spanY + 16} V ${spanY} H ${startX} V ${spanY + 16}`,
      fill: 'none',
      stroke: COLORS.soft,
      'stroke-width': 2,
    }, gSpan);
    textEl('12.8% less', { x: ((xHeur + startX) / 2).toFixed(1), y: spanY - 14, 'text-anchor': 'middle', fill: COLORS.ink, 'font-size': 30, 'font-weight': 600 }, gSpan);

    // Group 6: Lower bound hatched wall (1506.68)
    const gWall = el('g', {}, svg);
    const wallTop = lineY - 122;
    const wallBot = lineY + 96;
    const wallW = 28;
    el('rect', { x: (xLB - wallW).toFixed(1), y: wallTop, width: wallW, height: wallBot - wallTop, fill: 'url(#s9-wall-hatch)' }, gWall);
    el('line', { x1: xLB.toFixed(1), y1: wallTop - 6, x2: xLB.toFixed(1), y2: wallBot + 6, stroke: COLORS.ink, 'stroke-width': 3.4, 'stroke-linecap': 'round' }, gWall);
    textEl('Lower bound 1,506.68', { x: (xLB - wallW - 14).toFixed(1), y: lineY - 96, 'text-anchor': 'end', fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, gWall);
    textEl('No integer-ratio policy', { x: (xLB - wallW - 14).toFixed(1), y: lineY - 60, 'text-anchor': 'end', fill: COLORS.soft, 'font-size': 26 }, gWall);
    textEl('can cost less.', { x: (xLB - wallW - 14).toFixed(1), y: lineY - 26, 'text-anchor': 'end', fill: COLORS.soft, 'font-size': 26 }, gWall);

    host.innerHTML = '';
    host.appendChild(svg);

    let rafId = null;
    let active = false;

    function setRest() {
      [gAxis, gStart, gP2, gPub, gOur, gSpan, gWall].forEach((g) => g.setAttribute('opacity', '1'));
      ourDot.setAttribute('cy', String(lineY));
    }

    function enter(reducedMotion) {
      leave();
      active = true;
      if (reducedMotion) {
        setRest();
        return;
      }
      const t0 = performance.now();
      function tick(now) {
        if (!active) return;
        const elap = now - t0;
        gAxis.setAttribute('opacity', easeOutCubic(elap / 420).toFixed(3));
        gStart.setAttribute('opacity', easeOutCubic((elap - 400) / 380).toFixed(3));
        gP2.setAttribute('opacity', easeOutCubic((elap - 760) / 380).toFixed(3));
        gPub.setAttribute('opacity', easeOutCubic((elap - 1120) / 360).toFixed(3));

        const pDot = easeOutCubic((elap - 1420) / 420);
        gOur.setAttribute('opacity', Math.min(1, pDot * 1.6).toFixed(3));
        ourDot.setAttribute('cy', (lineY - 58 * (1 - pDot)).toFixed(1));

        gSpan.setAttribute('opacity', easeOutCubic((elap - 1650) / 420).toFixed(3));
        gWall.setAttribute('opacity', easeOutCubic((elap - 1900) / 450).toFixed(3));

        if (elap < 2400) rafId = requestAnimationFrame(tick);
        else {
          setRest();
          rafId = null;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    function leave() {
      active = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    setRest();
    return { enter, leave };
  }

  /* ==========================================================================
   * SLIDE 10: 20,000 random systems scatter + mean line + bottom bar row
   * ========================================================================== */
  function buildSlide10() {
    const canvas = document.getElementById('s10-canvas');
    const overlay = document.getElementById('s10-overlay');
    const readout = document.getElementById('s10-readout');
    if (!canvas || !overlay) return null;

    const { el, textEl, COLORS, easeOutCubic } = Deck.svg;
    const cloud = getInstanceCloud();
    const byN = root.DECK_DATA.byN; // 20 entries: N = 5..100
    const overallMean = root.DECK_DATA.all.saving.mean; // 9.14

    // SVG overlay coordinates (matches s10-plot-area)
    const W = 1680;
    const H = 665;
    const xL = 105;
    const xR = 1645;
    const scT = 46;
    const scB = 450;
    const barT = 500;
    const barB = 584;

    const colX = (idx) => xL + ((idx + 0.5) / 20) * (xR - xL);
    const mapYSc = (pct) => scB - (pct / 36) * (scB - scT);
    const mapYBar = (pct) => barB - (pct / 100) * (barB - barT);

    const svg = el('svg', {
      viewBox: `0 0 ${W} ${H}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'none',
      role: 'img',
      'aria-label': 'Scatter of 20,000 random instances by N, mean saving line, and percentage cheaper than power-of-two',
    });

    // Scatter axes + hairline grid
    const gAxes = el('g', {}, svg);
    for (const yv of [0, 10, 20, 30, 36]) {
      const y = mapYSc(yv);
      el('line', { x1: xL, y1: y.toFixed(1), x2: xR, y2: y.toFixed(1), stroke: yv === 0 ? COLORS.ink : COLORS.line, 'stroke-width': yv === 0 ? 2 : 1.1 }, gAxes);
      textEl(yv === 36 ? '36%' : String(yv), { x: xL - 14, y: (y + 9).toFixed(1), 'text-anchor': 'end', fill: COLORS.soft, 'font-size': 28, 'font-variant-numeric': 'tabular-nums' }, gAxes);
    }
    textEl('Saving against ordering together (%)', { x: xL, y: 26, fill: COLORS.soft, 'font-size': 28 }, gAxes);

    // Mean saving overall dashed reference line (9.14%)
    const yMean = mapYSc(overallMean);
    el('line', { x1: xL, y1: yMean.toFixed(1), x2: xR, y2: yMean.toFixed(1), stroke: COLORS.soft, 'stroke-width': 1.6, 'stroke-dasharray': '6 6' }, gAxes);

    // Mean saving by N line (ink with paper halo)
    const gMeanLine = el('g', {}, svg);
    let meanD = '';
    byN.forEach((row, i) => {
      meanD += (i === 0 ? 'M ' : 'L ') + colX(i).toFixed(1) + ' ' + mapYSc(row.saving.mean).toFixed(1) + ' ';
    });
    el('path', { d: meanD, fill: 'none', stroke: COLORS.paper, 'stroke-width': 8, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gMeanLine);
    el('path', { d: meanD, fill: 'none', stroke: COLORS.ink, 'stroke-width': 3.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, gMeanLine);
    el('circle', { cx: colX(0).toFixed(1), cy: mapYSc(byN[0].saving.mean).toFixed(1), r: 5.5, fill: COLORS.ink }, gMeanLine);
    el('circle', { cx: colX(19).toFixed(1), cy: mapYSc(byN[19].saving.mean).toFixed(1), r: 5.5, fill: COLORS.ink }, gMeanLine);

    // Single-element paper halo via paint-order: stroke (clean across all browsers)
    function labelWithHalo(str, x, y, anchor, weight) {
      textEl(
        str,
        {
          x: x.toFixed(1),
          y: y.toFixed(1),
          'text-anchor': anchor,
          fill: COLORS.ink,
          stroke: COLORS.paper,
          'stroke-width': 7,
          'stroke-linejoin': 'round',
          'paint-order': 'stroke',
          'font-size': 28,
          'font-weight': weight || 600,
          'font-variant-numeric': 'tabular-nums',
        },
        gMeanLine
      );
    }
    labelWithHalo('5.99%', colX(0) + 12, mapYSc(byN[0].saving.mean) - 18, 'start', 600);
    labelWithHalo('10.34%', colX(19) - 10, mapYSc(byN[19].saving.mean) - 18, 'end', 600);
    labelWithHalo('Mean saving 9.14%', xR - 8, yMean + 34, 'end', 500);

    // Bottom slim bar row: Cheaper than power-of-two (0..100%)
    const gBars = el('g', {}, svg);
    textEl('Cheaper than power-of-two', { x: xL, y: barT - 12, fill: COLORS.ink, 'font-size': 28, 'font-weight': 500 }, gBars);
    el('line', { x1: xL, y1: barB, x2: xR, y2: barB, stroke: COLORS.ink, 'stroke-width': 1.8 }, gBars);

    const barW = 22; // <= 24px max
    byN.forEach((row, i) => {
      const cx = colX(i);
      const bx = cx - barW / 2;
      // 0..100% quiet track
      el('rect', { x: bx.toFixed(1), y: barT, width: barW, height: barB - barT, fill: COLORS.inset, rx: 3 }, gBars);
      // Rounded-top, square-base cobalt bar
      const topY = mapYBar(row.better);
      const h = barB - topY;
      const rad = Math.min(4, h / 2);
      const dBar = `M ${bx.toFixed(1)} ${barB} V ${(topY + rad).toFixed(1)} Q ${bx.toFixed(1)} ${topY.toFixed(1)} ${(bx + rad).toFixed(1)} ${topY.toFixed(1)} H ${(bx + barW - rad).toFixed(1)} Q ${(bx + barW).toFixed(1)} ${topY.toFixed(1)} ${(bx + barW).toFixed(1)} ${(topY + rad).toFixed(1)} V ${barB} Z`;
      el('path', { d: dBar, fill: COLORS.accent }, gBars);
    });

    textEl('32.2%', { x: colX(0).toFixed(1), y: (mapYBar(byN[0].better) - 10).toFixed(1), 'text-anchor': 'middle', fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, gBars);
    textEl('98.8%', { x: colX(19).toFixed(1), y: (barT - 12).toFixed(1), 'text-anchor': 'middle', fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, gBars);

    // Shared x-axis ticks (5, 25, 50, 75, 100)
    for (const idx of [0, 4, 9, 14, 19]) {
      const cx = colX(idx);
      textEl(String(byN[idx].N), { x: cx.toFixed(1), y: barB + 34, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 28, 'font-variant-numeric': 'tabular-nums' }, gBars);
    }
    textEl('Number of retailers, N', { x: (xL + xR) / 2, y: H - 6, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 28 }, gBars);

    // Interactive column highlight & hit targets
    const hoverHighlight = el('rect', { y: scT, height: barB - scT, width: (xR - xL) / 20, fill: 'rgba(31,75,255,0.06)', stroke: COLORS.accent, 'stroke-width': 1.4, opacity: '0', 'pointer-events': 'none' }, svg);
    const hitG = el('g', {}, svg);
    const colPitch = (xR - xL) / 20;

    function showCol(idx) {
      const row = byN[idx];
      hoverHighlight.setAttribute('x', (xL + idx * colPitch).toFixed(1));
      hoverHighlight.setAttribute('opacity', '1');
      if (readout) {
        readout.textContent = `N = ${row.N} · Mean saving ${row.saving.mean.toFixed(2)}% · Cheaper ${row.better.toFixed(1)}% · Same ${row.same.toFixed(1)}% · Dearer ${row.worse.toFixed(1)}%`;
      }
    }

    function hideCol() {
      hoverHighlight.setAttribute('opacity', '0');
      if (readout) readout.textContent = '';
    }

    byN.forEach((row, idx) => {
      const r = el(
        'rect',
        {
          x: (xL + idx * colPitch).toFixed(1),
          y: scT,
          width: colPitch.toFixed(1),
          height: barB - scT,
          fill: 'transparent',
          tabindex: '0',
          role: 'button',
          'aria-label': `N equals ${row.N}, mean saving ${row.saving.mean} percent, cheaper ${row.better} percent`,
        },
        hitG
      );
      r.addEventListener('mouseenter', () => showCol(idx));
      r.addEventListener('mouseleave', hideCol);
      r.addEventListener('focus', () => showCol(idx));
      r.addEventListener('blur', hideCol);
    });

    overlay.innerHTML = '';
    overlay.appendChild(svg);

    // Canvas drawing of 20,000 dots aligned to SVG xL..xR, scT..scB
    function drawCanvasDots() {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.round(rect.width * dpr);
      const ch = Math.round(rect.height * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, cw, ch);

      const px0 = (xL / W) * cw;
      const px1 = (xR / W) * cw;
      const py0 = (scT / H) * ch;
      const py1 = (scB / H) * ch;
      const spanX = px1 - px0;
      const spanY = py1 - py0;
      const r = Math.max(1.2, (1.55 / W) * cw);
      const d = r * 2;

      ctx.globalAlpha = 0.62;
      for (let k = 0; k < cloud.n; k++) {
        const idx = cloud.order[k];
        const x = px0 + cloud.nx[idx] * spanX;
        const y = py1 - cloud.ny[idx] * spanY;
        ctx.fillStyle = CLOUD_COLORS[cloud.versus[idx]];
        ctx.fillRect(x - r, y - r, d, d);
      }
      ctx.globalAlpha = 1;
    }

    let rafId = null;
    let active = false;

    function setRest() {
      canvas.style.opacity = '1';
      gAxes.setAttribute('opacity', '1');
      gMeanLine.setAttribute('opacity', '1');
      gBars.setAttribute('opacity', '1');
    }

    function enter(reducedMotion, prevSlide) {
      leave();
      active = true;
      hideCol();
      drawCanvasDots();

      if (reducedMotion) {
        setRest();
        return;
      }

      const fromOpener = prevSlide === 8;
      const t0 = performance.now();
      function tick(now) {
        if (!active) return;
        const elap = now - t0;
        canvas.style.opacity = fromOpener ? '1' : easeOutCubic((elap - 150) / 700).toFixed(3);
        gAxes.setAttribute('opacity', easeOutCubic(elap / 500).toFixed(3));
        gMeanLine.setAttribute('opacity', easeOutCubic((elap - 650) / 650).toFixed(3));
        gBars.setAttribute('opacity', easeOutCubic((elap - 1150) / 650).toFixed(3));
        if (elap < 1900) rafId = requestAnimationFrame(tick);
        else {
          setRest();
          rafId = null;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    function leave() {
      active = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function resize() {
      if (active) drawCanvasDots();
    }

    return { enter, leave, resize, showCol };
  }

  /* ==========================================================================
   * SLIDE 11: Gap to Lower Bound Histogram + 42 Individual Tail Dots
   * ========================================================================== */
  function buildSlide11() {
    const host = document.getElementById('fig-s11');
    if (!host) return null;

    const { el, textEl, COLORS, ensureHatchPattern, easeOutCubic } = Deck.svg;
    const hist = root.DECK_DATA.gapHistogram; // binWidth 0.1, 100 bins
    const gapStats = root.DECK_DATA.all.gap; // mean 1.011, p99 2.662, max 9.998
    const cloud = getInstanceCloud();

    // Extract all 42 individual instances above 4%
    const tailPts = [];
    for (let i = 0; i < cloud.n; i++) {
      if (cloud.gap1000[i] > 4000) {
        tailPts.push({ gap: cloud.gap1000[i] / 1000, N: cloud.N[i] });
      }
    }
    tailPts.sort((a, b) => a.gap - b.gap);

    const W = 1680;
    const H = 600;
    const xL = 138;
    const xR = 1630;
    const yT = 82;
    const yB = 510;
    const maxCount = 2400;

    const mapX = (pct) => xL + (pct / 10) * (xR - xL);
    const mapY = (cnt) => yB - (cnt / maxCount) * (yB - yT);

    const svg = el('svg', {
      viewBox: `0 0 ${W} ${H}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Histogram of cost gaps above the lower bound for 20,000 instances, with 42 individual tail instances above 4 percent',
    });

    const defs = el('defs', {}, svg);
    ensureHatchPattern(defs, 's11-wall-hatch', COLORS.soft, COLORS.paper);

    // Axes & grid
    const gAxes = el('g', {}, svg);
    for (const yv of [0, 500, 1000, 1500, 2000]) {
      const y = mapY(yv);
      el('line', { x1: xL, y1: y.toFixed(1), x2: xR, y2: y.toFixed(1), stroke: yv === 0 ? COLORS.ink : COLORS.line, 'stroke-width': yv === 0 ? 2.2 : 1.2 }, gAxes);
      textEl(yv.toLocaleString('en-US'), { x: xL - 36, y: (y + 9).toFixed(1), 'text-anchor': 'end', fill: COLORS.soft, 'font-size': 26, 'font-variant-numeric': 'tabular-nums' }, gAxes);
    }
    textEl('Instances', { x: 8, y: yT - 24, 'text-anchor': 'start', fill: COLORS.soft, 'font-size': 26 }, gAxes);

    for (let xv = 0; xv <= 10; xv++) {
      const x = mapX(xv);
      el('line', { x1: x.toFixed(1), y1: yB, x2: x.toFixed(1), y2: yB + 9, stroke: COLORS.ink, 'stroke-width': 2 }, gAxes);
      textEl(xv === 10 ? '10%' : String(xv), { x: x.toFixed(1), y: yB + 38, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26, 'font-variant-numeric': 'tabular-nums' }, gAxes);
    }
    textEl('Cost above the lower bound (%)', { x: (xL + xR) / 2, y: H - 8, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26 }, gAxes);

    // Hatched lower-bound wall at 0%
    const wallW = 22;
    el('rect', { x: xL - wallW, y: yT - 12, width: wallW, height: yB - yT + 14, fill: 'url(#s11-wall-hatch)' }, gAxes);
    el('line', { x1: xL, y1: yT - 16, x2: xL, y2: yB + 4, stroke: COLORS.ink, 'stroke-width': 3.2, 'stroke-linecap': 'round' }, gAxes);

    // Histogram bars (0..4%: bins 0..39)
    const gBars = el('g', {}, svg);
    const binPx = (xR - xL) / 100; // 14.92px
    const barW = Math.min(24, binPx - 2.4);
    const barNodes = [];

    for (let b = 0; b < 40; b++) {
      const cnt = hist.counts[b];
      if (cnt <= 0) continue;
      const bx = xL + b * binPx + 1.2;
      const topY = mapY(cnt);
      const h = yB - topY;
      const p = el('path', { fill: COLORS.ink }, gBars);
      barNodes.push({ p, bx, h });
    }

    function updateBars(scale) {
      for (const bn of barNodes) {
        const ch = bn.h * scale;
        const ty = yB - ch;
        const rad = Math.min(3.5, ch / 2, barW / 2);
        const d =
          ch <= 0.2
            ? `M ${bn.bx.toFixed(1)} ${yB} Z`
            : `M ${bn.bx.toFixed(1)} ${yB} V ${(ty + rad).toFixed(1)} Q ${bn.bx.toFixed(1)} ${ty.toFixed(1)} ${(bn.bx + rad).toFixed(1)} ${ty.toFixed(1)} H ${(bn.bx + barW - rad).toFixed(1)} Q ${(bn.bx + barW).toFixed(1)} ${ty.toFixed(1)} ${(bn.bx + barW).toFixed(1)} ${(ty + rad).toFixed(1)} V ${yB} Z`;
        bn.p.setAttribute('d', d);
      }
    }

    // Individual 42 tail dots above 4% resting on the baseline (stacked cleanly where x collides)
    const gTail = el('g', {}, svg);
    const placed = [];
    const dotR = 4.5; // 9px diameter (>= 8px rule)
    for (const pt of tailPts) {
      const px = mapX(pt.gap);
      let level = 0;
      while (placed.some((q) => Math.abs(q.x - px) < dotR * 1.95 && q.level === level)) {
        level++;
      }
      placed.push({ x: px, level, gap: pt.gap, N: pt.N });
      const py = yB - 6 - level * (dotR * 2.15);
      el(
        'circle',
        {
          cx: px.toFixed(1),
          cy: py.toFixed(1),
          r: dotR,
          fill: pt.gap > 5 ? COLORS.ink : COLORS.mark,
        },
        gTail
      );
    }

    // Subtle bracket / annotation for the tail (> 5%)
    const maxPt = placed[placed.length - 1];
    el('line', { x1: mapX(5).toFixed(1), y1: yB - 62, x2: mapX(5).toFixed(1), y2: yB, stroke: COLORS.line, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, gTail);
    textEl('15 of 20,000 above 5%, all with N ≤ 25.', { x: mapX(5.15).toFixed(1), y: yB - 102, fill: COLORS.ink, 'font-size': 26, 'font-weight': 500 }, gTail);
    textEl('Largest: 9.998% at N = 10', { x: mapX(5.15).toFixed(1), y: yB - 66, fill: COLORS.soft, 'font-size': 26, 'font-variant-numeric': 'tabular-nums' }, gTail);
    el('line', { x1: maxPt.x.toFixed(1), y1: yB - 54, x2: maxPt.x.toFixed(1), y2: yB - 14, stroke: COLORS.soft, 'stroke-width': 1.5 }, gTail);

    // Reference lines + cobalt mean mark + wall-to-mean bracket
    const gRefs = el('g', {}, svg);
    const xMean = mapX(gapStats.mean); // 1.011%
    const xP99 = mapX(gapStats.p99); // 2.662%

    // Mean 1.01% line + cobalt dot
    el('line', { x1: xMean.toFixed(1), y1: yT + 14, x2: xMean.toFixed(1), y2: yB, stroke: COLORS.soft, 'stroke-width': 1.8, 'stroke-dasharray': '5 5' }, gRefs);
    el('circle', { cx: xMean.toFixed(1), cy: (yT + 14).toFixed(1), r: 7.5, fill: COLORS.accent }, gRefs);
    textEl('Mean 1.01%', { x: (xMean + 14).toFixed(1), y: (yT + 22).toFixed(1), fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, gRefs);

    // 99% within 2.66% line
    el('line', { x1: xP99.toFixed(1), y1: yT + 145, x2: xP99.toFixed(1), y2: yB, stroke: COLORS.soft, 'stroke-width': 1.8, 'stroke-dasharray': '5 5' }, gRefs);
    textEl('99% of instances within 2.66%', { x: (xP99 + 14).toFixed(1), y: (yT + 154).toFixed(1), fill: COLORS.soft, 'font-size': 26, 'font-variant-numeric': 'tabular-nums' }, gRefs);

    // Bracket from 0% wall to Mean 1.01%
    const brY = yT - 26;
    el('path', {
      d: `M ${xL} ${brY + 14} V ${brY} H ${xMean.toFixed(1)} V ${brY + 14}`,
      fill: 'none',
      stroke: COLORS.accent,
      'stroke-width': 2.2,
    }, gRefs);
    textEl('The best integer-ratio policy lies somewhere in here.', { x: (xMean + 20).toFixed(1), y: (brY + 8).toFixed(1), fill: COLORS.ink, 'font-size': 26, 'font-weight': 500 }, gRefs);

    host.innerHTML = '';
    host.appendChild(svg);

    let rafId = null;
    let active = false;

    function setRest() {
      gAxes.setAttribute('opacity', '1');
      updateBars(1);
      gTail.setAttribute('opacity', '1');
      gRefs.setAttribute('opacity', '1');
    }

    function enter(reducedMotion) {
      leave();
      active = true;
      if (reducedMotion) {
        setRest();
        return;
      }
      const t0 = performance.now();
      function tick(now) {
        if (!active) return;
        const elap = now - t0;
        gAxes.setAttribute('opacity', easeOutCubic(elap / 450).toFixed(3));
        updateBars(easeOutCubic((elap - 350) / 850));
        gTail.setAttribute('opacity', easeOutCubic((elap - 950) / 550).toFixed(3));
        gRefs.setAttribute('opacity', easeOutCubic((elap - 1350) / 600).toFixed(3));
        if (elap < 2000) rafId = requestAnimationFrame(tick);
        else {
          setRest();
          rafId = null;
        }
      }
      rafId = requestAnimationFrame(tick);
    }

    function leave() {
      active = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    setRest();
    return { enter, leave };
  }

  /* ==========================================================================
   * SLIDE 12: Sensitivity diverging bars (interactive) + weak-set strip
   * ========================================================================== */
  function buildSlide12() {
    const barsHost = document.getElementById('fig-s12-bars');
    const stripHost = document.getElementById('fig-s12-strip');
    const radioGroup = document.getElementById('s12-radios');
    if (!barsHost || !stripHost || !radioGroup) return null;

    const { el, textEl, COLORS, easeOutCubic } = Deck.svg;
    const factors = root.DECK_DATA.exampleFactors;
    const weakSet = root.DECK_DATA.sensitivitySets.find((s) => s.set === 'h-U3'); // 46.8% better, 53.1% worse

    function lookup(inputKey, factorVal) {
      const hit = factors.find((r) => r.input === inputKey && Math.abs(r.factor - factorVal) < 1e-6);
      return hit ? hit.changePct : 0;
    }

    // --- Upper: Diverging horizontal bars ---
    const W = 1680;
    const H = 310;
    const labelEnd = 525;
    const axL = 565;
    const axR = 1610;
    const minPct = -36;
    const maxPct = 48;
    const mapX = (v) => axL + ((v - minPct) / (maxPct - minPct)) * (axR - axL);
    const xZero = mapX(0);

    const bSvg = el('svg', {
      viewBox: `0 0 ${W} ${H}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Percentage change in total cost when multiplying demand, retailer ordering cost, or warehouse ordering cost',
    });

    // Vertical grid ticks
    for (const tk of [-30, -15, 0, 15, 30, 45]) {
      const tx = mapX(tk);
      el('line', { x1: tx.toFixed(1), y1: 18, x2: tx.toFixed(1), y2: 262, stroke: tk === 0 ? COLORS.ink : COLORS.line, 'stroke-width': tk === 0 ? 2.2 : 1.2 }, bSvg);
      const lbl = tk === 0 ? '0%' : tk > 0 ? `+${tk}%` : `−${Math.abs(tk)}%`;
      textEl(lbl, { x: tx.toFixed(1), y: 296, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26, 'font-variant-numeric': 'tabular-nums' }, bSvg);
    }

    const rowMeta = [
      { key: 'd', color: COLORS.accent, y: 60 },
      { key: 'k', color: COLORS.ink, y: 142 },
      { key: 'k0', color: COLORS.mark, y: 224 },
    ];
    const barH = 24;

    const barRows = rowMeta.map((rm) => {
      const lbl = textEl('', { x: labelEnd, y: rm.y + 9, 'text-anchor': 'end', fill: COLORS.ink, 'font-size': 28, 'font-weight': rm.key === 'd' ? 600 : 400 }, bSvg);
      const path = el('path', { fill: rm.color }, bSvg);
      const val = textEl('', { y: rm.y + 9, fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, bSvg);
      return { ...rm, lbl, path, val, curVal: 0 };
    });

    barsHost.innerHTML = '';
    barsHost.appendChild(bSvg);

    function divergingBarPath(yCenter, pct) {
      const xEnd = mapX(pct);
      const y0 = yCenter - barH / 2;
      const y1 = yCenter + barH / 2;
      const w = Math.abs(xEnd - xZero);
      const rad = Math.min(4, w / 2, barH / 2);
      if (w < 0.2) return `M ${xZero.toFixed(1)} ${y0} L ${xZero.toFixed(1)} ${y1} Z`;
      if (pct >= 0) {
        return `M ${xZero.toFixed(1)} ${y0} H ${(xEnd - rad).toFixed(1)} Q ${xEnd.toFixed(1)} ${y0} ${xEnd.toFixed(1)} ${(y0 + rad).toFixed(1)} V ${(y1 - rad).toFixed(1)} Q ${xEnd.toFixed(1)} ${y1} ${(xEnd - rad).toFixed(1)} ${y1} H ${xZero.toFixed(1)} Z`;
      }
      return `M ${xZero.toFixed(1)} ${y0} H ${(xEnd + rad).toFixed(1)} Q ${xEnd.toFixed(1)} ${y0} ${xEnd.toFixed(1)} ${(y0 + rad).toFixed(1)} V ${(y1 - rad).toFixed(1)} Q ${xEnd.toFixed(1)} ${y1} ${(xEnd + rad).toFixed(1)} ${y1} H ${xZero.toFixed(1)} Z`;
    }

    function formatSignedPct(v) {
      const abs = Math.abs(v).toFixed(1);
      if (v > 0.05) return '+' + abs + '%';
      if (v < -0.05) return '−' + abs + '%';
      return '0.0%';
    }

    function renderBarsAt(vals, factorVal) {
      barRows[0].lbl.textContent = Math.abs(factorVal - 0.5) < 1e-6 ? 'Demand' : 'Demand, or retailer holding cost';
      barRows[1].lbl.textContent = 'Retailer ordering cost';
      barRows[2].lbl.textContent = 'Warehouse ordering cost';

      barRows.forEach((row, i) => {
        const v = vals[i];
        row.curVal = v;
        row.path.setAttribute('d', divergingBarPath(row.y, v));
        const xEnd = mapX(v);
        row.val.textContent = formatSignedPct(v);
        if (v >= 0) {
          row.val.setAttribute('x', (xEnd + 14).toFixed(1));
          row.val.setAttribute('text-anchor', 'start');
        } else {
          row.val.setAttribute('x', (xEnd - 14).toFixed(1));
          row.val.setAttribute('text-anchor', 'end');
        }
      });
    }

    // --- Lower: Segmented strip (weak set h-U3) ---
    const sW = 1680;
    const sH = 118;
    const sSvg = el('svg', {
      viewBox: `0 0 ${sW} ${sH}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Very high retailer holding cost: heuristic cheaper 46.8 percent, power-of-two cheaper 53.1 percent',
    });

    const betterPct = weakSet.better; // 46.8
    const worsePct = weakSet.worse; // 53.1
    const equalPct = Math.max(0, 100 - betterPct - worsePct); // 0.1
    const wBetter = (betterPct / 100) * sW;
    const wEqual = Math.max(4, (equalPct / 100) * sW);
    const wWorse = sW - wBetter - wEqual;

    textEl(`Heuristic cheaper ${betterPct.toFixed(1)}%`, { x: 0, y: 28, fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, sSvg);
    textEl(`Power-of-two cheaper ${worsePct.toFixed(1)}%`, { x: sW, y: 28, 'text-anchor': 'end', fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, sSvg);

    const stripY = 44;
    const stripH = 26;
    el('rect', { x: 0, y: stripY, width: wBetter.toFixed(1), height: stripH, rx: 4, fill: COLORS.accent }, sSvg);
    el('rect', { x: wBetter.toFixed(1), y: stripY, width: wEqual.toFixed(1), height: stripH, fill: COLORS.mark }, sSvg);
    el('rect', { x: (wBetter + wEqual).toFixed(1), y: stripY, width: wWorse.toFixed(1), height: stripH, rx: 4, fill: COLORS.ink }, sSvg);

    // 50% dashed reference tick
    el('line', { x1: (sW / 2).toFixed(1), y1: stripY - 6, x2: (sW / 2).toFixed(1), y2: stripY + stripH + 6, stroke: COLORS.soft, 'stroke-width': 1.8, 'stroke-dasharray': '4 4' }, sSvg);
    textEl('0.1% equal', { x: wBetter.toFixed(1), y: stripY + stripH + 34, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26 }, sSvg);

    stripHost.innerHTML = '';
    stripHost.appendChild(sSvg);

    // Radio interaction
    const radios = Array.from(radioGroup.querySelectorAll('[role="radio"]'));
    let currentFactor = 2;
    let animRaf = null;

    function targetValues(factorVal) {
      return [lookup('d', factorVal), lookup('k', factorVal), lookup('k0', factorVal)];
    }

    function setFactor(factorVal, opts) {
      const o = opts || {};
      currentFactor = factorVal;
      radios.forEach((btn) => {
        const match = Math.abs(Number(btn.dataset.factor) - factorVal) < 1e-6;
        btn.setAttribute('aria-checked', match ? 'true' : 'false');
        btn.tabIndex = match ? 0 : -1;
      });

      if (animRaf) {
        cancelAnimationFrame(animRaf);
        animRaf = null;
      }

      const toVals = targetValues(factorVal);
      if (o.instant) {
        renderBarsAt(toVals, factorVal);
        return;
      }

      const fromVals = barRows.map((r) => r.curVal);
      const t0 = performance.now();
      const dur = o.duration || 420;
      function tick(now) {
        const p = Math.min(1, (now - t0) / dur);
        const e = easeOutCubic(p);
        renderBarsAt(
          fromVals.map((fv, i) => fv + (toVals[i] - fv) * e),
          factorVal
        );
        if (p < 1) animRaf = requestAnimationFrame(tick);
        else {
          renderBarsAt(toVals, factorVal);
          animRaf = null;
        }
      }
      animRaf = requestAnimationFrame(tick);
    }

    radios.forEach((btn, idx) => {
      btn.addEventListener('click', () => setFactor(Number(btn.dataset.factor)));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          const nxt = radios[(idx + 1) % radios.length];
          nxt.focus();
          setFactor(Number(nxt.dataset.factor));
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const prv = radios[(idx - 1 + radios.length) % radios.length];
          prv.focus();
          setFactor(Number(prv.dataset.factor));
        }
      });
    });

    function enter(reducedMotion) {
      leave();
      if (reducedMotion) {
        setFactor(2, { instant: true });
        return;
      }
      renderBarsAt([0, 0, 0], 2);
      setFactor(2, { duration: 750 });
    }

    function leave() {
      if (animRaf) {
        cancelAnimationFrame(animRaf);
        animRaf = null;
      }
    }

    setFactor(2, { instant: true });
    return { enter, leave, setFactor };
  }

  Deck.ch34 = { buildSlide8, buildSlide9, buildSlide10, buildSlide11, buildSlide12 };
})(window);
