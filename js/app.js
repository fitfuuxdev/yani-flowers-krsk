(function () {
  'use strict';
  var doc = document.documentElement;
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var FINE = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) && !RM;

  /* ---------- preloader ---------- */
  var pl = document.getElementById('pl');
  function hidePl() { if (pl) pl.classList.add('is-off'); }
  if (document.readyState === 'complete') setTimeout(hidePl, 300);
  window.addEventListener('load', function () { setTimeout(hidePl, 380); });
  setTimeout(hidePl, 2600);

  /* ---------- header + menu ---------- */
  var hdr = document.querySelector('[data-hdr]');
  function onScroll() { if (hdr) hdr.classList.toggle('scrolled', (window.pageYOffset || 0) > 28); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  var mb = document.querySelector('[data-menu]');
  if (mb) mb.addEventListener('click', function () {
    var open = doc.classList.toggle('menu-open');
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  [].slice.call(document.querySelectorAll('[data-nav] a')).forEach(function (a) {
    a.addEventListener('click', function () { doc.classList.remove('menu-open'); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') doc.classList.remove('menu-open'); });

  /* ---------- progress ---------- */
  var prog = document.getElementById('prog');
  function onProg() {
    if (!prog) return;
    var h = doc.scrollHeight - window.innerHeight;
    var y = window.pageYOffset || doc.scrollTop || 0;
    prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
  }
  window.addEventListener('scroll', onProg, { passive: true });
  window.addEventListener('resize', onProg); onProg();

  /* ---------- reveal on scroll ---------- */
  var rv = [].slice.call(document.querySelectorAll('[data-rv]'));
  function rvCheck() {
    var vh = window.innerHeight || 800;
    for (var i = 0; i < rv.length; i++) {
      var el = rv[i];
      if (el.classList.contains('in')) continue;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.93 && r.bottom > 0) el.classList.add('in');
    }
  }
  window.addEventListener('scroll', rvCheck, { passive: true });
  window.addEventListener('resize', rvCheck);
  window.addEventListener('load', rvCheck);
  rvCheck(); requestAnimationFrame(rvCheck); setTimeout(rvCheck, 400); setTimeout(rvCheck, 1200);

  /* ---------- counters ---------- */
  [].slice.call(document.querySelectorAll('[data-cnt]')).forEach(function (el) {
    var to = parseFloat(el.getAttribute('data-cnt'));
    if (isNaN(to)) return;
    var fmt = function (v) { return Math.round(v).toLocaleString('ru-RU'); };
    if (!('IntersectionObserver' in window) || RM) { el.textContent = fmt(to); return; }
    var started = false;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting || started) return;
        started = true; io.unobserve(el);
        var t0 = null;
        function step(ts) {
          if (!t0) t0 = ts;
          var k = Math.min(1, (ts - t0) / 1100);
          el.textContent = fmt(to * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.3 });
    io.observe(el);
  });

  /* ---------- split text for headings ---------- */
  if (!RM) {
    var splitEls = [];
    var wrapWords = function (node, cnt) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          if (!/\S/.test(n.nodeValue)) return;
          var frag = document.createDocumentFragment();
          n.nodeValue.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            var w = document.createElement('span'); w.className = 'fxw';
            var i = document.createElement('span'); i.className = 'fxi'; i.textContent = p;
            w.style.setProperty('--wi', cnt.n++);
            w.appendChild(i); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !/^(BR|IMG|SVG)$/i.test(n.tagName)) {
          wrapWords(n, cnt);
        }
      });
    };
    [].slice.call(document.querySelectorAll('h1, h2')).forEach(function (h) {
      if (h.hasAttribute('data-nosplit') || !/\S/.test(h.textContent)) return;
      if (h.querySelector('input, button, select, textarea')) return;
      var cnt = { n: 0 };
      wrapWords(h, cnt);
      if (!cnt.n) return;
      h.setAttribute('data-split', '');
      splitEls.push(h);
    });
    if (splitEls.length) {
      var sio = null;
      if ('IntersectionObserver' in window) {
        sio = new IntersectionObserver(function (es) {
          es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); sio.unobserve(en.target); } });
        }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
        splitEls.forEach(function (h) { sio.observe(h); });
      }
      var splitShow = function () {
        var vh = window.innerHeight || 800;
        splitEls.forEach(function (h) {
          if (h.classList.contains('in')) return;
          var r = h.getBoundingClientRect();
          if (r.top < vh * 0.95 && r.bottom > 0) h.classList.add('in');
        });
      };
      window.addEventListener('scroll', splitShow, { passive: true });
      window.addEventListener('resize', splitShow);
      window.addEventListener('load', splitShow);
      splitShow(); requestAnimationFrame(splitShow); setTimeout(splitShow, 400); setTimeout(splitShow, 1200);
    }
  }

  /* ---------- tabs ---------- */
  [].slice.call(document.querySelectorAll('[data-tabs]')).forEach(function (root) {
    var btns = [].slice.call(root.querySelectorAll('[data-tab]'));
    var pans = [].slice.call(root.querySelectorAll('[data-panel]'));
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-tab');
        btns.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
        pans.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-panel') === id); });
      });
    });
  });

  /* ---------- lightbox ---------- */
  var groups = {};
  [].slice.call(document.querySelectorAll('[data-folio]')).forEach(function (el) {
    var g = el.getAttribute('data-folio') || 'g';
    var src = el.getAttribute('data-src') || el.getAttribute('href') || el.getAttribute('src');
    if (!src) return;
    (groups[g] = groups[g] || []).push({ src: src, alt: el.getAttribute('data-alt') || '' });
    var gi = groups[g].length - 1;
    el.addEventListener('click', function (e) { e.preventDefault(); openLB(g, gi); });
  });
  var lb, lbImg, lbCap, cur = [], idx = 0;
  function ensureLB() {
    if (lb) return;
    lb = document.createElement('div'); lb.className = 'lb';
    lb.innerHTML = '<button class="lb-x" type="button" aria-label="Закрыть">×</button><button class="lb-p" type="button" aria-label="Назад">‹</button><img alt=""><button class="lb-n" type="button" aria-label="Вперёд">›</button><div class="lb-c"></div>';
    document.body.appendChild(lb);
    lbImg = lb.querySelector('img'); lbCap = lb.querySelector('.lb-c');
    lb.querySelector('.lb-x').onclick = closeLB;
    lb.querySelector('.lb-p').onclick = function () { showLB(idx - 1); };
    lb.querySelector('.lb-n').onclick = function () { showLB(idx + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('on')) return;
      if (e.key === 'Escape') closeLB();
      if (e.key === 'ArrowLeft') showLB(idx - 1);
      if (e.key === 'ArrowRight') showLB(idx + 1);
    });
  }
  function showLB(i) { if (!cur.length) return; idx = (i + cur.length) % cur.length; lbImg.src = cur[idx].src; lbImg.alt = cur[idx].alt || ''; lbCap.textContent = (idx + 1) + ' / ' + cur.length + (cur[idx].alt ? ' · ' + cur[idx].alt : ''); }
  function openLB(g, i) { ensureLB(); cur = groups[g] || []; showLB(i < 0 ? 0 : i); lb.classList.add('on'); doc.classList.add('lb-open'); }
  function closeLB() { if (!lb) return; lb.classList.remove('on'); doc.classList.remove('lb-open'); }

  /* ---------- details accordion ---------- */
  [].slice.call(document.querySelectorAll('details.acc')).forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) [].slice.call(document.querySelectorAll('details.acc')).forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- to top + year ---------- */
  var tt = document.getElementById('totop');
  if (tt) {
    tt.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    window.addEventListener('scroll', function () { tt.classList.toggle('on', (window.pageYOffset || 0) > 700); }, { passive: true });
  }
  [].slice.call(document.querySelectorAll('[data-year]')).forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- sheet modal ---------- */
  var sheet = document.getElementById('sheet');
  var sheetBody = sheet ? sheet.querySelector('.sheet__body') : null;
  var sheetOpen = false;
  function openSheet(card) {
    if (!sheet || !sheetBody) return;
    var src = card.querySelector('.rc__detail');
    sheetBody.innerHTML = src ? src.innerHTML : '';
    sheet.classList.add('is-on'); doc.classList.add('sheet-open'); sheetOpen = true;
    sheet.setAttribute('aria-hidden', 'false');
  }
  function closeSheet() {
    if (!sheet) return;
    sheet.classList.remove('is-on'); doc.classList.remove('sheet-open'); sheetOpen = false;
    sheet.setAttribute('aria-hidden', 'true');
  }
  if (sheet) {
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    var sx = sheet.querySelector('.sheet__x');
    if (sx) sx.addEventListener('click', closeSheet);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheetOpen) closeSheet(); });
  }

  /* ---------- 3D ring carousel ---------- */
  [].slice.call(document.querySelectorAll('[data-ring]')).forEach(function (root) {
    var stage = root.querySelector('[data-ring-stage]');
    var vp = root.querySelector('.ring__vp');
    if (!stage || !vp) return;
    var cards = [].slice.call(stage.querySelectorAll('.ring__card'));
    var N = cards.length;
    if (N < 3) return;
    var STEP = 360 / N;
    var dotsBox = root.querySelector('.ring__dots');
    var dots = [];
    var rot = 0, idx = -1, anim = null, animStart = 0, animFrom = 0, animTo = 0, animDur = 0;
    var dragging = false, moved = false, startX = 0, startRot = 0, lastX = 0, lastT = 0, vel = 0;
    var idleAt = 0, lastFrame = 0, autoSpeed = RM ? 0 : 3.6;

    if (dotsBox) {
      cards.forEach(function (c, i) {
        var d = document.createElement('button');
        d.type = 'button'; d.className = 'ring__dot'; d.setAttribute('aria-label', 'Карточка ' + (i + 1));
        d.addEventListener('click', function () { goTo(i); });
        dotsBox.appendChild(d); dots.push(d);
      });
    }

    function layout() {
      var w = vp.clientWidth || window.innerWidth;
      var cw = w < 640 ? Math.max(214, Math.min(262, w - 92)) : (w < 1100 ? 292 : 336);
      var ch = Math.round(cw * 1.26);
      root.style.setProperty('--cw', cw + 'px');
      root.style.setProperty('--ch', ch + 'px');
      var R = Math.round((cw / 2) / Math.tan(Math.PI / N));
      root.style.setProperty('--R', R + 'px');
      cards.forEach(function (c, i) {
        c.style.transform = 'rotateY(' + (i * STEP).toFixed(2) + 'deg) translateZ(' + R + 'px)';
      });
      apply();
    }
    function apply() {
      stage.style.transform = 'rotateY(' + rot.toFixed(3) + 'deg)';
      var r = ((-rot % 360) + 360) % 360;
      var k = Math.round(r / STEP) % N;
      if (k !== idx) {
        idx = k;
        cards.forEach(function (c, i) { c.classList.toggle('is-active', i === idx); });
        dots.forEach(function (d, i) { d.classList.toggle('is-on', i === idx); });
      }
    }
    function animate(to, dur) {
      animFrom = rot; animTo = to; animDur = dur || 520; animStart = 0;
      if (anim) cancelAnimationFrame(anim);
      anim = requestAnimationFrame(stepAnim);
    }
    function stepAnim(ts) {
      if (!animStart) animStart = ts;
      var k = Math.min(1, (ts - animStart) / animDur);
      var e = 1 - Math.pow(1 - k, 3);
      rot = animFrom + (animTo - animFrom) * e;
      apply();
      if (k < 1) anim = requestAnimationFrame(stepAnim);
      else { anim = null; idleAt = performance.now(); }
    }
    function goTo(i) {
      i = ((i % N) + N) % N;
      var want = -i * STEP;
      var k = Math.round((rot - want) / 360);
      animate(want + 360 * k, 560);
    }
    function loop(ts) {
      if (!dragging && !anim && !sheetOpen && autoSpeed) {
        if (!idleAt) idleAt = ts;
        if (ts - idleAt > 5200) {
          var dt = Math.min(64, ts - (lastFrame || ts));
          rot += autoSpeed * dt / 1000;
          apply();
        }
      }
      lastFrame = ts;
      requestAnimationFrame(loop);
    }

    vp.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; moved = false;
      startX = lastX = e.clientX; startRot = rot;
      lastT = performance.now(); vel = 0;
      if (anim) { cancelAnimationFrame(anim); anim = null; }
      root.classList.add('is-drag');
    });
    window.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var now = performance.now();
      var dx = e.clientX - lastX;
      var dt = Math.max(1, now - lastT);
      var total = e.clientX - startX;
      if (Math.abs(total) > 6) moved = true;
      rot = startRot + total * 0.32;
      vel = dx / dt * 0.32;
      lastX = e.clientX; lastT = now;
      apply();
    }, { passive: true });
    function endDrag() {
      if (!dragging) return;
      dragging = false; root.classList.remove('is-drag');
      if (moved) {
        var proj = rot + vel * 170;
        var snap = Math.round(proj / STEP) * STEP;
        animate(snap, 520);
        root.setAttribute('data-dragged', '1');
        setTimeout(function () { root.removeAttribute('data-dragged'); }, 60);
      } else { idleAt = performance.now(); }
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    vp.addEventListener('dragstart', function (e) { e.preventDefault(); });

    cards.forEach(function (card, i) {
      card.addEventListener('click', function (e) {
        if (root.getAttribute('data-dragged') === '1') { e.preventDefault(); return; }
        if (i === idx) openSheet(card);
        else goTo(i);
      });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); }
      });
    });
    var prev = root.querySelector('[data-ring-prev]');
    var next = root.querySelector('[data-ring-next]');
    if (prev) prev.addEventListener('click', function () { goTo(idx + N - 1); });
    if (next) next.addEventListener('click', function () { goTo(idx + 1); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(idx + N - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(idx + 1); }
    });

    window.addEventListener('resize', layout);
    layout();
    requestAnimationFrame(loop);
  });

  /* ---------- hero: 3D-наклон фото-кадра + блик + подсветка курсора ---------- */
  var hero = document.querySelector('.hero');
  var heroFrame = hero ? hero.querySelector('[data-hero-frame]') : null;
  if (hero && heroFrame && FINE) {
    var hx = 0, hy = 0, hxT = 0, hyT = 0, hOn = false, hRaf = null;
    var hLoop = function () {
      hx += (hxT - hx) * 0.12; hy += (hyT - hy) * 0.12;
      heroFrame.style.transform = 'perspective(1200px) rotateY(' + (hx * 10).toFixed(2) + 'deg) rotateX(' + (-hy * 8).toFixed(2) + 'deg)';
      heroFrame.style.setProperty('--hx', (50 + hx * 110).toFixed(1) + '%');
      heroFrame.style.setProperty('--hy', (35 + hy * 80).toFixed(1) + '%');
      if (hOn || Math.abs(hxT - hx) > 0.001 || Math.abs(hyT - hy) > 0.001) hRaf = requestAnimationFrame(hLoop);
      else { hRaf = null; }
    };
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect();
      hxT = (e.clientX - r.left) / r.width - 0.5;
      hyT = (e.clientY - r.top) / r.height - 0.5;
      hOn = true;
      if (!hRaf) hRaf = requestAnimationFrame(hLoop);
    }, { passive: true });
    hero.addEventListener('pointerleave', function () { hOn = false; hxT = 0; hyT = 0; if (!hRaf) hRaf = requestAnimationFrame(hLoop); });
  }

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    doc.style.setProperty('--mx', e.clientX + 'px');
    doc.style.setProperty('--my', e.clientY + 'px');
    doc.classList.add('fx-moved');
  }, { passive: true });

  /* ---------- parallax ---------- */
  var pars = [].slice.call(document.querySelectorAll('[data-par]'));
  if (pars.length && !RM) {
    var pTick = false;
    var parRun = function () {
      pTick = false;
      var vh = window.innerHeight || 800;
      var sy = window.pageYOffset || 0;
      pars.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -240 || r.top > vh + 240) return;
        var sp = parseFloat(el.getAttribute('data-par')) || 0.1;
        var pageTop = r.top + sy;
        var start = pageTop - vh * 0.6;
        var off = (sy - start) * -sp;
        if (off > 30) off = 30; if (off < -110) off = -110;
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
    };
    window.addEventListener('scroll', function () { if (!pTick) { pTick = true; requestAnimationFrame(parRun); } }, { passive: true });
    window.addEventListener('resize', parRun);
    parRun();
  }

  /* ---------- generic 3D tilt + magnetic buttons + ripple ---------- */
  if (FINE) {
    var tiltSel = '[data-tilt], .stat, .rev, .step, .gt';
    var activeT = null;
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var t = e.target && e.target.closest ? e.target.closest(tiltSel) : null;
      if (t !== activeT) {
        if (activeT) { activeT.classList.remove('fx-tilt-on'); activeT.style.transform = ''; }
        activeT = t;
      }
      if (!t) return;
      var r = t.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      t.classList.add('fx-tilt-on');
      t.style.transform = 'perspective(900px) rotateX(' + (-py * 5.5).toFixed(2) + 'deg) rotateY(' + (px * 7).toFixed(2) + 'deg) translateZ(0)';
    }, { passive: true });
    document.addEventListener('pointerleave', function () {
      if (activeT) { activeT.classList.remove('fx-tilt-on'); activeT.style.transform = ''; activeT = null; }
    });

    [].slice.call(document.querySelectorAll('.btn-gold, .cbtn, .hdr__cta')).forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = 'translate3d(' + (dx * 7).toFixed(1) + 'px,' + (dy * 5).toFixed(1) + 'px,0)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }

  if (!RM) {
    document.addEventListener('pointerdown', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.btn-gold, .cbtn, .hdr__cta') : null;
      if (!b) return;
      var cs = window.getComputedStyle(b);
      if (cs.position === 'static') b.style.position = 'relative';
      if (cs.overflow !== 'hidden') b.style.overflow = 'hidden';
      var r = b.getBoundingClientRect(); var d = Math.max(r.width, r.height) * 1.6;
      var s = document.createElement('span'); s.className = 'fx-rip';
      s.style.cssText = 'position:absolute;border-radius:50%;background:rgba(255,255,255,.35);transform:scale(0);animation:ripple .6s ease-out forwards;pointer-events:none;width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
      b.appendChild(s);
      setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 650);
    });
  }

  /* ---------- quiz: подбор букета ---------- */
  [].slice.call(document.querySelectorAll('[data-quiz]')).forEach(function (root) {
    var step1 = root.querySelector('[data-qstep="1"]');
    var step2 = root.querySelector('[data-qstep="2"]');
    var res = root.querySelector('[data-qres]');
    var msgEl = root.querySelector('[data-qmsg]');
    var link = root.querySelector('[data-qlink]');
    var copyBtn = root.querySelector('[data-qcopy]');
    var back = root.querySelector('[data-qback]');
    var wa = root.getAttribute('data-wa') || '';
    var chat = root.getAttribute('data-chat') || '#';
    var qlabel = root.getAttribute('data-qlabel') || 'Открыть чат';
    var occ = '', bud = '';
    function build() {
      var m = 'Здравствуйте! Хочу подобрать букет: повод — ' + occ + ', бюджет — ' + bud + '. Подскажите, пожалуйста, варианты.';
      if (msgEl) msgEl.textContent = m;
      if (link) link.href = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(m) : chat;
    }
    [].slice.call(root.querySelectorAll('.qopt')).forEach(function (b) {
      b.addEventListener('click', function () {
        var q = b.getAttribute('data-q'), v = b.getAttribute('data-v') || '';
        if (q === 'occ') {
          occ = v;
          [].slice.call(step1.querySelectorAll('.qopt')).forEach(function (x) { x.classList.remove('is-on'); });
          b.classList.add('is-on');
          step1.hidden = true; step2.hidden = false;
        } else {
          bud = v;
          [].slice.call(step2.querySelectorAll('.qopt')).forEach(function (x) { x.classList.remove('is-on'); });
          b.classList.add('is-on');
          build();
          step2.hidden = true; res.hidden = false;
        }
      });
    });
    if (back) back.addEventListener('click', function () {
      occ = ''; bud = '';
      [].slice.call(root.querySelectorAll('.qopt')).forEach(function (x) { x.classList.remove('is-on'); });
      step2.hidden = true; res.hidden = true; step1.hidden = false;
    });
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var txt = msgEl ? msgEl.textContent : '';
      function done() { var t = copyBtn.textContent; copyBtn.textContent = 'Скопировано'; setTimeout(function () { copyBtn.textContent = t; }, 1500); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () {});
    });
    if (link) { var sp = link.querySelector('span'); if (sp) sp.textContent = qlabel; }
  });

  /* ---------- калькулятор бюджета ---------- */
  [].slice.call(document.querySelectorAll('[data-budget]')).forEach(function (root) {
    var rng = root.querySelector('input[type="range"]');
    var out = root.querySelector('[data-bout]');
    var res = root.querySelector('[data-bres]');
    var link = root.querySelector('[data-blink]');
    if (!rng) return;
    var wa = root.getAttribute('data-wa') || '';
    var chat = root.getAttribute('data-chat') || '#';
    var qlabel = root.getAttribute('data-qlabel') || 'Открыть чат';
    var prices = [];
    try { prices = JSON.parse(root.getAttribute('data-prices') || '[]'); } catch (e) {}
    function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    function pl(n, a, b, c) { n = Math.abs(n) % 100; var n1 = n % 10; if (n1 === 1 && n !== 11) return a; if (n1 >= 2 && n1 <= 4 && (n < 12 || n > 14)) return b; return c; }
    function upd() {
      var v = +rng.value;
      if (out) out.textContent = fmt(v) + ' ₽';
      var cnt = 0;
      for (var i = 0; i < prices.length; i++) if (prices[i] <= v) cnt++;
      var msg = 'Здравствуйте! Бюджет до ' + fmt(v) + ' ₽ — подскажите, пожалуйста, какие букеты подойдут.';
      if (res) {
        res.innerHTML = cnt
          ? 'В прайсе <b>' + cnt + '</b> ' + pl(cnt, 'позиция', 'позиции', 'позиций') + ' до ' + fmt(v) + ' ₽ — подберём букет под эту сумму.'
          : 'Под эту сумму подберём букет индивидуально — напишите нам, и мы предложим варианты.';
      }
      if (link) {
        link.href = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg) : chat;
        var sp = link.querySelector('span');
        if (sp) sp.textContent = qlabel;
      }
    }
    rng.addEventListener('input', upd);
    upd();
  });
})();
