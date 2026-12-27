/* Figures for Chapters 1 and 2: Slides 3, 4, 6, and 7.
 * Attaches builders to window.Deck.ch12.
 */
(function (root) {
  'use strict';

  const Deck = (root.Deck = root.Deck || {});

  /* ==========================================================================
   * SLIDE 3: System network + aligned ordering vs holding cost bars
   * ========================================================================== */
  function buildSlide3() {
    const host = document.getElementById('fig-s3');
    if (!host) return null;
    const { el, textEl, COLORS, easeOutCubic } = Deck.svg;
    const ex = root.DECK_DATA.example;
    const d = ex.d; // [600, 150, 40, 200, 800]
    const ord = ex.start.ordering; // [251.88, 70.53, 100.75, 251.88, 151.13]
    const hold = ex.start.holding; // [119.1, 44.66, 7.94, 99.25, 595.52]

    const W = 1680;
    const H = 640;
    const svg = el('svg', {
      viewBox: `0 0 ${W} ${H}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Two-level supply network with five retailers and their ordering and holding costs per day',
    });

    const rowY = [120, 224, 328, 432, 536];
    const whX = 330;
    const whY = 328;
    const supX = 95;
    const retX = 635;
    const custX = 768;
    const barX = 1045;
    const barMaxW = 545;
    const maxCost = 620;

    // Network layer
    const netG = el('g', { opacity: '1' }, svg);

    // Column headings for network
    textEl('Outside', { x: supX, y: 32, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26 }, netG);
    textEl('supplier', { x: supX, y: 68, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26 }, netG);
    textEl('Warehouse', { x: whX, y: 52, 'text-anchor': 'middle', fill: COLORS.ink, 'font-size': 26, 'font-weight': 600 }, netG);
    textEl('Retailers', { x: retX, y: 52, 'text-anchor': 'middle', fill: COLORS.ink, 'font-size': 26, 'font-weight': 600 }, netG);
    textEl('Customers', { x: custX + 68, y: 32, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26 }, netG);
    textEl('(units / day)', { x: custX + 68, y: 68, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26 }, netG);

    // Supplier -> Warehouse line
    el(
      'line',
      { x1: supX + 22, y1: whY, x2: whX - 28, y2: whY, stroke: COLORS.ink, 'stroke-width': 3.2, 'stroke-linecap': 'round' },
      netG
    );

    // Supplier node
    el('circle', { cx: supX, cy: whY, r: 18, fill: COLORS.paper, stroke: COLORS.ink, 'stroke-width': 2.6 }, netG);

    // Warehouse node
    el('rect', { x: whX - 26, y: whY - 26, width: 52, height: 52, rx: 6, fill: COLORS.ink }, netG);
    textEl('W', { x: whX, y: whY + 9, 'text-anchor': 'middle', fill: COLORS.paper, 'font-size': 26, 'font-weight': 600 }, netG);

    // Bar chart column headings
    const barHeadG = el('g', {}, svg);
    el('rect', { x: barX, y: 30, width: 22, height: 14, rx: 3, fill: COLORS.ink }, barHeadG);
    textEl('Ordering', { x: barX + 32, y: 46, fill: COLORS.ink, 'font-size': 26, 'font-weight': 600 }, barHeadG);
    el('rect', { x: barX + 185, y: 30, width: 22, height: 14, rx: 3, fill: COLORS.mark }, barHeadG);
    textEl('Holding', { x: barX + 217, y: 46, fill: COLORS.soft, 'font-size': 26, 'font-weight': 500 }, barHeadG);
    textEl('cost per day', { x: barX + barMaxW + 45, y: 46, 'text-anchor': 'end', fill: COLORS.soft, 'font-size': 26 }, barHeadG);

    // Baseline for bars
    el('line', { x1: barX, y1: 82, x2: barX, y2: 576, stroke: COLORS.line, 'stroke-width': 2 }, barHeadG);

    // Per-retailer groups (network branch + aligned paired bars)
    const rowGroups = [];
    const branchPaths = [];
    const barElements = [];

    for (let j = 0; j < 5; j++) {
      const y = rowY[j];
      const isEmph = j === 2 || j === 4; // Retailer 3 (quiet) and Retailer 5 (busy)
      const g = el('g', { class: 's3-row', 'data-emph': isEmph ? '1' : '0' }, svg);

      // Smooth cubic curve from Warehouse to Retailer j
      const sw = 2.0 + 7.2 * (d[j] / 800);
      const pathD = `M ${whX + 26} ${whY} C ${whX + 140} ${whY}, ${retX - 150} ${y}, ${retX - 24} ${y}`;
      const bp = el(
        'path',
        {
          d: pathD,
          fill: 'none',
          stroke: COLORS.ink,
          'stroke-width': sw.toFixed(2),
          'stroke-linecap': 'round',
        },
        g
      );
      branchPaths.push(bp);

      // Retailer circle + label
      el(
        'circle',
        {
          cx: retX,
          cy: y,
          r: 22,
          fill: COLORS.paper,
          stroke: COLORS.ink,
          'stroke-width': isEmph ? 3 : 2.2,
        },
        g
      );
      textEl(
        'R' + (j + 1),
        {
          x: retX,
          y: y + 9,
          'text-anchor': 'middle',
          fill: COLORS.ink,
          'font-size': 26,
          'font-weight': 600,
        },
        g
      );

      // Retailer -> Customer line + demand number
      el(
        'line',
        {
          x1: retX + 24,
          y1: y,
          x2: custX - 12,
          y2: y,
          stroke: COLORS.line,
          'stroke-width': 2,
          'stroke-linecap': 'round',
        },
        g
      );
      el('path', { d: `M ${custX - 18} ${y - 6} L ${custX - 8} ${y} L ${custX - 18} ${y + 6}`, fill: 'none', stroke: COLORS.mark, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);

      textEl(
        String(d[j]),
        {
          x: custX + 68,
          y: y + 9,
          'text-anchor': 'end',
          fill: COLORS.ink,
          'font-size': 28,
          'font-weight': isEmph ? 600 : 400,
          'font-variant-numeric': 'tabular-nums',
        },
        g
      );

      if (j === 2 || j === 4) {
        textEl(
          j === 4 ? 'busy' : 'quiet',
          {
            x: custX + 86,
            y: y + 9,
            fill: COLORS.soft,
            'font-size': 26,
            'font-style': 'italic',
          },
          g
        );
      }

      // Paired bars aligned strictly with y
      const ow = (ord[j] / maxCost) * barMaxW;
      const hw = (hold[j] / maxCost) * barMaxW;
      const barH = 16;
      const gap = 14;

      const ordPath = roundedRightRect(barX, y - barH - gap / 2, ow, barH, 4);
      const holdPath = roundedRightRect(barX, y + gap / 2, hw, barH, 4);

      const pOrd = el('path', { d: ordPath, fill: COLORS.ink }, g);
      const pHold = el('path', { d: holdPath, fill: COLORS.mark }, g);

      const tOrd = textEl(
        String(Math.round(ord[j])),
        {
          x: (barX + ow + 12).toFixed(1),
          y: (y - gap / 2 - 2).toFixed(1),
          fill: COLORS.ink,
          'font-size': 26,
          'font-weight': isEmph ? 600 : 400,
          'font-variant-numeric': 'tabular-nums',
        },
        g
      );

      const tHold = textEl(
        String(Math.round(hold[j])),
        {
          x: (barX + hw + 12).toFixed(1),
          y: (y + barH + gap / 2 + 4).toFixed(1),
          fill: COLORS.soft,
          'font-size': 26,
          'font-weight': isEmph ? 600 : 400,
          'font-variant-numeric': 'tabular-nums',
        },
        g
      );

      rowGroups.push({ g, isEmph });
      barElements.push({ pOrd, pHold, tOrd, tHold, ow, hw, y, barH, gap });
    }

    // Shared-beat pulse layer
    const pulseG = el('g', { 'pointer-events': 'none' }, svg);
    const supPulse = el('circle', { cx: supX, cy: whY, r: 7, fill: COLORS.accent, opacity: 0 }, pulseG);
    const retPulses = rowY.map(() =>
      el('circle', { cx: whX, cy: whY, r: 6.5, fill: COLORS.accent, opacity: 0 }, pulseG)
    );

    host.innerHTML = '';
    host.appendChild(svg);

    function roundedRightRect(x, y, w, h, r) {
      const rw = Math.max(0, w);
      const rad = Math.min(r, rw / 2, h / 2);
      if (rw <= 0.1) return `M ${x} ${y} L ${x} ${y + h} Z`;
      return `M ${x} ${y} H ${(x + rw - rad).toFixed(1)} Q ${(x + rw).toFixed(1)} ${y} ${(x + rw).toFixed(1)} ${(y + rad).toFixed(1)} V ${(y + h - rad).toFixed(1)} Q ${(x + rw).toFixed(1)} ${y + h} ${(x + rw - rad).toFixed(1)} ${y + h} H ${x} Z`;
    }

    let rafId = null;
    let active = false;

    function setFinalState() {
      netG.setAttribute('opacity', '1');
      barHeadG.setAttribute('opacity', '1');
      barElements.forEach((b) => {
        b.pOrd.setAttribute('d', roundedRightRect(barX, b.y - b.barH - b.gap / 2, b.ow, b.barH, 4));
        b.pHold.setAttribute('d', roundedRightRect(barX, b.y + b.gap / 2, b.hw, b.barH, 4));
        b.tOrd.setAttribute('opacity', '1');
        b.tHold.setAttribute('opacity', '1');
      });
      rowGroups.forEach((r) => r.g.setAttribute('opacity', r.isEmph ? '1' : '0.36'));
      supPulse.setAttribute('opacity', '0');
      retPulses.forEach((p) => p.setAttribute('opacity', '0'));
    }

    function enter(reducedMotion) {
      stop();
      active = true;
      if (reducedMotion) {
        setFinalState();
        return;
      }

      const tStart = performance.now();
      const pulsePeriod = 3000;

      function tick(now) {
        if (!active) return;
        const elapsed = now - tStart;

        // 0..650ms: network fade in
        const pNet = easeOutCubic(elapsed / 650);
        netG.setAttribute('opacity', pNet.toFixed(3));

        // 650..1450ms: bars grow from baseline
        const pBars = easeOutCubic((elapsed - 650) / 800);
        barHeadG.setAttribute('opacity', Math.min(1, pBars * 1.4).toFixed(3));
        barElements.forEach((b) => {
          b.pOrd.setAttribute('d', roundedRightRect(barX, b.y - b.barH - b.gap / 2, b.ow * pBars, b.barH, 4));
          b.pHold.setAttribute('d', roundedRightRect(barX, b.y + b.gap / 2, b.hw * pBars, b.barH, 4));
          const to = pBars > 0.7 ? ((pBars - 0.7) / 0.3).toFixed(3) : '0';
          b.tOrd.setAttribute('opacity', to);
          b.tHold.setAttribute('opacity', to);
        });

        // 1550..2150ms: soften retailers 1, 2, 4 to emphasize 3 and 5
        const pEmph = easeOutCubic((elapsed - 1550) / 600);
        rowGroups.forEach((r) => {
          const op = r.isEmph ? pNet : pNet * (1 - 0.64 * pEmph);
          r.g.setAttribute('opacity', op.toFixed(3));
        });

        // Calm pulse loop after 800ms
        if (elapsed > 800) {
          const phase = ((elapsed - 800) % pulsePeriod) / pulsePeriod;
          if (phase < 0.25) {
            // Supplier -> Warehouse
            const u = phase / 0.25;
            supPulse.setAttribute('cx', (supX + 22 + u * (whX - 28 - (supX + 22))).toFixed(1));
            supPulse.setAttribute('opacity', '0.9');
            retPulses.forEach((p) => p.setAttribute('opacity', '0'));
          } else if (phase < 0.68) {
            // Warehouse -> all 5 retailers simultaneously
            supPulse.setAttribute('opacity', '0');
            const u = easeOutCubic((phase - 0.25) / 0.43);
            const fade = phase > 0.60 ? (0.68 - phase) / 0.08 : 1;
            branchPaths.forEach((bp, idx) => {
              const len = bp.getTotalLength();
              const pt = bp.getPointAtLength(len * u);
              retPulses[idx].setAttribute('cx', pt.x.toFixed(1));
              retPulses[idx].setAttribute('cy', pt.y.toFixed(1));
              const rowAlpha = rowGroups[idx].isEmph ? 0.92 : 0.45;
              retPulses[idx].setAttribute('opacity', (fade * rowAlpha).toFixed(3));
            });
          } else {
            supPulse.setAttribute('opacity', '0');
            retPulses.forEach((p) => p.setAttribute('opacity', '0'));
          }
        }

        rafId = requestAnimationFrame(tick);
      }

      rafId = requestAnimationFrame(tick);
    }

    function stop() {
      active = false;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    setFinalState();
    return { enter, leave: stop };
  }

  /* ==========================================================================
   * SLIDE 4: Interactive Frequency Lab (Retailer 5 stock transfer)
   * ========================================================================== */
  function buildSlide4() {
    const host = document.getElementById('fig-s4');
    const radioGroup = document.getElementById('s4-radios');
    if (!host || !radioGroup) return null;

    const { el, textEl, COLORS, formatInt, easeOutCubic } = Deck.svg;
    const M = Deck.model;
    const ex = root.DECK_DATA.example;
    const t0Fixed = M.bestT0(ex, [1, 1, 1, 1, 1]); // 9.9252648...
    const d5 = ex.d[4]; // 800
    const days = 3 * t0Fixed; // 3 warehouse cycles
    const maxY = 8000;

    const W = 1120;
    const H = 680;
    const xL = 116;
    const xR = 1090;
    const panelH = 228;
    const whTop = 58;
    const whBot = whTop + panelH; // 286
    const retTop = 382;
    const retBot = retTop + panelH; // 610

    const mapX = (t) => xL + (t / days) * (xR - xL);
    const mapYWh = (u) => whBot - (u / maxY) * panelH;
    const mapYRet = (u) => retBot - (u / maxY) * panelH;

    const svg = el('svg', {
      viewBox: `0 0 ${W} ${H}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Synchronized warehouse stock and retailer 5 stock over three warehouse cycles',
    });

    // Helper: draw panel axes & grid
    function drawPanelFrame(topY, botY, title) {
      textEl(
        title,
        {
          x: xL,
          y: topY - 22,
          fill: COLORS.ink,
          'font-size': 28,
          'font-weight': 600,
        },
        svg
      );
      for (const tick of [0, 4000, 8000]) {
        const y = botY - (tick / maxY) * panelH;
        el(
          'line',
          {
            x1: xL,
            y1: y.toFixed(1),
            x2: xR,
            y2: y.toFixed(1),
            stroke: tick === 0 ? COLORS.ink : COLORS.line,
            'stroke-width': tick === 0 ? 2 : 1.2,
          },
          svg
        );
        textEl(
          formatInt(tick),
          {
            x: xL - 16,
            y: (y + 10).toFixed(1),
            'text-anchor': 'end',
            fill: COLORS.soft,
            'font-size': 26,
            'font-variant-numeric': 'tabular-nums',
          },
          svg
        );
      }
      textEl('units', { x: xL - 16, y: topY - 26, 'text-anchor': 'end', fill: COLORS.soft, 'font-size': 26 }, svg);
    }

    drawPanelFrame(whTop, whBot, 'Warehouse, stock held for retailer 5');
    drawPanelFrame(retTop, retBot, 'Retailer 5, own stock');

    // Cycle boundary lines across both panels
    for (let c = 0; c <= 3; c++) {
      const gx = mapX(c * t0Fixed);
      if (c > 0 && c < 3) {
        el('line', { x1: gx.toFixed(1), y1: whTop, x2: gx.toFixed(1), y2: whBot, stroke: COLORS.line, 'stroke-width': 1.4, 'stroke-dasharray': '5 6' }, svg);
        el('line', { x1: gx.toFixed(1), y1: retTop, x2: gx.toFixed(1), y2: retBot, stroke: COLORS.line, 'stroke-width': 1.4, 'stroke-dasharray': '5 6' }, svg);
      }
      textEl(
        c === 0 ? '0' : (c * t0Fixed).toFixed(1),
        {
          x: gx.toFixed(1),
          y: retBot + 36,
          'text-anchor': c === 0 ? 'start' : c === 3 ? 'end' : 'middle',
          fill: COLORS.soft,
          'font-size': 26,
          'font-variant-numeric': 'tabular-nums',
        },
        svg
      );
    }
    textEl('Time (days, 3 warehouse cycles)', { x: (xL + xR) / 2, y: H - 6, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 26 }, svg);

    // Ghost f5=1 sawtooth on Retailer panel (shown when f5 > 1)
    const ghostSeries = M.retailerSawtooth(d5, t0Fixed, days);
    const ghostPaths = seriesToPaths(ghostSeries.points, mapX, mapYRet, retBot);
    const ghostArea = el('path', { d: ghostPaths.area, fill: 'rgba(138,138,134,0.10)', opacity: '0' }, svg);
    const ghostLine = el(
      'path',
      { d: ghostPaths.line, fill: 'none', stroke: COLORS.mark, 'stroke-width': 2, 'stroke-dasharray': '6 6', opacity: '0' },
      svg
    );

    // Active paths
    const whArea = el('path', { fill: 'rgba(31,75,255,0.22)' }, svg);
    const whLine = el('path', { fill: 'none', stroke: COLORS.accent, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }, svg);
    const retArea = el('path', { fill: 'rgba(28,28,30,0.09)' }, svg);
    const retLine = el('path', { fill: 'none', stroke: COLORS.ink, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }, svg);

    host.innerHTML = '';
    host.appendChild(svg);

    function seriesToPaths(pts, fx, fy, baseY) {
      let line = '';
      let area = `M ${fx(pts[0][0]).toFixed(1)} ${baseY.toFixed(1)}`;
      for (let i = 0; i < pts.length; i++) {
        const px = fx(pts[i][0]).toFixed(1);
        const py = fy(pts[i][1]).toFixed(1);
        line += (i === 0 ? 'M ' : 'L ') + px + ' ' + py + ' ';
        area += ` L ${px} ${py}`;
      }
      area += ` L ${fx(pts[pts.length - 1][0]).toFixed(1)} ${baseY.toFixed(1)} Z`;
      return { line, area };
    }

    // Dense sampled evaluation of stock at time t for smooth area morphing between frequencies
    const N_SAMPLES = 240;
    function sampleRetailer(fVal) {
      const tj = t0Fixed / fVal;
      const pts = [];
      for (let i = 0; i <= N_SAMPLES; i++) {
        const t = (i / N_SAMPLES) * days;
        const cyc = t % tj;
        const u = i === N_SAMPLES ? 0 : d5 * (tj - cyc);
        pts.push([t, u]);
      }
      return pts;
    }

    function sampleWarehouse(fVal) {
      const fInt = Math.round(fVal);
      if (fInt <= 1) {
        return Array.from({ length: N_SAMPLES + 1 }, (_, i) => [(i / N_SAMPLES) * days, 0]);
      }
      const tj = t0Fixed / fInt;
      const batch = d5 * tj;
      const pts = [];
      for (let i = 0; i <= N_SAMPLES; i++) {
        const t = (i / N_SAMPLES) * days;
        const cPos = t % t0Fixed;
        const m = Math.min(fInt - 1, Math.floor(cPos / tj));
        const u = i === N_SAMPLES ? 0 : (fInt - 1 - m) * batch;
        pts.push([t, u]);
      }
      return pts;
    }

    function renderExact(fVal) {
      const rSer = M.retailerSawtooth(d5, t0Fixed / fVal, days);
      const wSer = M.warehouseStockForRetailer(d5, t0Fixed, fVal, days);
      const rp = seriesToPaths(rSer.points, mapX, mapYRet, retBot);
      const wp = seriesToPaths(wSer.points, mapX, mapYWh, whBot);
      retLine.setAttribute('d', rp.line);
      retArea.setAttribute('d', rp.area);
      whLine.setAttribute('d', wp.line);
      whArea.setAttribute('d', wp.area);
      const showGhost = fVal > 1 ? '1' : '0';
      ghostArea.setAttribute('opacity', showGhost);
      ghostLine.setAttribute('opacity', showGhost);
    }

    const radios = Array.from(radioGroup.querySelectorAll('[role="radio"]'));
    const elStRet = document.getElementById('s4-st-ret');
    const elStWh = document.getElementById('s4-st-wh');
    const elStTot = document.getElementById('s4-st-tot');
    const elCTot = document.getElementById('s4-c-tot');
    const elCOrd = document.getElementById('s4-c-ord');
    const elCRet = document.getElementById('s4-c-ret');
    const elCWh = document.getElementById('s4-c-wh');
    const barOrd = document.getElementById('s4-bar-ord');
    const barRet = document.getElementById('s4-bar-ret');
    const barWh = document.getElementById('s4-bar-wh');

    let currentF = 1;
    let morphRaf = null;
    let autoTimer = null;

    function updateReadouts(fVal) {
      const res = M.evaluate(ex, [1, 1, 1, 1, fVal], t0Fixed);
      const stRet = res.avgStockRetailer[4];
      const stWh = res.avgStockWarehouse[4];
      const stTot = stRet + stWh;
      const cOrd = res.orderingPerDay[5];
      const cRet = res.holdingPerDay[4];
      const cWh = res.warehouseHoldingByRetailer[4];
      const cTot = cOrd + cRet + cWh;

      elStRet.textContent = formatInt(stRet);
      elStWh.textContent = formatInt(stWh);
      elStTot.textContent = formatInt(stTot);
      elCOrd.textContent = formatInt(cOrd);
      elCRet.textContent = formatInt(cRet);
      elCWh.textContent = formatInt(cWh);
      elCTot.textContent = formatInt(cTot);
      elCTot.classList.toggle('is-best', fVal === 2);

      // Scale segmented bar against max total (843 at f=4) so total width also compares across f
      const scaleMax = 860;
      barOrd.style.width = ((cOrd / scaleMax) * 100).toFixed(2) + '%';
      barRet.style.width = ((cRet / scaleMax) * 100).toFixed(2) + '%';
      barWh.style.width = ((cWh / scaleMax) * 100).toFixed(2) + '%';

      radios.forEach((btn) => {
        const match = Number(btn.dataset.f) === fVal;
        btn.setAttribute('aria-checked', match ? 'true' : 'false');
        btn.tabIndex = match ? 0 : -1;
      });
    }

    function setFrequency(nextF, opts) {
      const options = opts || {};
      const fromF = currentF;
      currentF = nextF;
      updateReadouts(nextF);

      if (morphRaf) {
        cancelAnimationFrame(morphRaf);
        morphRaf = null;
      }

      if (options.instant || fromF === nextF) {
        renderExact(nextF);
        return;
      }

      const duration = options.duration || 1200;
      const rFrom = sampleRetailer(fromF);
      const rTo = sampleRetailer(nextF);
      const wFrom = sampleWarehouse(fromF);
      const wTo = sampleWarehouse(nextF);
      const t0Ms = performance.now();
      const ghostFrom = fromF > 1 ? 1 : 0;
      const ghostTo = nextF > 1 ? 1 : 0;

      function tick(now) {
        const p = Math.min(1, (now - t0Ms) / duration);
        const e = easeOutCubic(p);

        if (p >= 1) {
          morphRaf = null;
          renderExact(nextF);
          return;
        }

        const rPts = rFrom.map((pt, i) => [pt[0], pt[1] + (rTo[i][1] - pt[1]) * e]);
        const wPts = wFrom.map((pt, i) => [pt[0], pt[1] + (wTo[i][1] - pt[1]) * e]);
        const rp = seriesToPaths(rPts, mapX, mapYRet, retBot);
        const wp = seriesToPaths(wPts, mapX, mapYWh, whBot);
        retLine.setAttribute('d', rp.line);
        retArea.setAttribute('d', rp.area);
        whLine.setAttribute('d', wp.line);
        whArea.setAttribute('d', wp.area);

        const gOp = (ghostFrom + (ghostTo - ghostFrom) * e).toFixed(3);
        ghostArea.setAttribute('opacity', gOp);
        ghostLine.setAttribute('opacity', gOp);

        morphRaf = requestAnimationFrame(tick);
      }

      morphRaf = requestAnimationFrame(tick);
    }

    function cancelAuto() {
      if (autoTimer) {
        clearTimeout(autoTimer);
        autoTimer = null;
      }
    }

    radios.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        cancelAuto();
        setFrequency(Number(btn.dataset.f), { duration: 650 });
      });
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          cancelAuto();
          const nxt = radios[(idx + 1) % radios.length];
          nxt.focus();
          setFrequency(Number(nxt.dataset.f), { duration: 650 });
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          cancelAuto();
          const prv = radios[(idx - 1 + radios.length) % radios.length];
          prv.focus();
          setFrequency(Number(prv.dataset.f), { duration: 650 });
        }
      });
    });

    function enter(reducedMotion) {
      leave();
      if (reducedMotion) {
        setFrequency(2, { instant: true });
        return;
      }
      setFrequency(1, { instant: true });
      autoTimer = setTimeout(() => {
        autoTimer = null;
        setFrequency(2, { duration: 1200 });
      }, 3000);
    }

    function leave() {
      cancelAuto();
      if (morphRaf) {
        cancelAnimationFrame(morphRaf);
        morphRaf = null;
      }
    }

    setFrequency(1, { instant: true });
    return { enter, leave, setFrequency };
  }

  /* ==========================================================================
   * SLIDE 6: Beat grid (left) + Cost curve C(t0) = K/t0 + H*t0/2 (right)
   * ========================================================================== */
  function buildSlide6() {
    const beatsHost = document.getElementById('fig-s6-beats');
    const curveHost = document.getElementById('fig-s6-curve');
    const readout = document.getElementById('s6-readout');
    if (!beatsHost || !curveHost) return null;

    const { el, textEl, COLORS, formatFixed, appendFracSVG, easeOutCubic } = Deck.svg;
    const M = Deck.model;
    const ex = root.DECK_DATA.example;
    const base = M.evaluate(ex, [1, 1, 1, 1, 1]); // K=8600, H=174.6, t0*=9.925, C*=1732.95

    // --- Left: 4 beat rows over 6 warehouse cycles ---
    const bW = 510;
    const bH = 440;
    const bx0 = 16;
    const bx1 = 486;
    const bSvg = el('svg', {
      viewBox: `0 0 ${bW} ${bH}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Beat rows showing f equals 2, 1, and 1/3 aligned to six warehouse cycles',
    });

    const rowDefs = [
      { label: 'Warehouse', f: 1, accent: false, beats: [0, 1, 2, 3, 4, 5, 6] },
      { labelPrefix: 'f', labelRest: ' = 2, twice per cycle', f: 2, accent: true, beats: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6] },
      { labelPrefix: 'f', labelRest: ' = 1, every cycle', f: 1, accent: false, beats: [0, 1, 2, 3, 4, 5, 6] },
      { labelPrefix: 'f', frac: '1/3', labelRest: ', every third cycle', f: 1 / 3, accent: true, beats: [0, 3, 6] },
    ];

    const mapCycleX = (c) => bx0 + (c / 6) * (bx1 - bx0);

    // 6-cycle vertical grid
    for (let c = 0; c <= 6; c++) {
      const gx = mapCycleX(c);
      el('line', { x1: gx.toFixed(1), y1: 18, x2: gx.toFixed(1), y2: bH - 36, stroke: COLORS.line, 'stroke-width': 1.5 }, bSvg);
      textEl(String(c), { x: gx.toFixed(1), y: bH - 6, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 28, 'font-variant-numeric': 'tabular-nums' }, bSvg);
    }

    const beatRowsG = el('g', {}, bSvg);
    rowDefs.forEach((r, idx) => {
      const y = 78 + idx * 96;
      const lbl = el('text', { x: bx0, y: y - 22, fill: r.accent ? COLORS.ink : COLORS.soft, 'font-size': 28, 'font-weight': idx === 0 ? 600 : 500 }, beatRowsG);
      if (r.label) {
        lbl.textContent = r.label;
      } else {
        const it = el('tspan', { 'font-style': 'italic' }, lbl);
        it.textContent = r.labelPrefix;
        if (r.frac) {
          const eq = el('tspan', {}, lbl);
          eq.textContent = ' = ';
          appendFracSVG(lbl, r.frac);
          const rest = el('tspan', {}, lbl);
          rest.textContent = r.labelRest;
        } else {
          const rest = el('tspan', {}, lbl);
          rest.textContent = r.labelRest;
        }
      }

      el('line', { x1: bx0, y1: y, x2: bx1, y2: y, stroke: idx === 0 ? COLORS.ink : COLORS.line, 'stroke-width': idx === 0 ? 2 : 1.6 }, beatRowsG);
      for (const b of r.beats) {
        el(
          'circle',
          {
            cx: mapCycleX(b).toFixed(1),
            cy: y,
            r: r.accent ? 6.2 : 5.5,
            fill: r.accent ? COLORS.accent : COLORS.ink,
          },
          beatRowsG
        );
      }
    });

    beatsHost.innerHTML = '';
    beatsHost.appendChild(bSvg);

    // --- Right: Cost curve ---
    const cW = 1080;
    const cH = 668;
    const cxL = 120;
    const cxR = 1045;
    const cyT = 68;
    const cyB = 576;

    const mapX = (t0) => cxL + (t0 / 25) * (cxR - cxL);
    const mapY = (c) => cyB - (c / 4000) * (cyB - cyT);

    const cSvg = el('svg', {
      viewBox: `0 0 ${cW} ${cH}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Ordering, holding, and total cost per day as a function of warehouse interval t0',
    });

    const axesG = el('g', {}, cSvg);
    for (const yv of [0, 1000, 2000, 3000, 4000]) {
      const y = mapY(yv);
      el('line', { x1: cxL, y1: y.toFixed(1), x2: cxR, y2: y.toFixed(1), stroke: yv === 0 ? COLORS.ink : COLORS.line, 'stroke-width': yv === 0 ? 2.2 : 1.2 }, axesG);
      textEl(yv === 0 ? '0' : yv.toLocaleString('en-US'), { x: cxL - 18, y: (y + 9).toFixed(1), 'text-anchor': 'end', fill: COLORS.soft, 'font-size': 28, 'font-variant-numeric': 'tabular-nums' }, axesG);
    }
    for (const xv of [5, 10, 15, 20, 25]) {
      const x = mapX(xv);
      el('line', { x1: x.toFixed(1), y1: cyB, x2: x.toFixed(1), y2: cyB + 8, stroke: COLORS.ink, 'stroke-width': 2 }, axesG);
      textEl(String(xv), { x: x.toFixed(1), y: cyB + 40, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 28, 'font-variant-numeric': 'tabular-nums' }, axesG);
    }
    textEl('Cost per day', { x: 10, y: 28, 'text-anchor': 'start', fill: COLORS.soft, 'font-size': 28 }, axesG);
    textEl('Warehouse interval t₀ (days)', { x: (cxL + cxR) / 2, y: cH - 8, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 28 }, axesG);

    function curvePath(fn, tMin, tMax) {
      let d = '';
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        const t0 = tMin + (i / steps) * (tMax - tMin);
        const v = fn(t0);
        if (v > 4000) continue;
        const cmd = d === '' ? 'M ' : 'L ';
        d += cmd + mapX(t0).toFixed(1) + ' ' + mapY(v).toFixed(1) + ' ';
      }
      return d;
    }

    const ordCurveG = el('g', {}, cSvg);
    el('path', { d: curvePath((t) => base.K / t, 2.15, 25), fill: 'none', stroke: COLORS.ink, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, ordCurveG);
    textEl('Ordering, K / t₀', { x: mapX(3.3).toFixed(1), y: mapY(3050).toFixed(1), fill: COLORS.ink, 'font-size': 28, 'font-weight': 500 }, ordCurveG);

    const holdCurveG = el('g', {}, cSvg);
    el('path', { d: curvePath((t) => (base.H * t) / 2, 0, 25), fill: 'none', stroke: COLORS.mark, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, holdCurveG);
    textEl('Holding, H t₀ / 2', { x: mapX(24.4).toFixed(1), y: (mapY((base.H * 24.4) / 2) + 46).toFixed(1), 'text-anchor': 'end', fill: COLORS.soft, 'font-size': 28, 'font-weight': 500 }, holdCurveG);

    const totCurveG = el('g', {}, cSvg);
    el('path', { d: curvePath((t) => base.K / t + (base.H * t) / 2, 2.35, 25), fill: 'none', stroke: COLORS.ink, 'stroke-width': 4, 'stroke-linecap': 'round' }, totCurveG);
    textEl('Total', { x: mapX(17.5).toFixed(1), y: (mapY(base.K / 17.5 + (base.H * 17.5) / 2) - 22).toFixed(1), 'text-anchor': 'middle', fill: COLORS.ink, 'font-size': 28, 'font-weight': 600 }, totCurveG);

    // Minimum + crossing annotations
    const minG = el('g', {}, cSvg);
    const mx = mapX(base.t0Star);
    const myTot = mapY(base.cost);
    const myHalf = mapY(base.cost / 2);

    el('line', { x1: mx.toFixed(1), y1: myTot.toFixed(1), x2: mx.toFixed(1), y2: cyB, stroke: COLORS.soft, 'stroke-width': 1.8, 'stroke-dasharray': '5 5' }, minG);
    el('circle', { cx: mx.toFixed(1), cy: myTot.toFixed(1), r: 8, fill: COLORS.accent }, minG);
    el('circle', { cx: mx.toFixed(1), cy: myHalf.toFixed(1), r: 6, fill: COLORS.paper, stroke: COLORS.ink, 'stroke-width': 2.4 }, minG);

    textEl('1,732.95 per day', { x: mx.toFixed(1), y: (myTot - 24).toFixed(1), 'text-anchor': 'middle', fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, minG);
    textEl('866.48 each', { x: (mx - 18).toFixed(1), y: (myHalf + 30).toFixed(1), 'text-anchor': 'end', fill: COLORS.soft, 'font-size': 28, 'font-variant-numeric': 'tabular-nums' }, minG);
    textEl('9.925 days', { x: (mx + 14).toFixed(1), y: (cyB - 14).toFixed(1), fill: COLORS.ink, 'font-size': 28, 'font-weight': 600, 'font-variant-numeric': 'tabular-nums' }, minG);

    // Interactive probe crosshair
    const probeG = el('g', { opacity: '0', 'pointer-events': 'none' }, cSvg);
    const probeLine = el('line', { y1: cyT, y2: cyB, stroke: COLORS.accent, 'stroke-width': 1.6, 'stroke-dasharray': '4 4' }, probeG);
    const probeDotTot = el('circle', { r: 6.5, fill: COLORS.accent }, probeG);
    const probeDotOrd = el('circle', { r: 5, fill: COLORS.ink }, probeG);
    const probeDotHold = el('circle', { r: 5, fill: COLORS.mark }, probeG);

    curveHost.innerHTML = '';
    curveHost.appendChild(cSvg);
    curveHost.tabIndex = 0;
    curveHost.setAttribute('aria-label', 'Interactive cost curve: hover or use left and right arrow keys to inspect values');

    let probeT0 = base.t0Star;

    function showProbe(t0Val) {
      const t = Math.max(2.5, Math.min(25, t0Val));
      probeT0 = t;
      const ordV = base.K / t;
      const holdV = (base.H * t) / 2;
      const totV = ordV + holdV;
      const px = mapX(t);
      probeLine.setAttribute('x1', px.toFixed(1));
      probeLine.setAttribute('x2', px.toFixed(1));
      probeDotTot.setAttribute('cx', px.toFixed(1));
      probeDotTot.setAttribute('cy', mapY(Math.min(4000, totV)).toFixed(1));
      probeDotOrd.setAttribute('cx', px.toFixed(1));
      probeDotOrd.setAttribute('cy', mapY(Math.min(4000, ordV)).toFixed(1));
      probeDotHold.setAttribute('cx', px.toFixed(1));
      probeDotHold.setAttribute('cy', mapY(Math.min(4000, holdV)).toFixed(1));
      probeG.setAttribute('opacity', '1');
      if (readout) {
        readout.textContent = `t₀ = ${t.toFixed(2)} d · Ordering ${formatFixed(ordV, 1)} · Holding ${formatFixed(holdV, 1)} · Total ${formatFixed(totV, 1)}`;
      }
    }

    function hideProbe() {
      probeG.setAttribute('opacity', '0');
      if (readout) readout.textContent = '';
    }

    cSvg.addEventListener('mousemove', (e) => {
      const rect = cSvg.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * cW;
      if (sx < cxL || sx > cxR) return hideProbe();
      const t0Val = ((sx - cxL) / (cxR - cxL)) * 25;
      showProbe(t0Val);
    });
    cSvg.addEventListener('mouseleave', () => {
      if (document.activeElement !== curveHost) hideProbe();
    });
    curveHost.addEventListener('focus', () => showProbe(probeT0));
    curveHost.addEventListener('blur', hideProbe);
    curveHost.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') {
        e.stopPropagation();
        e.preventDefault();
        showProbe(probeT0 + 0.5);
      } else if (e.key === 'ArrowLeft') {
        e.stopPropagation();
        e.preventDefault();
        showProbe(probeT0 - 0.5);
      }
    });

    let rafId = null;
    let active = false;

    function setAllOpacity(v) {
      [beatRowsG, axesG, ordCurveG, holdCurveG, totCurveG, minG].forEach((g) => g.setAttribute('opacity', String(v)));
    }

    function enter(reducedMotion) {
      leave();
      active = true;
      hideProbe();
      if (reducedMotion) {
        setAllOpacity(1);
        return;
      }
      const tStart = performance.now();
      const stages = [
        [beatRowsG, 0, 500],
        [axesG, 350, 450],
        [ordCurveG, 750, 450],
        [holdCurveG, 1100, 450],
        [totCurveG, 1450, 450],
        [minG, 1850, 500],
      ];
      function tick(now) {
        if (!active) return;
        const elap = now - tStart;
        let done = true;
        for (const [g, dly, dur] of stages) {
          const p = easeOutCubic((elap - dly) / dur);
          g.setAttribute('opacity', p.toFixed(3));
          if (elap < dly + dur) done = false;
        }
        if (!done) rafId = requestAnimationFrame(tick);
        else rafId = null;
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

    setAllOpacity(1);
    return { enter, leave, showProbe };
  }

  /* ==========================================================================
   * SLIDE 7: Guided walk of the 14-trial heuristic
   * ========================================================================== */
  function buildSlide7() {
    const host = document.getElementById('fig-s7');
    const marksHost = document.getElementById('s7-marks');
    const elCost = document.getElementById('s7-cost');
    const elT0 = document.getElementById('s7-t0');
    const elStatus = document.getElementById('s7-status');
    const stepNodes = Array.from(document.querySelectorAll('#s7-steps .s7-step'));
    const btnPrev = document.getElementById('s7-prev');
    const btnPlay = document.getElementById('s7-play');
    const btnNext = document.getElementById('s7-next');
    if (!host || !marksHost) return null;

    const { el, textEl, COLORS, formatFixed, appendFracSVG } = Deck.svg;
    const M = Deck.model;
    const ex = root.DECK_DATA.example;
    const startState = ex.start;
    const trials = ex.trials; // 14 trials

    // Precompute settled policy after each index (0 = start, 1..14 = after trial k, 15 = final stop)
    const settledAfter = [];
    let lastKept = {
      f: startState.f.slice(),
      t0: startState.t0,
      cost: startState.cost,
      ratios: startState.ratios.slice(),
    };
    settledAfter[0] = { ...lastKept, step: 0, status: 'Start', statusKind: '' };

    for (let i = 0; i < trials.length; i++) {
      const tr = trials[i];
      if (tr.kept) {
        const nextRatios = i + 1 < trials.length ? trials[i + 1].ratios.slice() : trials[trials.length - 1].ratios.slice();
        lastKept = {
          f: tr.f.slice(),
          t0: tr.t0,
          cost: tr.cost,
          ratios: nextRatios,
        };
      }
      settledAfter[i + 1] = {
        ...lastKept,
        step: tr.step,
        trial: tr,
        status: `Trial ${tr.no}, ${tr.kept ? 'kept' : 'rejected'}`,
        statusKind: tr.kept ? 'is-kept' : 'is-rej',
      };
    }

    // Build SVG score sheet
    const W = 980;
    const H = 560;
    const rowY = [108, 192, 276, 360, 444];
    const sawX0 = 152;
    const sawX1 = 440;
    const sawH = 44;
    const axX0 = 492;
    const axX1 = 955;
    const logMin = Math.log10(0.1);
    const logMax = Math.log10(20);
    const mapRatioX = (r) => {
      const clamped = Math.max(0.1, Math.min(20, r));
      return axX0 + ((Math.log10(clamped) - logMin) / (logMax - logMin)) * (axX1 - axX0);
    };

    const svg = el('svg', {
      viewBox: `0 0 ${W} ${H}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': 'Five retailer rows with frequency, 42-day stock strip, and cost-balance ratio on a logarithmic axis',
    });

    // Band 0.4 .. 1.2 ("Step 1 leaves these alone")
    const bx0 = mapRatioX(0.4);
    const bx1 = mapRatioX(1.2);
    el('rect', { x: bx0.toFixed(1), y: 58, width: (bx1 - bx0).toFixed(1), height: 422, fill: COLORS.inset, rx: 4 }, svg);
    textEl('Step 1 leaves these alone', { x: ((bx0 + bx1) / 2).toFixed(1), y: 42, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 28 }, svg);

    // Line at r = 1 ("balanced")
    const xOne = mapRatioX(1);
    el('line', { x1: xOne.toFixed(1), y1: 58, x2: xOne.toFixed(1), y2: 480, stroke: COLORS.soft, 'stroke-width': 1.8, 'stroke-dasharray': '5 5' }, svg);
    textEl('balanced', { x: (xOne + 8).toFixed(1), y: 472, fill: COLORS.soft, 'font-size': 28 }, svg);

    // Column headers
    textEl('42 days', { x: (sawX0 + sawX1) / 2, y: 42, 'text-anchor': 'middle', fill: COLORS.soft, 'font-size': 28 }, svg);

    // Ratio x-axis ticks (1 and 1.2 offset cleanly on either side so they never touch)
    el('line', { x1: axX0, y1: 480, x2: axX1, y2: 480, stroke: COLORS.ink, 'stroke-width': 2 }, svg);
    for (const tk of [0.1, 0.4, 1, 1.2, 10]) {
      const tx = mapRatioX(tk);
      el('line', { x1: tx.toFixed(1), y1: 480, x2: tx.toFixed(1), y2: 488, stroke: COLORS.ink, 'stroke-width': 2 }, svg);
      const anchor = tk === 1 ? 'end' : tk === 1.2 ? 'start' : 'middle';
      const xLbl = tk === 1 ? tx - 4 : tk === 1.2 ? tx + 6 : tx;
      textEl(String(tk), { x: xLbl.toFixed(1), y: 516, 'text-anchor': anchor, fill: COLORS.soft, 'font-size': 28, 'font-variant-numeric': 'tabular-nums' }, svg);
    }
    textEl('order more often', { x: axX0, y: 552, 'text-anchor': 'start', fill: COLORS.soft, 'font-size': 28 }, svg);
    textEl('order less often', { x: axX1, y: 552, 'text-anchor': 'end', fill: COLORS.soft, 'font-size': 28 }, svg);

    // Five retailer rows
    const rows = [];
    for (let j = 0; j < 5; j++) {
      const y = rowY[j];
      const lbl = textEl('R' + (j + 1), { x: 8, y: y + 8, fill: COLORS.ink, 'font-size': 28, 'font-weight': 600 }, svg);
      const freqTxt = el('text', { x: 118, y: y + 8, 'text-anchor': 'end', fill: COLORS.ink, 'font-size': 30, 'font-weight': 600 }, svg);

      // Sawtooth baseline + path
      el('line', { x1: sawX0, y1: y + 18, x2: sawX1, y2: y + 18, stroke: COLORS.line, 'stroke-width': 1.4 }, svg);
      const sawArea = el('path', { fill: 'rgba(28,28,30,0.06)' }, svg);
      const sawPath = el('path', { fill: 'none', stroke: COLORS.ink, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, svg);

      // Ratio track + animated dot
      el('line', { x1: axX0, y1: y, x2: axX1, y2: y, stroke: COLORS.line, 'stroke-width': 1.4 }, svg);
      const dot = el('circle', { cx: mapRatioX(startState.ratios[j]).toFixed(1), cy: y, r: 8.5, fill: COLORS.ink }, svg);
      dot.style.transition = 'cx 420ms cubic-bezier(.22,1,.36,1), fill 220ms ease';

      rows.push({ j, y, lbl, freqTxt, sawArea, sawPath, dot });
    }

    host.innerHTML = '';
    host.appendChild(svg);

    function drawSawtoothStrip(row, dj, t0Val, fStr, highlight) {
      const fj = M.parseFreq(fStr);
      const tj = t0Val / fj;
      const s = M.retailerSawtooth(dj, tj, 42);
      const baseY = row.y + 18;
      let dLine = '';
      let dArea = `M ${sawX0} ${baseY}`;
      for (let i = 0; i < s.points.length; i++) {
        const px = sawX0 + (s.points[i][0] / 42) * (sawX1 - sawX0);
        const py = baseY - (s.points[i][1] / s.peak) * sawH;
        dLine += (i === 0 ? 'M ' : 'L ') + px.toFixed(1) + ' ' + py.toFixed(1) + ' ';
        dArea += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      dArea += ` L ${sawX1} ${baseY} Z`;
      row.sawPath.setAttribute('d', dLine);
      row.sawPath.setAttribute('stroke', highlight ? COLORS.accent : COLORS.ink);
      row.sawPath.setAttribute('stroke-width', highlight ? '2.8' : '2.2');
      row.sawArea.setAttribute('d', dArea);
      row.sawArea.setAttribute('fill', highlight ? 'rgba(31,75,255,0.14)' : 'rgba(28,28,30,0.06)');
    }

    function setStepHighlight(stepNum) {
      stepNodes.forEach((n) => n.classList.toggle('active', Number(n.dataset.step) === stepNum));
    }

    function renderSnapshot(policy, opts) {
      const o = opts || {};
      const changedSet = new Set(o.changed || []);
      const showRatios = o.ratios || policy.ratios;

      rows.forEach((row, j) => {
        const isChg = changedSet.has(j + 1);
        row.freqTxt.innerHTML = '';
        appendFracSVG(row.freqTxt, policy.f[j]);
        row.freqTxt.setAttribute('fill', isChg ? COLORS.accent : COLORS.ink);
        row.lbl.setAttribute('fill', isChg ? COLORS.accent : COLORS.ink);
        drawSawtoothStrip(row, ex.d[j], policy.t0, policy.f[j], isChg);
        row.dot.setAttribute('cx', mapRatioX(showRatios[j]).toFixed(1));
        row.dot.setAttribute('fill', isChg ? COLORS.accent : COLORS.ink);
      });

      elCost.textContent = formatFixed(policy.cost, 2);
      elCost.classList.toggle('is-kept', Boolean(o.accentCost));
      elT0.textContent = `t₀ = ${policy.t0.toFixed(3)} days`;
      elStatus.textContent = o.status || '';
      elStatus.className = 's7-status ' + (o.statusKind || '');
      setStepHighlight(o.step !== undefined ? o.step : 0);
    }

    // Build timeline marks: 0 (Start) + 1..14 (Trials)
    const markButtons = [];
    for (let idx = 0; idx <= trials.length; idx++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const kind = idx === 0 ? 'kind-start' : trials[idx - 1].kept ? 'kind-kept' : 'kind-rej';
      btn.className = 's7-mark-btn ' + kind;
      btn.setAttribute(
        'aria-label',
        idx === 0
          ? 'Start, order together'
          : `Trial ${idx}, ${trials[idx - 1].kept ? 'kept' : 'rejected'}`
      );
      btn.title = btn.getAttribute('aria-label');
      const dot = document.createElement('span');
      dot.className = 's7-mark-dot';
      btn.appendChild(dot);
      btn.addEventListener('click', () => {
        pause();
        jumpTo(idx, { animateTrial: idx > 0 });
      });
      marksHost.appendChild(btn);
      markButtons.push(btn);
    }

    let currentIdx = 0; // 0..14 (14 settles into Step 3 final state)
    let playing = false;
    let stepTimer = null;
    let phaseTimer = null;

    function clearTimers() {
      if (stepTimer) { clearTimeout(stepTimer); stepTimer = null; }
      if (phaseTimer) { clearTimeout(phaseTimer); phaseTimer = null; }
    }

    function updateMarkHighlight(idx) {
      markButtons.forEach((b, i) => {
        if (i === idx) b.setAttribute('aria-current', 'true');
        else b.removeAttribute('aria-current');
      });
    }

    function showFinalStop() {
      const fin = settledAfter[14];
      renderSnapshot(fin, {
        changed: [],
        ratios: trials[13].ratios,
        step: 3,
        status: 'No suggested change helps',
        statusKind: 'is-kept',
        accentCost: true,
      });
      updateMarkHighlight(14);
    }

    function jumpTo(idx, opts) {
      const o = opts || {};
      clearTimers();
      currentIdx = Math.max(0, Math.min(14, idx));
      updateMarkHighlight(currentIdx);

      if (currentIdx === 0) {
        renderSnapshot(settledAfter[0], {
          changed: [],
          ratios: startState.ratios,
          step: 0,
          status: 'Start',
          statusKind: '',
        });
        return;
      }

      const tr = trials[currentIdx - 1];
      const settled = settledAfter[currentIdx];

      if (!o.animateTrial) {
        if (currentIdx === 14 && o.finalStop) {
          showFinalStop();
        } else {
          renderSnapshot(settled, {
            changed: tr.kept ? tr.changed : [],
            ratios: settled.ratios,
            step: tr.step,
            status: settled.status,
            statusKind: settled.statusKind,
            accentCost: tr.kept,
          });
        }
        return;
      }

      // Phase A: show candidate policy being tried in cobalt
      const tryMs = o.tryMs || 700;
      renderSnapshot(
        { f: tr.f, t0: tr.t0, cost: tr.cost, ratios: tr.ratios },
        {
          changed: tr.changed,
          ratios: tr.ratios,
          step: tr.step,
          status: `Trial ${tr.no}, ${tr.kept ? 'kept' : 'rejected'}`,
          statusKind: tr.kept ? 'is-kept' : 'is-rej',
          accentCost: tr.kept,
        }
      );

      // Phase B: settle (keep or revert back to previous policy)
      phaseTimer = setTimeout(() => {
        phaseTimer = null;
        renderSnapshot(settled, {
          changed: tr.kept ? tr.changed : [],
          ratios: settled.ratios,
          step: tr.step,
          status: settled.status,
          statusKind: settled.statusKind,
          accentCost: tr.kept,
        });
      }, tryMs);
    }

    function scheduleNextAuto() {
      if (!playing) return;
      if (currentIdx === 0) {
        stepTimer = setTimeout(() => {
          stepTimer = null;
          if (!playing) return;
          jumpTo(1, { animateTrial: true, tryMs: 1050 });
          scheduleNextAuto();
        }, 13000);
      } else if (currentIdx < 14) {
        const dur = currentIdx <= 5 ? 2600 : 1500;
        const nextIdx = currentIdx + 1;
        const nextTryMs = nextIdx <= 5 ? 1050 : 620;
        stepTimer = setTimeout(() => {
          stepTimer = null;
          if (!playing) return;
          jumpTo(nextIdx, { animateTrial: true, tryMs: nextTryMs });
          scheduleNextAuto();
        }, dur);
      } else {
        // After trial 14 settles, show Step 3 stop state and stop playback
        stepTimer = setTimeout(() => {
          stepTimer = null;
          showFinalStop();
          playing = false;
          if (btnPlay) btnPlay.textContent = 'Play';
        }, 1500);
      }
    }

    function play() {
      if (playing) return;
      playing = true;
      if (btnPlay) btnPlay.textContent = 'Pause';
      if (currentIdx >= 14) {
        jumpTo(0, { animateTrial: false });
      }
      scheduleNextAuto();
    }

    function pause() {
      playing = false;
      clearTimers();
      if (btnPlay) btnPlay.textContent = 'Play';
    }

    function togglePlay() {
      if (playing) pause();
      else play();
    }

    if (btnPrev) {
      btnPrev.addEventListener('click', () => {
        pause();
        jumpTo(Math.max(0, currentIdx - 1), { animateTrial: false });
      });
    }
    if (btnNext) {
      btnNext.addEventListener('click', () => {
        pause();
        if (currentIdx === 14) showFinalStop();
        else jumpTo(currentIdx + 1, { animateTrial: true, tryMs: 550 });
      });
    }
    if (btnPlay) {
      btnPlay.addEventListener('click', togglePlay);
    }

    // Click or Enter on figure toggles pause/resume
    host.addEventListener('click', togglePlay);
    host.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        togglePlay();
      }
    });

    function enter(reducedMotion) {
      pause();
      if (reducedMotion) {
        currentIdx = 14;
        showFinalStop();
        return;
      }
      jumpTo(0, { animateTrial: false });
      play();
    }

    function leave() {
      pause();
    }

    jumpTo(0, { animateTrial: false });
    return { enter, leave, jumpTo, showFinalStop, togglePlay, currentIndex: () => currentIdx };
  }

  Deck.ch12 = { buildSlide3, buildSlide4, buildSlide6, buildSlide7 };
})(window);
