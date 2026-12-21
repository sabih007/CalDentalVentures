/* Cal Dental Ventures - site behaviour
   No dependencies. Safe to load with `defer`. */
(function () {
  'use strict';

  /* ---- Local preview (file://) ----------------------------------------
     The site uses clean URLs (href="about") that the web server maps to
     about.html via .htaccess. Opened straight from disk there is no server,
     so point the links at the .html files instead. No effect when hosted. */
  if (location.protocol === 'file:') {
    document.querySelectorAll('a[href]').forEach(function (a) {
      var href = a.getAttribute('href');
      if (href === './' || href === '/') { a.setAttribute('href', 'index.html'); return; }
      var m = href.match(/^([a-z0-9-]+)(#.*)?$/i);
      if (m) a.setAttribute('href', m[1] + '.html' + (m[2] || ''));
    });
  }

  /* ---- Mobile nav ------------------------------------------------------ */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
      document.body.classList.toggle('nav-open', !open);
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a') && window.matchMedia('(max-width:1024px)').matches) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
        document.body.classList.remove('nav-open');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
        document.body.classList.remove('nav-open');
        toggle.focus();
      }
    });
  }

  /* ---- Header background on scroll ------------------------------------- */
  var header = document.querySelector('.site-header');
  if (header && !header.classList.contains('is-inner')) {
    var onScroll = function () {
      header.classList.toggle('is-solid', window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---- Reveal on scroll ------------------------------------------------- */
  var revealables = document.querySelectorAll('.reveal');
  if (revealables.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
      revealables.forEach(function (el) { io.observe(el); });
    } else {
      revealables.forEach(function (el) { el.classList.add('is-in'); });
    }
  }

  /* ---- Portfolio slider --------------------------------------------------
     Progressive enhancement: the track is a native scroll-snap scroller, so
     it already works (and is swipeable) without this. JS adds arrows, dots
     and keyboard control. */
  document.querySelectorAll('[data-slider]').forEach(function (slider) {
    var track = slider.querySelector('[data-slider-track]');
    var slides = track ? Array.prototype.slice.call(track.children) : [];
    if (!track || slides.length < 2) return;

    var prev = slider.querySelector('[data-slider-prev]');
    var next = slider.querySelector('[data-slider-next]');
    var dotsBox = slider.querySelector('[data-slider-dots]');
    var index = 0;

    var dots = slides.map(function (slide, i) {
      if (!dotsBox) return null;
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'slider__dot';
      dot.setAttribute('aria-label', 'Go to practice ' + (i + 1));
      dot.addEventListener('click', function () { go(i); });
      dotsBox.appendChild(dot);
      return dot;
    });

    // While a programmatic scroll is animating, the track's scroll position
    // still reports the OLD slide. Without this lock a second quick click
    // would compute its target from that stale index and skip a step.
    var settling = null;

    function go(i) {
      index = Math.max(0, Math.min(slides.length - 1, i));
      clearTimeout(settling);
      settling = setTimeout(function () { settling = null; }, 600);
      track.scrollTo({ left: slides[index].offsetLeft - track.offsetLeft, behavior: 'smooth' });
      sync();
    }

    function sync() {
      dots.forEach(function (dot, i) {
        if (dot) dot.setAttribute('aria-current', String(i === index));
      });
      if (prev) prev.disabled = index === 0;
      if (next) next.disabled = index === slides.length - 1;
    }

    if (prev) prev.addEventListener('click', function () { go(index - 1); });
    if (next) next.addEventListener('click', function () { go(index + 1); });

    // Keep the dots honest when the user swipes or scrolls the track directly.
    var raf = null;
    track.addEventListener('scroll', function () {
      if (settling) return;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        var nearest = 0;
        var best = Infinity;
        slides.forEach(function (slide, i) {
          var dist = Math.abs(slide.offsetLeft - track.offsetLeft - track.scrollLeft);
          if (dist < best) { best = dist; nearest = i; }
        });
        if (nearest !== index) { index = nearest; sync(); }
      });
    }, { passive: true });

    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(index - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(index + 1); }
    });

    sync();
  });

  /* ---- Portfolio filters ------------------------------------------------ */
  var filterBar = document.querySelector('[data-filters]');
  if (filterBar) {
    var items = document.querySelectorAll('[data-category]');
    filterBar.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-filter]');
      if (!btn) return;

      filterBar.querySelectorAll('button[data-filter]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });

      var want = btn.getAttribute('data-filter');
      items.forEach(function (item) {
        var match = want === 'all' || item.getAttribute('data-category') === want;
        item.classList.toggle('is-hidden', !match);
      });
    });
  }

  /* ---- Contact form ----------------------------------------------------- */
  /* Front-end validation only. Wire `action` to your mail handler
     (Formspree, Netlify Forms, or a PHP script) - see README.md. */
  var form = document.querySelector('form[data-validate]');
  if (form) {
    var status = form.querySelector('.form__status');

    form.addEventListener('submit', function (e) {
      // Honeypot: silently drop bots.
      var trap = form.querySelector('input[name="company_website"]');
      if (trap && trap.value) { e.preventDefault(); return; }

      if (!form.checkValidity()) {
        e.preventDefault();
        var bad = form.querySelector(':invalid');
        if (bad) bad.focus();
        if (status) {
          status.textContent = 'Please complete the required fields above.';
          status.className = 'form__status is-err';
        }
        return;
      }

      // No endpoint configured yet - keep the user informed instead of 404ing.
      if (!form.getAttribute('action')) {
        e.preventDefault();
        if (status) {
          status.textContent = 'Thanks - your message is ready to send. Connect a form endpoint to go live (see README.md).';
          status.className = 'form__status is-ok';
        }
      }
    });
  }

  /* ---- Current year in footer ------------------------------------------- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();
