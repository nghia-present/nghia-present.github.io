/* Shared SVG helpers and the signature Replenishment Score drawing
 * (used on Slides 1, 2, 5, 13, and 15).
 * Attaches to window.Deck.svg and window.Deck.score.
 */
(function (root) {
  'use strict';

  const Deck = (root.Deck = root.Deck || {});
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const COLORS = {
    paper: '#F7F6F2',
    inset: '#EDEBE4',
    line: '#D9D8D2',
    ink: '#1C1C1E',
    soft: '#55565A',
    mark: '#8A8A86',
    accent: '#1F4BFF',
    accentNight: '#8FA8FF',
    night: '#141416',
    white: '#FFFFFF',
  };

  function el(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function textEl(str, attrs, parent) {
    const node = el('text', attrs, parent);
    node.textContent = str;
    return node;
  }

  function ensureHatchPattern(defs, id, strokeColor, bgColor) {
    const pat = el(
      'pattern',
      {
        id,
        width: 12,
        height: 12,
        patternUnits: 'userSpaceOnUse',
        patternTransform: 'rotate(45)',
      },
      defs
    );
    if (bgColor) {
      el('rect', { width: 12, height: 12, fill: bgColor }, pat);
    }
    el(
      'line',
      {
        x1: 0,
        y1: 0,
        x2: 0,
        y2: 12,
        stroke: strokeColor || COLORS.soft,
        'stroke-width': 2.2,
      },
      pat
    );
    return pat;
  }

  function formatInt(n) {
    return Math.round(n).toLocaleString('en-US');
  }

  function formatFixed(n, digits) {
    return Number(n).toLocaleString('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }

  function fracHTML(fj) {
    const p = Deck.model.freqParts(fj);
    if (!p.isFraction) return String(p.num);
    return (
      '<span class="frac"><span class="frac-sup">' +
      p.num +
      '</span><span class="frac-slash">/</span><span class="frac-sub">' +
      p.den +
      '</span></span>'
    );
  }

  function appendFracSVG(textNode, fj) {
    const p = Deck.model.freqParts(fj);
    if (!p.isFraction) {
      textNode.textContent = String(p.num);
      return;
    }
    const sup = el('tspan', { dy: '-0.24em', 'font-size': '0.82em' }, textNode);
    sup.textContent = String(p.num);
    const sl = el('tspan', { dy: '0.24em', dx: '-0.04em', 'font-size': '0.9em', opacity: '0.65' }, textNode);
    sl.textContent = '/';
    const sub = el('tspan', { dy: '0.16em', dx: '-0.04em', 'font-size': '0.82em' }, textNode);
    sub.textContent = String(p.den);
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  }

  function easeOutExpoish(t) {
    const x = Math.max(0, Math.min(1, t));
    return 1 - Math.pow(1 - x, 3.2);
  }

  Deck.svg = {
    SVG_NS,
    COLORS,
    el,
    textEl,
    ensureHatchPattern,
    formatInt,
    formatFixed,
    fracHTML,
    appendFracSVG,
    easeOutCubic,
    easeOutExpoish,
  };

  /* --------------------------------------------------------------------------
   * Unified Replenishment Score renderer
   * opts:
   *   inst: example instance
   *   t0: number | null (null => independent EOQ intervals)
   *   f: (number|string)[] (or intervals[] when t0 === null)
   *   days: number
   *   theme: 'paper' | 'cobalt'
   *   height: viewBox height (default 460)
   *   xStart, xEnd: plot span inside 1920 width
   *   showWarehouseGrid: boolean
   *   showDayMarks: number[] | null (e.g. [0, 35, 70])
   *   rightLabels: string[] | null (e.g. Slide 13 calendar intervals)
   *   leftLabels: string[] | null
   *   playhead: boolean (Slides 1 & 15)
   *   highlightDayZero: boolean (Slide 2)
   *   quietRows: boolean (Slide 13 extra airy styling)
   * -------------------------------------------------------------------------- */
  function createScore(container, opts) {
    const W = 1920;
    const H = opts.height || 460;
    const x0 = opts.xStart !== undefined ? opts.xStart : 0;
    const x1 = opts.xEnd !== undefined ? opts.xEnd : W;
    const padTop = opts.padTop !== undefined ? opts.padTop : 36;
    const padBot = opts.padBot !== undefined ? opts.padBot : opts.showDayMarks ? 54 : 26;
    const isCobalt = opts.theme === 'cobalt';
    const data = Deck.model.scoreData(opts.inst, opts.t0, opts.f, opts.days);

    const svg = el('svg', {
      viewBox: `0 0 ${W} ${H}`,
      width: '100%',
      height: '100%',
      preserveAspectRatio: 'xMidYMid meet',
      role: 'img',
      'aria-label': opts.ariaLabel || 'Replenishment score showing inventory cycles over time',
    });

    const defs = el('defs', {}, svg);
    const clipId = 'score-clip-' + Math.random().toString(36).slice(2, 9);
    const clip = el('clipPath', { id: clipId }, defs);
    const clipRect = el('rect', { x: 0, y: 0, width: W, height: H }, clip);

    const strokeMain = isCobalt ? COLORS.white : COLORS.ink;
    const strokeSub = isCobalt ? 'rgba(255,255,255,0.34)' : COLORS.line;
    const fillSaw = isCobalt ? 'rgba(255,255,255,0.14)' : opts.quietRows ? 'rgba(28,28,30,0.035)' : 'rgba(28,28,30,0.055)';
    const fillWh = isCobalt ? 'rgba(255,255,255,0.22)' : 'rgba(31,75,255,0.12)';
    const beatFill = isCobalt ? COLORS.white : COLORS.ink;
    const labelColor = isCobalt ? 'rgba(255,255,255,0.85)' : COLORS.soft;

    const mapX = (t) => x0 + (t / opts.days) * (x1 - x0);

    const nRows = data.rows.length; // 6: Warehouse + 5 retailers
    const availH = H - padTop - padBot;
    const rowStep = availH / nRows;
    const sawH = Math.min(rowStep * 0.62, opts.quietRows ? 36 : 44);

    // Layer 1: Vertical grid (warehouse cycles or day marks)
    const gridLayer = el('g', { class: 'score-grid' }, svg);

    if (opts.showWarehouseGrid && opts.t0) {
      const whBeats = data.rows[0].beats;
      for (const bt of whBeats) {
        const gx = mapX(bt);
        el(
          'line',
          {
            x1: gx.toFixed(1),
            y1: (padTop - 8).toFixed(1),
            x2: gx.toFixed(1),
            y2: (H - padBot + 4).toFixed(1),
            stroke: isCobalt ? 'rgba(255,255,255,0.22)' : COLORS.line,
            'stroke-width': 1.4,
          },
          gridLayer
        );
      }
    }

    if (opts.highlightDayZero) {
      const gx = mapX(0);
      el(
        'line',
        {
          x1: gx.toFixed(1),
          y1: (padTop - 8).toFixed(1),
          x2: gx.toFixed(1),
          y2: (H - padBot + 4).toFixed(1),
          stroke: COLORS.mark,
          'stroke-width': 1.6,
          'stroke-dasharray': '5 6',
        },
        gridLayer
      );
      textEl(
        'Day 0',
        {
          x: (gx + 8).toFixed(1),
          y: (padTop - 12).toFixed(1),
          fill: COLORS.soft,
          'font-size': 26,
          'font-weight': 500,
        },
        gridLayer
      );
    }

    if (opts.showDayMarks) {
      for (const d of opts.showDayMarks) {
        const gx = mapX(d);
        el(
          'line',
          {
            x1: gx.toFixed(1),
            y1: (padTop - 6).toFixed(1),
            x2: gx.toFixed(1),
            y2: (H - padBot + 8).toFixed(1),
            stroke: COLORS.line,
            'stroke-width': 1.6,
          },
          gridLayer
        );
        textEl(
          d === opts.showDayMarks[opts.showDayMarks.length - 1] ? `Day ${d}` : String(d),
          {
            x: gx.toFixed(1),
            y: (H - 12).toFixed(1),
            fill: COLORS.soft,
            'font-size': 26,
            'text-anchor': d === 0 ? 'start' : 'middle',
            'font-variant-numeric': 'tabular-nums',
          },
          gridLayer
        );
      }
    }

    // Layer 2: Staves (clipped during draw-in animation)
    const contentLayer = el('g', { 'clip-path': `url(#${clipId})` }, svg);
    const beatNodes = [];

    data.rows.forEach((row, rIdx) => {
      const baseY = padTop + (rIdx + 1) * rowStep - rowStep * 0.16;
      const isWh = row.role === 'warehouse';

      // Baseline hairline
      el(
        'line',
        {
          x1: x0.toFixed(1),
          y1: baseY.toFixed(1),
          x2: x1.toFixed(1),
          y2: baseY.toFixed(1),
          stroke: isWh && row.beats.length === 0 ? COLORS.mark : strokeSub,
          'stroke-width': isWh ? 1.6 : 1.2,
          'stroke-dasharray': isWh && row.beats.length === 0 ? '7 9' : null,
        },
        contentLayer
      );

      // Sawtooth / Warehouse stepped stock
      if (row.peak > 0 && row.points.length > 1) {
        let dLine = '';
        let dArea = `M ${mapX(row.points[0][0]).toFixed(1)} ${baseY.toFixed(1)}`;
        for (let i = 0; i < row.points.length; i++) {
          const px = mapX(row.points[i][0]);
          const py = baseY - (row.points[i][1] / row.peak) * sawH;
          dLine += (i === 0 ? 'M ' : 'L ') + px.toFixed(1) + ' ' + py.toFixed(1) + ' ';
          dArea += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
        }
        const lastX = mapX(row.points[row.points.length - 1][0]);
        dArea += ` L ${lastX.toFixed(1)} ${baseY.toFixed(1)} Z`;

        el('path', { d: dArea, fill: isWh ? fillWh : fillSaw }, contentLayer);
        el(
          'path',
          {
            d: dLine,
            fill: 'none',
            stroke: strokeMain,
            'stroke-width': isWh ? 2.6 : opts.quietRows ? 2.1 : 2.3,
            'stroke-linejoin': 'round',
            'stroke-linecap': 'round',
          },
          contentLayer
        );
      } else if (isWh && row.beats.length > 0) {
        // Warehouse beats when no retailer has f_j > 1 (vertical order ticks + dots)
        for (const bt of row.beats) {
          const bx = mapX(bt);
          el(
            'line',
            {
              x1: bx.toFixed(1),
              y1: (baseY - sawH * 0.52).toFixed(1),
              x2: bx.toFixed(1),
              y2: baseY.toFixed(1),
              stroke: strokeMain,
              'stroke-width': 2.2,
              'stroke-linecap': 'round',
            },
            contentLayer
          );
        }
      }

      // Beat markers
      for (const bt of row.beats) {
        const bx = mapX(bt);
        const by = isWh && row.peak === 0 ? baseY - sawH * 0.52 : row.peak > 0 ? baseY - sawH : baseY;
        const isCycleMatch =
          opts.quietRows && (Math.abs(bt) < 1e-6 || Math.abs(bt - 35) < 1e-6 || Math.abs(bt - 70) < 1e-6);
        const rBase = isCycleMatch ? 5.2 : 4.2;
        const circle = el(
          'circle',
          {
            cx: bx.toFixed(1),
            cy: by.toFixed(1),
            r: rBase,
            fill: isCycleMatch ? COLORS.accent : beatFill,
          },
          contentLayer
        );
        beatNodes.push({
          node: circle,
          x: bx,
          y: by,
          t: bt,
          baseFill: isCycleMatch ? COLORS.accent : beatFill,
          rBase,
        });
      }
    });

    // Layer 3: Labels (unclipped so text is crisp immediately)
    const labelLayer = el('g', { class: 'score-labels' }, svg);
    data.rows.forEach((row, rIdx) => {
      const baseY = padTop + (rIdx + 1) * rowStep - rowStep * 0.16;
      if (opts.leftLabels && opts.leftLabels[rIdx]) {
        textEl(
          opts.leftLabels[rIdx],
          {
            x: (x0 - 20).toFixed(1),
            y: (baseY - 4).toFixed(1),
            fill: labelColor,
            'font-size': 26,
            'font-weight': rIdx === 0 ? 600 : 400,
            'text-anchor': 'end',
          },
          labelLayer
        );
      }
      if (opts.rightLabels && opts.rightLabels[rIdx]) {
        textEl(
          opts.rightLabels[rIdx],
          {
            x: (x1 + 32).toFixed(1),
            y: (baseY - 4).toFixed(1),
            fill: rIdx === 0 ? COLORS.ink : COLORS.soft,
            'font-size': 26,
            'font-weight': rIdx === 0 ? 600 : 400,
            'text-anchor': 'start',
            'font-variant-numeric': 'tabular-nums',
          },
          labelLayer
        );
      }
    });

    // Layer 4: Playhead (only for Slides 1 and 15)
    let playheadLine = null;
    let playheadGlowLayer = null;
    if (opts.playhead) {
      playheadGlowLayer = el('g', {}, svg);
      playheadLine = el(
        'line',
        {
          x1: x0,
          y1: padTop - 10,
          x2: x0,
          y2: H - padBot + 8,
          stroke: COLORS.accent,
          'stroke-width': 2.2,
          opacity: 0,
        },
        svg
      );
    }

    container.innerHTML = '';
    container.appendChild(svg);

    // Animation controller (always stops cleanly on leave())
    let rafId = null;
    let active = false;

    function resetBeatsToRest() {
      for (const b of beatNodes) {
        // At rest on playhead slides, subtly accent the anchor beats (day 0 and day 37.61)
        const isAnchor = opts.playhead && (Math.abs(b.t) < 0.05 || Math.abs(b.t - 37.613) < 0.25);
        b.node.setAttribute('fill', isAnchor ? COLORS.accent : b.baseFill);
        b.node.setAttribute('r', isAnchor ? '5.4' : String(b.rBase));
      }
      if (playheadLine) playheadLine.setAttribute('opacity', '0');
      if (playheadGlowLayer) playheadGlowLayer.innerHTML = '';
    }

    function enter(reducedMotion) {
      stop();
      active = true;

      if (reducedMotion) {
        clipRect.setAttribute('width', String(W));
        resetBeatsToRest();
        return;
      }

      const drawDuration = opts.drawMs || 1950;
      const playSweepMs = opts.playSweepMs || 16000;
      const startTime = performance.now();
      let phase = 'draw';
      let sweepStart = 0;

      clipRect.setAttribute('width', '0');
      for (const b of beatNodes) {
        b.node.setAttribute('fill', b.baseFill);
        b.node.setAttribute('r', String(b.rBase));
      }
      if (playheadLine) playheadLine.setAttribute('opacity', '0');

      function tick(now) {
        if (!active) return;

        if (phase === 'draw') {
          const p = Math.min(1, (now - startTime) / drawDuration);
          const eased = easeOutExpoish(p);
          clipRect.setAttribute('width', (W * eased).toFixed(1));
          if (p >= 1) {
            clipRect.setAttribute('width', String(W));
            if (opts.playhead) {
              phase = 'play';
              sweepStart = now;
              playheadLine.setAttribute('opacity', '0.78');
            } else {
              rafId = null;
              return;
            }
          }
        } else if (phase === 'play' && opts.playhead) {
          const u = ((now - sweepStart) % playSweepMs) / playSweepMs;
          const px = x0 + u * (x1 - x0);
          playheadLine.setAttribute('x1', px.toFixed(1));
          playheadLine.setAttribute('x2', px.toFixed(1));

          // Illuminate beats as playhead passes them (trail window ~ 75px behind, 18px ahead)
          for (const b of beatNodes) {
            const dist = px - b.x;
            if (dist >= -18 && dist <= 95) {
              const strength = dist < 0 ? 1 + dist / 18 : 1 - dist / 95;
              b.node.setAttribute('fill', COLORS.accent);
              b.node.setAttribute('r', (b.rBase + 2.8 * strength).toFixed(2));
            } else {
              b.node.setAttribute('fill', b.baseFill);
              b.node.setAttribute('r', String(b.rBase));
            }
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

    // Initial static render at rest
    resetBeatsToRest();

    return { enter, leave: stop, stop };
  }

  Deck.score = { createScore };
})(window);
