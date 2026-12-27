/* Pure cost-model functions for the One-Warehouse N-Retailer (OWR) problem.
 * No DOM access. Attaches to window.Deck.model (or globalThis.Deck.model).
 */
(function (root) {
  'use strict';

  const Deck = (root.Deck = root.Deck || {});

  function parseFreq(value) {
    if (typeof value === 'number') return value;
    const s = String(value).trim();
    const slash = s.indexOf('/');
    if (slash >= 0) {
      return Number(s.slice(0, slash)) / Number(s.slice(slash + 1));
    }
    return Number(s);
  }

  function parseFreqs(f) {
    return f.map(parseFreq);
  }

  function formatFreq(fj) {
    const x = parseFreq(fj);
    if (x >= 1 - 1e-12) return String(Math.round(x));
    return '1/' + Math.round(1 / x);
  }

  function freqParts(fj) {
    const x = parseFreq(fj);
    if (x >= 1 - 1e-12) {
      return { num: Math.round(x), den: 1, isFraction: false, text: String(Math.round(x)) };
    }
    const den = Math.round(1 / x);
    return { num: 1, den, isFraction: true, text: '1/' + den };
  }

  function K(inst, f) {
    const fa = parseFreqs(f);
    let sum = inst.k0;
    for (let j = 0; j < fa.length; j++) {
      sum += fa[j] * inst.k[j];
    }
    return sum;
  }

  function H(inst, f) {
    const fa = parseFreqs(f);
    let retailers = 0;
    let warehouse = 0;
    for (let j = 0; j < fa.length; j++) {
      const fj = fa[j];
      retailers += (inst.h[j] * inst.d[j]) / fj;
      if (fj > 1 + 1e-12) {
        warehouse += (1 - 1 / fj) * inst.d[j];
      }
    }
    return retailers + inst.h0 * warehouse;
  }

  function bestT0(inst, f) {
    return Math.sqrt((2 * K(inst, f)) / H(inst, f));
  }

  function totalCost(inst, f) {
    return Math.sqrt(2 * K(inst, f) * H(inst, f));
  }

  function costAt(inst, f, t0) {
    return K(inst, f) / t0 + (H(inst, f) * t0) / 2;
  }

  function ratios(inst, f) {
    const fa = parseFreqs(f);
    const kv = K(inst, fa);
    const hv = H(inst, fa);
    return fa.map((fj, j) => (fj * fj * inst.k[j] * hv) / (inst.h[j] * inst.d[j] * kv));
  }

  function ratiosAt(inst, f, t0) {
    const fa = parseFreqs(f);
    return fa.map((fj, j) => {
      const ord = (fj * inst.k[j]) / t0;
      const hold = (inst.h[j] * inst.d[j] * t0) / (2 * fj);
      return ord / hold;
    });
  }

  function orderingPerDay(inst, f, t0) {
    const fa = parseFreqs(f);
    const out = [inst.k0 / t0];
    for (let j = 0; j < fa.length; j++) {
      out.push((fa[j] * inst.k[j]) / t0);
    }
    return out;
  }

  function holdingPerDay(inst, f, t0) {
    const fa = parseFreqs(f);
    return fa.map((fj, j) => (inst.h[j] * inst.d[j] * t0) / (2 * fj));
  }

  function warehouseHoldingByRetailer(inst, f, t0) {
    const fa = parseFreqs(f);
    return fa.map((fj, j) =>
      fj > 1 + 1e-12 ? (inst.h0 * (1 - 1 / fj) * inst.d[j] * t0) / 2 : 0
    );
  }

  function warehouseHoldingPerDay(inst, f, t0) {
    return warehouseHoldingByRetailer(inst, f, t0).reduce((a, b) => a + b, 0);
  }

  function avgStockRetailer(inst, f, t0) {
    const fa = parseFreqs(f);
    return fa.map((fj, j) => (inst.d[j] * (t0 / fj)) / 2);
  }

  function avgStockWarehouse(inst, f, t0) {
    const fa = parseFreqs(f);
    return fa.map((fj, j) => (fj > 1 + 1e-12 ? ((1 - 1 / fj) * inst.d[j] * t0) / 2 : 0));
  }

  function evaluate(inst, f, fixedT0) {
    const fa = parseFreqs(f);
    const kv = K(inst, fa);
    const hv = H(inst, fa);
    const t0Star = Math.sqrt((2 * kv) / hv);
    const t0 = typeof fixedT0 === 'number' ? fixedT0 : t0Star;
    const cost = typeof fixedT0 === 'number' ? kv / t0 + (hv * t0) / 2 : Math.sqrt(2 * kv * hv);
    const ord = orderingPerDay(inst, fa, t0);
    const hold = holdingPerDay(inst, fa, t0);
    const whBy = warehouseHoldingByRetailer(inst, fa, t0);
    const whTotal = whBy.reduce((a, b) => a + b, 0);
    const rat = typeof fixedT0 === 'number' ? ratiosAt(inst, fa, t0) : ratios(inst, fa);
    return {
      f: fa,
      fText: fa.map(formatFreq),
      K: kv,
      H: hv,
      t0Star,
      t0,
      cost,
      ratios: rat,
      orderingPerDay: ord,
      holdingPerDay: hold,
      warehouseHoldingByRetailer: whBy,
      warehouseHoldingPerDay: whTotal,
      avgStockRetailer: avgStockRetailer(inst, fa, t0),
      avgStockWarehouse: avgStockWarehouse(inst, fa, t0),
    };
  }

  function decrease(fj) {
    const x = parseFreq(fj);
    if (x > 1 + 1e-12) return Math.round(x) - 1;
    return 1 / (Math.round(1 / x) + 1);
  }

  function increase(fj) {
    const x = parseFreq(fj);
    if (x >= 1 - 1e-12) return Math.round(x) + 1;
    return 1 / (Math.round(1 / x) - 1);
  }

  function heuristic(inst, upper, lower) {
    const hi = upper === undefined ? 1.2 : upper;
    const lo = lower === undefined ? 0.4 : lower;
    const N = inst.d.length;
    let f = new Array(N).fill(1);
    let cost = totalCost(inst, f);
    const start = evaluate(inst, f);
    const trials = [];
    let no = 0;

    // Step 1: change every retailer outside [lower, upper] simultaneously
    while (true) {
      const r = ratios(inst, f);
      const next = f.slice();
      const changed = [];
      for (let j = 0; j < N; j++) {
        if (r[j] > hi) {
          next[j] = decrease(f[j]);
          changed.push(j + 1);
        } else if (r[j] < lo) {
          next[j] = increase(f[j]);
          changed.push(j + 1);
        }
      }
      if (changed.length === 0) break;
      no += 1;
      const newCost = totalCost(inst, next);
      const kept = newCost < cost;
      trials.push({
        no,
        step: 1,
        f: next.slice(),
        fText: next.map(formatFreq),
        t0: bestT0(inst, next),
        cost: newCost,
        kept,
        changed,
        ratios: r.slice(),
      });
      if (!kept) break;
      f = next;
      cost = newCost;
    }

    // Step 2: change one retailer at a time (largest max(r_j, 1/r_j))
    let candidates = Array.from({ length: N }, (_, j) => j);
    let r = ratios(inst, f);
    while (candidates.length > 0) {
      let bestIdx = candidates[0];
      let bestDist = Math.max(r[bestIdx], 1 / r[bestIdx]);
      for (let i = 1; i < candidates.length; i++) {
        const j = candidates[i];
        const dist = Math.max(r[j], 1 / r[j]);
        if (dist > bestDist) {
          bestDist = dist;
          bestIdx = j;
        }
      }
      const next = f.slice();
      next[bestIdx] = r[bestIdx] > 1 ? decrease(f[bestIdx]) : increase(f[bestIdx]);
      no += 1;
      const newCost = totalCost(inst, next);
      const kept = newCost < cost;
      trials.push({
        no,
        step: 2,
        f: next.slice(),
        fText: next.map(formatFreq),
        t0: bestT0(inst, next),
        cost: newCost,
        kept,
        changed: [bestIdx + 1],
        ratios: r.slice(),
      });
      if (kept) {
        f = next;
        cost = newCost;
        r = ratios(inst, f);
        candidates = Array.from({ length: N }, (_, j) => j);
      } else {
        candidates = candidates.filter((j) => j !== bestIdx);
      }
    }

    return { start, trials, best: evaluate(inst, f) };
  }

  function eoqIntervals(inst) {
    return inst.d.map((dj, j) => Math.sqrt((2 * inst.k[j]) / (inst.h[j] * dj)));
  }

  /* Sawtooth trajectory over [0, days] for a single retailer with interval tj and demand dj.
   * Returns { interval, peak, beats: number[], points: [t, stock][] }.
   */
  function retailerSawtooth(dj, tj, days) {
    const peak = dj * tj;
    const beats = [];
    const points = [];
    const eps = 1e-9;
    let t = 0;
    let step = 0;
    while (t <= days + eps) {
      beats.push(t);
      const next = (step + 1) * tj;
      points.push([t, peak]);
      if (next <= days + eps) {
        points.push([next, 0]);
      } else {
        const rem = Math.max(0, peak - dj * (days - t));
        points.push([days, rem]);
        break;
      }
      step += 1;
      t = step * tj;
      if (t >= days - eps) {
        if (Math.abs(t - days) <= eps) beats.push(days);
        break;
      }
    }
    return { interval: tj, peak, beats, points };
  }

  /* Warehouse stepped stock over [0, days] held for one retailer j (only when fj > 1),
   * or summed across all retailers with fj > 1.
   */
  function warehouseStockForRetailer(dj, t0, fj, days) {
    const fInt = Math.round(parseFreq(fj));
    if (fInt <= 1) {
      return { peak: 0, points: [[0, 0], [days, 0]] };
    }
    const tj = t0 / fInt;
    const batch = dj * tj;
    const peak = (fInt - 1) * batch;
    const points = [];
    const eps = 1e-9;
    let cycle = 0;
    while (cycle * t0 < days - eps) {
      const cStart = cycle * t0;
      for (let m = 0; m < fInt; m++) {
        const s0 = cStart + m * tj;
        if (s0 >= days - eps) break;
        const s1 = Math.min(days, cStart + (m + 1) * tj);
        const level = (fInt - 1 - m) * batch;
        points.push([s0, level]);
        points.push([s1, level]);
      }
      cycle += 1;
    }
    if (points.length === 0) points.push([0, 0], [days, 0]);
    return { peak, points };
  }

  /* Total warehouse stepped stock across all retailers with f_j > 1 over [0, days]. */
  function warehouseTotalStock(inst, t0, f, days) {
    const fa = parseFreqs(f);
    const active = [];
    for (let j = 0; j < fa.length; j++) {
      if (fa[j] > 1 + 1e-12) {
        active.push({ j, fInt: Math.round(fa[j]), d: inst.d[j] });
      }
    }
    const beats = [];
    const eps = 1e-9;
    for (let k = 0; k * t0 <= days + eps; k++) {
      beats.push(k * t0);
    }
    if (active.length === 0) {
      return { peak: 0, beats, points: [[0, 0], [days, 0]] };
    }

    // Collect every change timestamp (warehouse order or retailer order for active retailers)
    const rawTimes = [0, days];
    for (let k = 0; k * t0 < days - eps; k++) {
      const cStart = k * t0;
      rawTimes.push(cStart);
      for (const a of active) {
        const tj = t0 / a.fInt;
        for (let m = 1; m < a.fInt; m++) {
          const tm = cStart + m * tj;
          if (tm < days - eps) rawTimes.push(tm);
        }
      }
    }
    rawTimes.sort((a, b) => a - b);
    const times = [];
    for (const tm of rawTimes) {
      if (times.length === 0 || tm - times[times.length - 1] > 1e-7) {
        times.push(tm);
      }
    }

    function levelAt(tMid) {
      const cyclePos = tMid - Math.floor(tMid / t0) * t0;
      let total = 0;
      for (const a of active) {
        const tj = t0 / a.fInt;
        const m = Math.min(a.fInt - 1, Math.floor(cyclePos / tj));
        total += (a.fInt - 1 - m) * a.d * tj;
      }
      return total;
    }

    let peak = 0;
    const points = [];
    for (let i = 0; i < times.length - 1; i++) {
      const tA = times[i];
      const tB = times[i + 1];
      const lvl = levelAt((tA + tB) / 2);
      if (lvl > peak) peak = lvl;
      points.push([tA, lvl], [tB, lvl]);
    }
    return { peak, beats, points };
  }

  /* Unified score generator from (inst, t0, f[], days).
   * If t0 === null, f is treated as independent intervals in days (Slide 2).
   */
  function scoreData(inst, t0, f, days) {
    if (t0 === null) {
      // Independent EOQ mode: warehouse has no schedule
      const rows = [
        { role: 'warehouse', label: 'Warehouse', peak: 0, beats: [], points: [[0, 0], [days, 0]], interval: null },
      ];
      for (let j = 0; j < inst.d.length; j++) {
        const tj = f[j];
        const s = retailerSawtooth(inst.d[j], tj, days);
        rows.push({
          role: 'retailer',
          index: j,
          label: 'Retailer ' + (j + 1),
          f: null,
          interval: tj,
          peak: s.peak,
          beats: s.beats,
          points: s.points,
        });
      }
      return { days, t0: null, rows };
    }

    const fa = parseFreqs(f);
    const wh = warehouseTotalStock(inst, t0, fa, days);
    const rows = [
      {
        role: 'warehouse',
        label: 'Warehouse',
        interval: t0,
        peak: wh.peak,
        beats: wh.beats,
        points: wh.points,
      },
    ];
    for (let j = 0; j < fa.length; j++) {
      const tj = t0 / fa[j];
      const s = retailerSawtooth(inst.d[j], tj, days);
      rows.push({
        role: 'retailer',
        index: j,
        label: 'Retailer ' + (j + 1),
        f: fa[j],
        fText: formatFreq(fa[j]),
        interval: tj,
        peak: s.peak,
        beats: s.beats,
        points: s.points,
      });
    }
    return { days, t0, rows };
  }

  /* Base64 decoder for instances.json (little-endian typed arrays). */
  function base64ToBytes(b64) {
    if (typeof atob === 'function') {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return bytes;
    }
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }

  function decodeUint16LE(b64) {
    const bytes = base64ToBytes(b64);
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const out = new Uint16Array(bytes.byteLength / 2);
    for (let i = 0; i < out.length; i++) out[i] = dv.getUint16(i * 2, true);
    return out;
  }

  let cachedInstances = null;
  function decodeInstances(instJson) {
    if (cachedInstances) return cachedInstances;
    const src = instJson || (root.DECK_DATA && root.DECK_DATA.instances);
    if (!src) throw new Error('instances data not found');
    const n = src.n;
    const saving100 = decodeUint16LE(src.saving100);
    const gap1000 = decodeUint16LE(src.gap1000);
    const versus = base64ToBytes(src.versus);
    const perN = n / 20;
    const N = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      N[i] = 5 * (Math.floor(i / perN) + 1);
    }
    cachedInstances = { n, N, saving100, gap1000, versus };
    return cachedInstances;
  }

  Deck.model = {
    parseFreq,
    parseFreqs,
    formatFreq,
    freqParts,
    K,
    H,
    bestT0,
    totalCost,
    costAt,
    ratios,
    ratiosAt,
    orderingPerDay,
    holdingPerDay,
    warehouseHoldingByRetailer,
    warehouseHoldingPerDay,
    avgStockRetailer,
    avgStockWarehouse,
    evaluate,
    decrease,
    increase,
    heuristic,
    eoqIntervals,
    retailerSawtooth,
    warehouseStockForRetailer,
    warehouseTotalStock,
    scoreData,
    decodeInstances,
  };
})(typeof window !== 'undefined' ? window : globalThis);
