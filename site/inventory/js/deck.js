/* Stage, navigation, overview grid, fullscreen, hash sync, and reduced motion.
 * Attaches to window.Deck.nav.
 */
(function (root) {
  'use strict';

  const Deck = (root.Deck = root.Deck || {});

  function initDeck() {
    const slides = Array.from(document.querySelectorAll('.slide'));
    const N = slides.length;
    const progressBar = document.getElementById('progress-bar');
    const counter = document.getElementById('counter');
    const live = document.getElementById('live');
    const btnOverview = document.getElementById('btn-overview');
    const btnFull = document.getElementById('btn-full');
    const overview = document.getElementById('overview');
    const ovGrid = document.getElementById('ov-grid');
    const ovClose = document.getElementById('ov-close');
    const edgePrev = document.getElementById('edge-prev');
    const edgeNext = document.getElementById('edge-next');

    const reducedMotion = () =>
      Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    let current = -1;
    let leaveTimer = null;
    let overviewOpen = false;
    let lastFocusBeforeOverview = null;

    // Build overview tiles
    const ovTiles = slides.map((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ov-tile';
      if (s.classList.contains('cobalt')) btn.classList.add('ov-cobalt');
      if (s.classList.contains('night')) btn.classList.add('ov-night');
      btn.dataset.index = String(idx);
      const num = document.createElement('span');
      num.className = 'ov-num';
      num.textContent = String(idx + 1) + ' / ' + N;
      const title = document.createElement('span');
      title.className = 'ov-title';
      title.textContent = s.getAttribute('aria-label') || 'Slide ' + (idx + 1);
      btn.append(num, title);
      btn.addEventListener('click', () => {
        closeOverview(false);
        go(idx);
      });
      ovGrid.appendChild(btn);
      return btn;
    });

    function setInert(slide, isInert) {
      slide.inert = isInert;
      if (isInert) {
        slide.setAttribute('aria-hidden', 'true');
      } else {
        slide.removeAttribute('aria-hidden');
      }
    }

    function updateTheme(slide) {
      document.body.classList.toggle('theme-cobalt', slide.classList.contains('cobalt'));
      document.body.classList.toggle('theme-night', slide.classList.contains('night'));
    }

    function go(targetIndex, opts) {
      const options = opts || {};
      const next = Math.max(0, Math.min(N - 1, targetIndex));
      if (next === current && !options.force) return;

      const prev = current;
      current = next;

      if (leaveTimer) {
        clearTimeout(leaveTimer);
        leaveTimer = null;
      }

      // Immediately stop any non-active slide animations and ensure only one slide stays active
      slides.forEach((s, idx) => {
        if (idx === next) {
          s.classList.remove('leaving');
          s.classList.add('on');
          setInert(s, false);
        } else if (idx === prev && !reducedMotion() && !options.instant) {
          s.classList.remove('on');
          s.classList.add('leaving');
          setInert(s, true);
        } else {
          s.classList.remove('on', 'leaving');
          setInert(s, true);
        }
      });

      if (prev >= 0 && prev !== next && !reducedMotion() && !options.instant) {
        leaveTimer = setTimeout(() => {
          slides[prev].classList.remove('leaving');
          leaveTimer = null;
        }, 500);
      }

      const activeSlide = slides[next];
      activeSlide.scrollTop = 0;
      updateTheme(activeSlide);

      // Update progress and counter
      if (progressBar) {
        progressBar.style.width = ((next + 1) / N) * 100 + '%';
      }
      if (counter) {
        counter.textContent = next + 1 + ' / ' + N;
      }

      // Update overview current marker
      ovTiles.forEach((tile, idx) => {
        if (idx === next) tile.setAttribute('aria-current', 'true');
        else tile.removeAttribute('aria-current');
      });

      // Update hash without triggering hashchange loop
      if (!options.fromHash) {
        const wantHash = '#' + (next + 1);
        if (location.hash !== wantHash) {
          try {
            history.replaceState(null, '', wantHash);
          } catch (_) {
            location.hash = wantHash;
          }
        }
      }

      // Announce current slide once
      if (live) {
        const label = activeSlide.getAttribute('aria-label') || 'Slide ' + (next + 1);
        live.textContent = '';
        requestAnimationFrame(() => {
          live.textContent = 'Slide ' + (next + 1) + ' of ' + N + ': ' + label;
        });
      }

      // Notify figure controllers
      if (Deck.figures) {
        if (prev >= 0 && prev !== next && typeof Deck.figures.leave === 'function') {
          Deck.figures.leave(prev + 1, next + 1);
        }
        if (typeof Deck.figures.enter === 'function') {
          Deck.figures.enter(next + 1, prev + 1, { reducedMotion: reducedMotion() });
        }
      }
    }

    function openOverview() {
      if (overviewOpen) return;
      overviewOpen = true;
      lastFocusBeforeOverview = document.activeElement;
      overview.classList.add('open');
      overview.setAttribute('aria-hidden', 'false');
      if (btnOverview) btnOverview.setAttribute('aria-expanded', 'true');
      const curTile = ovTiles[current] || ovTiles[0];
      if (curTile) curTile.focus();
    }

    function closeOverview(restoreFocus) {
      if (!overviewOpen) return;
      overviewOpen = false;
      overview.classList.remove('open');
      overview.setAttribute('aria-hidden', 'true');
      if (btnOverview) btnOverview.setAttribute('aria-expanded', 'false');
      if (restoreFocus !== false && lastFocusBeforeOverview && typeof lastFocusBeforeOverview.focus === 'function') {
        lastFocusBeforeOverview.focus();
      }
    }

    function toggleOverview() {
      if (overviewOpen) closeOverview(true);
      else openOverview();
    }

    function toggleFullscreen() {
      if (document.fullscreenElement) {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
      } else {
        const el = document.documentElement;
        if (el.requestFullscreen) el.requestFullscreen().catch(() => {});
      }
    }

    // Keyboard navigation
    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target;
      const inOverview = overviewOpen;

      if (e.key === 'Escape' && inOverview) {
        e.preventDefault();
        closeOverview(true);
        return;
      }

      if (inOverview) {
        const idx = ovTiles.indexOf(document.activeElement);
        const cols = window.innerWidth <= 700 && window.innerHeight > window.innerWidth ? 2 : 5;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          ovTiles[Math.min(N - 1, (idx < 0 ? current : idx) + 1)].focus();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          ovTiles[Math.max(0, (idx < 0 ? current : idx) - 1)].focus();
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          ovTiles[Math.min(N - 1, (idx < 0 ? current : idx) + cols)].focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          ovTiles[Math.max(0, (idx < 0 ? current : idx) - cols)].focus();
        } else if (e.key === 'o' || e.key === 'O') {
          e.preventDefault();
          closeOverview(true);
        }
        return;
      }

      // Check whether a focused control should keep Left/Right or Space
      const isSlider = target && target.matches && target.matches('input[type="range"], [role="slider"]');
      const isRadio = target && target.matches && target.matches('[role="radio"]');
      const isButton = target && target.matches && target.matches('button, [role="button"]');

      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && (isSlider || isRadio)) {
        return; // Let radio group or slider handle Left/Right
      }

      if (e.key === ' ' && (isButton || isRadio)) {
        return; // Space activates focused button/radio without jumping slides
      }

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }

      if (e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        toggleOverview();
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
        e.preventDefault();
        go(current + 1);
      } else if (e.key === ' ' && !e.shiftKey) {
        e.preventDefault();
        go(current + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
        e.preventDefault();
        go(current - 1);
      } else if (e.key === ' ' && e.shiftKey) {
        e.preventDefault();
        go(current - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        go(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        go(N - 1);
      }
    });

    // Edge click zones
    if (edgePrev) edgePrev.addEventListener('click', () => go(current - 1));
    if (edgeNext) edgeNext.addEventListener('click', () => go(current + 1));

    // Chrome buttons
    if (btnOverview) btnOverview.addEventListener('click', toggleOverview);
    if (btnFull) btnFull.addEventListener('click', toggleFullscreen);
    if (ovClose) ovClose.addEventListener('click', () => closeOverview(true));

    // Touch swipe left/right
    let touchX = null;
    let touchY = null;
    document.addEventListener(
      'touchstart',
      (e) => {
        if (overviewOpen || e.touches.length !== 1) return;
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
      },
      { passive: true }
    );
    document.addEventListener(
      'touchend',
      (e) => {
        if (touchX === null || overviewOpen || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - touchX;
        const dy = e.changedTouches[0].clientY - touchY;
        touchX = null;
        touchY = null;
        if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) go(current + 1);
          else go(current - 1);
        }
      },
      { passive: true }
    );

    // Hash support (#7)
    function parseHash() {
      const m = location.hash.match(/^#(\d+)$/);
      if (!m) return 0;
      const n = parseInt(m[1], 10);
      if (isNaN(n) || n < 1 || n > N) return 0;
      return n - 1;
    }

    window.addEventListener('hashchange', () => {
      go(parseHash(), { fromHash: true });
    });

    // Resize redraw hook for canvases / dynamic figures
    let resizeRaf = null;
    window.addEventListener('resize', () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = null;
        if (Deck.figures && typeof Deck.figures.resize === 'function') {
          Deck.figures.resize(current + 1);
        }
      });
    });

    // Initialize figures before landing on initial slide
    if (Deck.figures && typeof Deck.figures.init === 'function') {
      Deck.figures.init();
    }

    // Expose clean API for tests & debugging
    Deck.nav = {
      go,
      next: () => go(current + 1),
      prev: () => go(current - 1),
      current: () => current + 1,
      count: N,
      openOverview,
      closeOverview,
      isOverviewOpen: () => overviewOpen,
      toggleFullscreen,
    };

    // Land immediately on initial slide (no loader, no gate)
    go(parseHash(), { instant: true, force: true });
  }

  document.addEventListener('DOMContentLoaded', initDeck);
})(window);
