/* Coordinates all slide figure controllers and routes enter/leave/resize events.
 * Attaches to window.Deck.figures.
 */
(function (root) {
  'use strict';

  const Deck = (root.Deck = root.Deck || {});
  const controllers = {};

  function init() {
    const data = root.DECK_DATA;
    const ex = data.example;
    const M = Deck.model;
    const { createScore } = Deck.score;

    // Slide 1: Title — final policy score, 0 to 75.2 days, full width, playhead
    const fig1 = document.getElementById('fig-s1');
    if (fig1) {
      controllers[1] = createScore(fig1, {
        inst: ex,
        t0: ex.best.t0,
        f: ex.best.f,
        days: 75.2,
        theme: 'paper',
        height: 450,
        xStart: 0,
        xEnd: 1920,
        playhead: true,
        drawMs: 1850,
        playSweepMs: 17000,
        ariaLabel: 'Replenishment score of the final heuristic policy over 75.2 days',
      });
    }

    // Slide 2: Opener 1 — independent EOQ intervals, empty warehouse baseline
    const fig2 = document.getElementById('fig-s2');
    if (fig2) {
      const eoq = M.eoqIntervals(ex); // 14.43, 12.47, 35.36, 15.81, 5.00
      controllers[2] = createScore(fig2, {
        inst: ex,
        t0: null,
        f: eoq,
        days: 75.2,
        theme: 'paper',
        height: 470,
        xStart: 190,
        xEnd: 1920,
        highlightDayZero: true,
        leftLabels: ['Warehouse', 'R1', 'R2', 'R3', 'R4', 'R5'],
        drawMs: 2000,
        ariaLabel: 'Independent EOQ schedules starting together at day 0 and drifting apart, with an empty warehouse row',
      });
    }

    // Slide 3: System network and paired ordering/holding bars
    controllers[3] = Deck.ch12.buildSlide3();

    // Slide 4: Interactive frequency lab
    controllers[4] = Deck.ch12.buildSlide4();

    // Slide 5: Opener 2 — full cobalt, white lines, Trial 1 policy (~6 cycles)
    const fig5 = document.getElementById('fig-s5');
    if (fig5) {
      const t1 = ex.trials[0]; // f = [1/2, 1/2, 1/2, 1/2, 2], t0 = 8.632
      controllers[5] = createScore(fig5, {
        inst: ex,
        t0: t1.t0,
        f: t1.f,
        days: t1.t0 * 6,
        theme: 'cobalt',
        height: 470,
        xStart: 190,
        xEnd: 1920,
        showWarehouseGrid: true,
        leftLabels: ['Warehouse', 'R1', 'R2', 'R3', 'R4', 'R5'],
        drawMs: 2000,
        ariaLabel: 'Replenishment score of Trial 1 snapped to a six-cycle warehouse grid, with warehouse stock held for retailer 5',
      });
    }

    // Slide 6: Beat rows and cost curve
    controllers[6] = Deck.ch12.buildSlide6();

    // Slide 7: Guided 14-trial heuristic walk
    controllers[7] = Deck.ch12.buildSlide7();

    // Slide 8: Opener 3 — night stage + 20,000 dots
    controllers[8] = Deck.ch34.buildSlide8();

    // Slide 9: Benchmark and lower bound number line
    controllers[9] = Deck.ch34.buildSlide9();

    // Slide 10: 20,000 random systems scatter + mean line + bottom bars
    controllers[10] = Deck.ch34.buildSlide10();

    // Slide 11: Gap to lower bound histogram + 42 tail dots
    controllers[11] = Deck.ch34.buildSlide11();

    // Slide 12: Sensitivity diverging bars + weak-set strip
    controllers[12] = Deck.ch34.buildSlide12();

    // Slide 13: Opener 4 — paper, mirrored, practical calendar plan
    const fig13 = document.getElementById('fig-s13');
    if (fig13) {
      const prac = ex.practical[2]; // t0 = 5, f = [1/3, 1/3, 1/7, 1/3, 1]
      controllers[13] = createScore(fig13, {
        inst: ex,
        t0: prac.t0,
        f: prac.f,
        days: 70,
        theme: 'paper',
        height: 470,
        xStart: 120,
        xEnd: 1520,
        showDayMarks: [0, 35, 70],
        rightLabels: [
          'every 5 days',
          'every 15 days',
          'every 15 days',
          'every 35 days',
          'every 15 days',
          'every 5 days',
        ],
        quietRows: true,
        drawMs: 1850,
        ariaLabel: 'Practical 70-day calendar schedule with warehouse ordering every 5 days and retailers every 5, 15, or 35 days',
      });
    }

    // Slide 15: Closing — exact same policy and score as Slide 1
    const fig15 = document.getElementById('fig-s15');
    if (fig15) {
      controllers[15] = createScore(fig15, {
        inst: ex,
        t0: ex.best.t0,
        f: ex.best.f,
        days: 75.2,
        theme: 'paper',
        height: 360,
        xStart: 0,
        xEnd: 1920,
        playhead: true,
        drawMs: 1700,
        playSweepMs: 17000,
        ariaLabel: 'Replenishment score of the final heuristic policy over 75.2 days',
      });
    }
  }

  function enter(slideNum, prevSlide, opts) {
    const ctrl = controllers[slideNum];
    if (ctrl && typeof ctrl.enter === 'function') {
      ctrl.enter(Boolean(opts && opts.reducedMotion), prevSlide);
    }
  }

  function leave(slideNum, nextSlide) {
    const ctrl = controllers[slideNum];
    if (ctrl && typeof ctrl.leave === 'function') {
      ctrl.leave(nextSlide);
    }
  }

  function resize(slideNum) {
    const ctrl = controllers[slideNum];
    if (ctrl && typeof ctrl.resize === 'function') {
      ctrl.resize();
    }
  }

  Deck.figures = { init, enter, leave, resize, controllers };
})(window);
