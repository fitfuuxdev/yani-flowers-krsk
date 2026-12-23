(function () {
  'use strict';
  var doc = document.documentElement;
  var RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var FINE = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) && !RM;
  if (FINE) doc.classList.add('fine');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var fmt = function (n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  function plural(n, a, b, c) { n = Math.abs(n) % 100; var n1 = n % 10; if (n1 === 1 && n !== 11) return a; if (n1 >= 2 && n1 <= 4 && (n < 12 || n > 14)) return b; return c; }

  /* ---------- toast ---------- */
  var toastEl = $('[data-toast]'), toastT = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
  }

  /* ---------- preloader ---------- */
  var pl = $('#pl');
  function hidePl() { if (pl) pl.classList.add('is-off'); }
  (function () {
    var pct = $('[data-plpct]');
    if (!pct) return;
    var t0 = null, dur = RM ? 1 : 620;
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      pct.textContent = Math.round(k * 100) + '%';
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  })();
  if (document.readyState === 'complete') setTimeout(hidePl, 350);
  window.addEventListener('load', function () { setTimeout(hidePl, 420); });
  setTimeout(hidePl, 2400);

  /* ---------- header + menu ---------- */
  var hdr = $('[data-hdr]');
  function onScrollHdr() { if (hdr) hdr.classList.toggle('scrolled', (window.pageYOffset || 0) > 26); }
  window.addEventListener('scroll', onScrollHdr, { passive: true }); onScrollHdr();
  var mb = $('[data-menu]');
  if (mb) mb.addEventListener('click', function () {
    var open = doc.classList.toggle('menu-open');
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  $$('.mnav a').forEach(function (a) { a.addEventListener('click', function () { doc.classList.remove('menu-open'); mb && mb.setAttribute('aria-expanded', 'false'); }); });
  $$('[data-nav] a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href');
      if (id && id.charAt(0) === '#' && $(id)) { e.preventDefault(); var t = $(id); window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - 74, behavior: RM ? 'auto' : 'smooth' }); history.replaceState(null, '', id); }
    });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { doc.classList.remove('menu-open'); if (mb) mb.setAttribute('aria-expanded', 'false'); } });

  /* ---------- progress ---------- */
  var prog = $('#prog');
  function onProg() {
    if (!prog) return;
    var h = doc.scrollHeight - window.innerHeight;
    var y = window.pageYOffset || doc.scrollTop || 0;
    prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
  }
  window.addEventListener('scroll', onProg, { passive: true });
  window.addEventListener('resize', onProg); onProg();

  /* ---------- reveal ---------- */
  var rv = $$('[data-rv]');
  function rvCheck() {
    var vh = window.innerHeight || 800;
    for (var i = 0; i < rv.length; i++) {
      var el = rv[i];
      if (el.classList.contains('in')) continue;
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) el.classList.add('in');
    }
  }
  window.addEventListener('scroll', rvCheck, { passive: true });
  window.addEventListener('resize', rvCheck);
  window.addEventListener('load', rvCheck);
  rvCheck(); requestAnimationFrame(rvCheck); setTimeout(rvCheck, 400); setTimeout(rvCheck, 1200);

  /* ---------- counters ---------- */
  $$('[data-cnt]').forEach(function (el) {
    var to = parseFloat(el.getAttribute('data-cnt'));
    if (isNaN(to)) return;
    if (!('IntersectionObserver' in window) || RM) { el.textContent = fmt(to); return; }
    var started = false;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (!en.isIntersecting || started) return;
        started = true; io.unobserve(el);
        var t0 = null;
        function step(ts) {
          if (!t0) t0 = ts;
          var k = Math.min(1, (ts - t0) / 1200);
          el.textContent = fmt(to * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
    }, { threshold: 0.3 });
    io.observe(el);
  });

  /* ---------- split headings ---------- */
  if (!RM) {
    var splitEls = [];
    var wrapWords = function (node, cnt) {
      $$(':scope > *', node).length;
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
    $$('h1, h2').forEach(function (h) {
      if (h.hasAttribute('data-nosplit') || !/\S/.test(h.textContent)) return;
      if (h.querySelector('input, button, select, textarea')) return;
      var cnt = { n: 0 };
      wrapWords(h, cnt);
      if (!cnt.n) return;
      h.setAttribute('data-split', '');
      splitEls.push(h);
    });
    if (splitEls.length) {
      var splitShow = function () {
        var vh = window.innerHeight || 800;
        splitEls.forEach(function (h) {
          if (h.classList.contains('in')) return;
          var r = h.getBoundingClientRect();
          if (r.top < vh * 0.94 && r.bottom > 0) h.classList.add('in');
        });
      };
      window.addEventListener('scroll', splitShow, { passive: true });
      window.addEventListener('resize', splitShow);
      window.addEventListener('load', splitShow);
      splitShow(); requestAnimationFrame(splitShow); setTimeout(splitShow, 400); setTimeout(splitShow, 1200);
    }
  }

  /* ---------- tabs ---------- */
  function clearPriceSearch() {
    var ps = $('[data-psearch]');
    if (!ps || !ps.value) return;
    ps.value = '';
    ps.dispatchEvent(new Event('input'));
  }
  $$('[data-tabs]').forEach(function (root) {
    var btns = $$('[data-tab]', root);
    var pans = $$('[data-panel]', root);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-tab');
        btns.forEach(function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
        pans.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-panel') === id); });
        clearPriceSearch();
      });
    });
  });

  /* ---------- price search ---------- */
  (function () {
    var inp = $('[data-psearch]');
    if (!inp) return;
    var sec = inp.closest('.price');
    var cntEl = $('[data-pcount]', sec);
    var empty = $('[data-pempty]', sec);
    var items = $$('.plist li', sec);
    var panels = $$('[data-panel]', sec);
    var timer = null;
    function apply() {
      var q = inp.value.replace(/\s+/g, ' ').trim().toLowerCase();
      if (q.length < 2) {
        sec.classList.remove('is-search');
        items.forEach(function (li) { li.classList.remove('is-hide'); });
        if (cntEl) cntEl.textContent = '';
        if (empty) empty.classList.remove('on');
        return;
      }
      sec.classList.add('is-search');
      panels.forEach(function (p) { p.classList.add('on'); });
      var n = 0;
      items.forEach(function (li) {
        var hit = li.textContent.toLowerCase().indexOf(q) >= 0;
        li.classList.toggle('is-hide', !hit);
        if (hit) n++;
      });
      if (cntEl) cntEl.textContent = n ? 'Найдено: ' + n : '';
      if (empty) empty.classList.toggle('on', n === 0);
    }
    inp.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(apply, 60); });
  })();

  /* ---------- lightbox ---------- */
  var groups = {};
  $$('[data-folio]').forEach(function (el) {
    var g = el.getAttribute('data-folio') || 'g';
    var src = el.getAttribute('data-src') || el.getAttribute('href') || el.getAttribute('src');
    if (!src) return;
    (groups[g] = groups[g] || []).push({ src: src, alt: el.getAttribute('data-alt') || '' });
    var gi = groups[g].length - 1;
    el.addEventListener('click', function (e) { e.preventDefault(); openLB(g, gi); });
  });
  var lb, lbImg, lbCap, cur = [], idxL = 0;
  function ensureLB() {
    if (lb) return;
    lb = document.createElement('div'); lb.className = 'lb';
    lb.innerHTML = '<button class="lb-x" type="button" aria-label="Закрыть">×</button><button class="lb-p" type="button" aria-label="Назад">‹</button><img alt=""><button class="lb-n" type="button" aria-label="Вперёд">›</button><div class="lb-c"></div>';
    document.body.appendChild(lb);
    lbImg = lb.querySelector('img'); lbCap = lb.querySelector('.lb-c');
    lb.querySelector('.lb-x').onclick = closeLB;
    lb.querySelector('.lb-p').onclick = function () { showLB(idxL - 1); };
    lb.querySelector('.lb-n').onclick = function () { showLB(idxL + 1); };
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('on')) return;
      if (e.key === 'Escape') closeLB();
      if (e.key === 'ArrowLeft') showLB(idxL - 1);
      if (e.key === 'ArrowRight') showLB(idxL + 1);
    });
    var sx = 0;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 46) showLB(idxL + (dx < 0 ? 1 : -1)); }, { passive: true });
  }
  function showLB(i) {
    if (!cur.length) return;
    idxL = (i + cur.length) % cur.length;
    var item = cur[idxL];
    if (lbImg.src === new URL(item.src, location.href).href) return;
    lbImg.classList.add('is-sw');
    setTimeout(function () { lbImg.src = item.src; lbImg.alt = item.alt || ''; lbImg.classList.remove('is-sw'); }, RM ? 0 : 140);
    lbCap.textContent = (idxL + 1) + ' / ' + cur.length + (item.alt ? ' · ' + item.alt : '');
  }
  function openLB(g, i) { ensureLB(); cur = groups[g] || []; lbImg.classList.remove('is-sw'); lbImg.src = cur[i < 0 ? 0 : i].src; idxL = i < 0 ? 0 : i; lbCap.textContent = (idxL + 1) + ' / ' + cur.length + (cur[idxL].alt ? ' · ' + cur[idxL].alt : ''); lb.classList.add('on'); doc.classList.add('lb-open'); }
  function closeLB() { if (!lb) return; lb.classList.remove('on'); doc.classList.remove('lb-open'); }

  /* ---------- details accordion ---------- */
  $$('details.acc').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) $$('details.acc').forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- to top + year ---------- */
  var tt = $('#totop');
  if (tt) {
    tt.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); });
    window.addEventListener('scroll', function () { tt.classList.toggle('on', (window.pageYOffset || 0) > 700); }, { passive: true });
  }
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- sheet modal ---------- */
  var sheet = $('#sheet');
  var sheetBody = sheet ? sheet.querySelector('.sheet__body') : null;
  var sheetOpen = false;
  function openSheet(card) {
    if (!sheet || !sheetBody) return;
    var src = card.querySelector('.rc__detail');
    sheetBody.innerHTML = src ? src.innerHTML : '';
    syncWishButtons();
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
    var sxBtn = $('[data-sheet-x]', sheet);
    if (sxBtn) sxBtn.addEventListener('click', closeSheet);
  }

  /* ---------- wishlist (подборка) ---------- */
  var WKEY = 'kr13w_' + location.pathname.replace(/[^a-z0-9]/gi, '');
  var wish = [];
  try { wish = JSON.parse(localStorage.getItem(WKEY) || '[]'); if (!Array.isArray(wish)) wish = []; } catch (e) { wish = []; }
  function wishSave() { try { localStorage.setItem(WKEY, JSON.stringify(wish)); } catch (e) {} }
  var brandName = (function () { var b = $('.lg__t b'); return b ? b.textContent.trim() : 'салон'; })();
  var srcCfg = $('[data-bld]') || document.createElement('div');
  var cfgWa = srcCfg.getAttribute('data-wa') || '';
  var cfgChat = srcCfg.getAttribute('data-chat') || '#';
  var cfgQLabel = srcCfg.getAttribute('data-qlabel') || 'Открыть чат';

  function wishFind(id) { for (var i = 0; i < wish.length; i++) if (String(wish[i].id) === String(id)) return i; return -1; }
  function wishMessage() {
    var noteEl = $('[data-wl-note]');
    var note = noteEl ? noteEl.value.trim() : '';
    var lines = [];
    lines.push('Здравствуйте! Пишу с сайта «' + brandName + '».');
    if (wish.length) {
      lines.push('Меня заинтересовало:');
      wish.forEach(function (w, i) { lines.push((i + 1) + ') ' + w.name); });
    } else {
      lines.push('Хочу подобрать букет — подскажите, пожалуйста.');
    }
    if (note) lines.push('Комментарий: ' + note);
    return lines.join('\n');
  }
  function renderWish() {
    $$('[data-wish-count]').forEach(function (b) { b.textContent = wish.length; });
    $$('.wfab').forEach(function (f) { f.classList.toggle('has', wish.length > 0); });
    syncWishButtons();
    var list = $('[data-wl-list]');
    var msgEl = $('[data-wl-msg]');
    var link = $('[data-wl-link]');
    var form = $('.wl__form');
    if (list) {
      if (!wish.length) {
        list.innerHTML = '<p class="wl__empty">Пока пусто. Откройте карточку в каталоге и нажмите «Добавить в подборку».</p>';
        if (form) form.hidden = true;
      } else {
        list.innerHTML = wish.map(function (w, i) {
          return '<div class="wl__i"><b>' + escapeHtml(w.name) + '</b><button type="button" data-wl-rm="' + i + '" aria-label="Убрать">×</button></div>';
        }).join('');
        if (form) form.hidden = false;
      }
    }
    var sub = $('[data-wish-sub]');
    if (sub) sub.textContent = wish.length ? 'Проверьте список, добавьте комментарий — и отправляйте одним сообщением.' : 'Отметьте понравившиеся услуги в каталоге — отправим их одним сообщением.';
    var m = wishMessage();
    if (msgEl) msgEl.textContent = m;
    if (link) link.href = cfgWa ? 'https://wa.me/' + cfgWa + '?text=' + encodeURIComponent(m) : cfgChat;
  }
  function escapeHtml(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function syncWishButtons() {
    $$('[data-wish-add]').forEach(function (b) {
      var on = wishFind(b.getAttribute('data-id')) >= 0;
      b.textContent = on ? '✓ В подборке — убрать' : '＋ Добавить в подборку';
    });
  }
  var wishSheet = $('#wish');
  function openWish() { if (!wishSheet) return; renderWish(); wishSheet.classList.add('is-on'); wishSheet.setAttribute('aria-hidden', 'false'); doc.classList.add('sheet-open'); }
  function closeWish() { if (!wishSheet) return; wishSheet.classList.remove('is-on'); wishSheet.setAttribute('aria-hidden', 'true'); doc.classList.remove('sheet-open'); }
  $$('[data-wish-open]').forEach(function (b) { b.addEventListener('click', openWish); });
  if (wishSheet) {
    wishSheet.addEventListener('click', function (e) { if (e.target === wishSheet) closeWish(); });
    var wc = $('[data-wish-close]', wishSheet); if (wc) wc.addEventListener('click', closeWish);
    var cl = $('[data-wish-clear]', wishSheet);
    if (cl) cl.addEventListener('click', function () { wish = []; wishSave(); renderWish(); toast('Подборка очищена'); });
    var note = $('[data-wl-note]', wishSheet);
    if (note) note.addEventListener('input', function () { var msgEl = $('[data-wl-msg]'); var m = wishMessage(); if (msgEl) msgEl.textContent = m; var link = $('[data-wl-link]'); if (link) link.href = cfgWa ? 'https://wa.me/' + cfgWa + '?text=' + encodeURIComponent(m) : cfgChat; });
  }
  document.addEventListener('click', function (e) {
    var add = e.target && e.target.closest ? e.target.closest('[data-wish-add]') : null;
    if (add) {
      var id = add.getAttribute('data-id'), name = add.getAttribute('data-name') || 'Услуга';
      var i = wishFind(id);
      if (i >= 0) { wish.splice(i, 1); toast('Убрано из подборки'); }
      else { wish.push({ id: id, name: name }); toast('Добавлено в подборку'); }
      wishSave(); renderWish();
      return;
    }
    var rm = e.target && e.target.closest ? e.target.closest('[data-wl-rm]') : null;
    if (rm) { wish.splice(+rm.getAttribute('data-wl-rm'), 1); wishSave(); renderWish(); return; }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (sheetOpen) closeSheet();
    if (wishSheet && wishSheet.classList.contains('is-on')) closeWish();
  });
  renderWish();

  /* ---------- copy buttons ---------- */
  function copyText(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
    return new Promise(function (res, rej) {
      try {
        var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); res();
      } catch (er) { rej(er); }
    });
  }
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var sel = b.getAttribute('data-copy');
      var sc = b.closest('.sheet') || document;
      var el = sc.querySelector(sel) || document.querySelector(sel);
      if (!el) return;
      var txt = el.value || el.textContent || '';
      copyText(txt).then(function () {
        var t = b.textContent; b.textContent = 'Скопировано';
        toast('Текст скопирован — вставьте его в чат');
        setTimeout(function () { b.textContent = t; }, 1600);
      }, function () { toast('Не удалось скопировать — выделите текст вручную'); });
    });
  });

  /* ---------- vcard + share ---------- */
  $$('[data-vcard]').forEach(function (b) {
    b.addEventListener('click', function () {
      var tel = '';
      var tl = $('.hdr__tel'); if (tl) tel = tl.textContent.replace(/[^\d+]/g, '');
      var addr = '';
      var sc = $('.cont__map .scr'); if (sc) addr = sc.textContent.trim();
      var v = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + brandName, 'ORG:' + brandName, tel ? 'TEL;TYPE=WORK,VOICE:' + tel : '', addr ? 'ADR;TYPE=WORK:;;' + addr + ';Красноярск;;;Россия' : '', 'URL:' + location.href, 'END:VCARD'].filter(Boolean).join('\r\n');
      try {
        var blob = new Blob([v], { type: 'text/vcard;charset=utf-8' });
        var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = brandName.replace(/[^\wа-яёА-ЯЁ-]+/g, '-') + '.vcf';
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        toast('Контакт сохранён в файл .vcf');
      } catch (e) { toast('Не удалось сохранить контакт'); }
    });
  });
  $$('[data-share]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({ title: document.title, url: location.href }).catch(function () {});
      } else {
        copyText(location.href).then(function () { toast('Ссылка на сайт скопирована'); }, function () { toast('Скопируйте адрес из строки браузера'); });
      }
    });
  });

  /* ---------- 3D ring carousel ---------- */
  $$('[data-ring]').forEach(function (root) {
    var stage = root.querySelector('[data-ring-stage]');
    var vp = root.querySelector('.ring__vp');
    if (!stage || !vp) return;
    var cards = $$('.ring__card', stage);
    var N = cards.length;
    if (N < 3) return;
    var STEP = 360 / N;
    var dotsBox = root.querySelector('.ring__dots');
    var dots = [];
    var rot = 0, idx = -1, anim = null, animStart = 0, animFrom = 0, animTo = 0, animDur = 0;
    var dragging = false, moved = false, startX = 0, startRot = 0, lastX = 0, lastT = 0, vel = 0;
    var idleAt = 0, lastFrame = 0, autoSpeed = RM ? 0 : 3.4;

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
      var cw = w < 640 ? Math.max(212, Math.min(268, w - 84)) : (w < 1100 ? 292 : 340);
      var ch = Math.round(cw * 1.32);
      root.style.setProperty('--cw', cw + 'px');
      root.style.setProperty('--ch', ch + 'px');
      var R = Math.round((cw / 2) / Math.tan(Math.PI / N));
      root.style.setProperty('--R', R + 'px');
      cards.forEach(function (c, i) { c.style.transform = 'rotateY(' + (i * STEP).toFixed(2) + 'deg) translateZ(' + R + 'px)'; });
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
        if (e.target && e.target.closest && e.target.closest('[data-wish-add]')) return;
        if (e.target && e.target.closest && e.target.closest('a,button')) { e.stopPropagation(); return; }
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

  /* ---------- hero 3D tilt + sheen ---------- */
  var hero = $('.hero');
  var heroFrame = hero ? $('[data-hero-frame]', hero) : null;
  if (hero && heroFrame && FINE) {
    var hx = 0, hy = 0, hxT = 0, hyT = 0, hOn = false, hRaf = null;
    var hLoop = function () {
      hx += (hxT - hx) * 0.12; hy += (hyT - hy) * 0.12;
      heroFrame.style.transform = 'perspective(1200px) rotateY(' + (hx * 9).toFixed(2) + 'deg) rotateX(' + (-hy * 7).toFixed(2) + 'deg)';
      heroFrame.style.setProperty('--hx', (50 + hx * 110).toFixed(1) + '%');
      heroFrame.style.setProperty('--hy', (35 + hy * 80).toFixed(1) + '%');
      if (hOn || Math.abs(hxT - hx) > 0.001 || Math.abs(hyT - hy) > 0.001) hRaf = requestAnimationFrame(hLoop);
      else hRaf = null;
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

  /* ---------- custom cursor ---------- */
  if (FINE) {
    var cur = $('[data-cur]'), curd = $('[data-curd]');
    var mx = -100, my = -100, cx = -100, cy = -100, cRaf = null;
    var cLoop = function () {
      cx += (mx - cx) * 0.18; cy += (my - cy) * 0.18;
      if (cur) cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      if (curd) curd.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      if (Math.abs(mx - cx) > 0.4 || Math.abs(my - cy) > 0.4) cRaf = requestAnimationFrame(cLoop); else cRaf = null;
    };
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY;
      if (curd) curd.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      if (!cRaf) cRaf = requestAnimationFrame(cLoop);
      if (cur) cur.classList.toggle('is-big', !!(e.target && e.target.closest && e.target.closest('a,button,.ring__card,.gt,.stat,.qopt,.chip,summary,input,select,textarea')));
    }, { passive: true });
    document.addEventListener('pointerleave', function () { if (cur) cur.style.opacity = '0'; if (curd) curd.style.opacity = '0'; });
    document.addEventListener('pointerenter', function () { if (cur) cur.style.opacity = '1'; if (curd) curd.style.opacity = '1'; });
  }

  /* ---------- parallax ---------- */
  var pars = $$('[data-par]');
  if (pars.length && !RM) {
    var pTick = false;
    var parRun = function () {
      pTick = false;
      var vh = window.innerHeight || 800;
      pars.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 300) return;
        var sp = parseFloat(el.getAttribute('data-par')) || 0.1;
        var off = (r.top + r.height / 2 - vh / 2) * -sp;
        if (off > 40) off = 40; if (off < -60) off = -60;
        el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
      });
    };
    window.addEventListener('scroll', function () { if (!pTick) { pTick = true; requestAnimationFrame(parRun); } }, { passive: true });
    window.addEventListener('resize', parRun);
    parRun();
  }

  /* ---------- tilt + magnetic + ripple ---------- */
  if (FINE) {
    var tiltSel = '[data-tilt], .stat, .rev, .gt';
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
      t.style.transform = 'perspective(900px) rotateX(' + (-py * 5).toFixed(2) + 'deg) rotateY(' + (px * 6.5).toFixed(2) + 'deg)';
    }, { passive: true });
    document.addEventListener('pointerleave', function () { if (activeT) { activeT.classList.remove('fx-tilt-on'); activeT.style.transform = ''; activeT = null; } });

    $$('.btn, .cbtn, .hdr__cta, .hdr__wish, .wfab, .qopt, .chip, .tb').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var r = b.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
        var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = 'translate3d(' + (dx * 6).toFixed(1) + 'px,' + (dy * 4).toFixed(1) + 'px,0)';
      });
      b.addEventListener('pointerleave', function () { b.style.transform = ''; });
    });
  }
  if (!RM) {
    document.addEventListener('pointerdown', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.btn, .cbtn, .hdr__cta, .qopt, .chip, .tb, .hdr__wish, .wfab') : null;
      if (!b) return;
      var cs = window.getComputedStyle(b);
      if (cs.position === 'static') b.style.position = 'relative';
      if (cs.overflow !== 'hidden') b.style.overflow = 'hidden';
      var r = b.getBoundingClientRect(); var d = Math.max(r.width, r.height) * 1.6;
      var s = document.createElement('span'); s.className = 'fx-rip';
      s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
      b.appendChild(s);
      setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 680);
    });
  }

  /* ---------- petals canvas ---------- */
  (function () {
    var cv = $('[data-petals]');
    if (!cv || RM) return;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var host = cv.parentNode.parentNode; /* .hero */
    var W = 0, H = 0, DPR = Math.min(2, window.devicePixelRatio || 1);
    var cs = getComputedStyle(document.documentElement);
    function hexRgb(h) { h = String(h || '').trim().replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); if (isNaN(n)) return [212, 175, 55]; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    var cA = hexRgb(cs.getPropertyValue('--acc')), cB = hexRgb(cs.getPropertyValue('--acc2'));
    var petals = [], COUNT = 0;
    function make() {
      petals = [];
      COUNT = Math.max(12, Math.min(34, Math.round(W / 46)));
      for (var i = 0; i < COUNT; i++) petals.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 5 + Math.random() * 9, vy: 0.25 + Math.random() * 0.55, vx: -0.25 + Math.random() * 0.5,
        rot: Math.random() * Math.PI * 2, vr: -0.012 + Math.random() * 0.024,
        ph: Math.random() * Math.PI * 2, sw: 0.4 + Math.random() * 0.9,
        c: Math.random() > 0.5 ? cA : cB, a: 0.25 + Math.random() * 0.4
      });
    }
    function resize() {
      var r = host.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      make();
    }
    var visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.01 }).observe(host);
    }
    var last = 0;
    function draw(ts) {
      requestAnimationFrame(draw);
      if (!visible || document.hidden) return;
      var dt = Math.min(40, ts - (last || ts)); last = ts;
      if (dt <= 0) return;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < petals.length; i++) {
        var p = petals[i];
        p.ph += 0.012;
        p.x += (p.vx + Math.sin(p.ph) * p.sw * 0.35) * dt * 0.06;
        p.y += p.vy * dt * 0.045;
        p.rot += p.vr * dt * 0.06;
        if (p.y > H + 24) { p.y = -18; p.x = Math.random() * W; }
        if (p.x < -24) p.x = W + 20; else if (p.x > W + 24) p.x = -20;
        var sq = Math.abs(Math.cos(p.ph)) * 0.75 + 0.25;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, sq);
        ctx.beginPath();
        ctx.moveTo(0, -p.r);
        ctx.bezierCurveTo(p.r * 0.95, -p.r * 0.55, p.r * 0.8, p.r * 0.7, 0, p.r);
        ctx.bezierCurveTo(-p.r * 0.8, p.r * 0.7, -p.r * 0.95, -p.r * 0.55, 0, -p.r);
        ctx.fillStyle = 'rgba(' + p.c[0] + ',' + p.c[1] + ',' + p.c[2] + ',' + p.a.toFixed(3) + ')';
        ctx.fill();
        ctx.restore();
      }
    }
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(draw);
  })();

  /* ---------- scroll spy (rail + nav) ---------- */
  (function () {
    var railLinks = $$('[data-rail] a');
    var navLinks = $$('[data-nav] a');
    var secs = [];
    railLinks.forEach(function (a) { var el = $('#' + a.getAttribute('data-spy')); if (el) secs.push({ id: a.getAttribute('data-spy'), el: el, a: a }); });
    navLinks.forEach(function (a) { var id = (a.getAttribute('href') || '').slice(1); var f = secs.filter(function (s) { return s.id === id; })[0]; if (!f) { var el = document.getElementById(id); if (el) secs.push({ id: id, el: el, a: a }); } });
    function spy() {
      var y = (window.pageYOffset || 0) + window.innerHeight * 0.36;
      var curId = '';
      secs.forEach(function (s) { var top = s.el.getBoundingClientRect().top + window.pageYOffset; if (top <= y) curId = s.id; });
      secs.forEach(function (s) { s.a.classList.toggle('on', s.id === curId); });
    }
    var sT = false;
    window.addEventListener('scroll', function () { if (!sT) { sT = true; requestAnimationFrame(function () { sT = false; spy(); }); } }, { passive: true });
    spy();
  })();

  /* ---------- quiz ---------- */
  $$('[data-quiz]').forEach(function (root) {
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
    $$('.qopt', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var q = b.getAttribute('data-q'), v = b.getAttribute('data-v') || '';
        if (q === 'occ') {
          occ = v;
          $$('.qopt', step1).forEach(function (x) { x.classList.remove('is-on'); });
          b.classList.add('is-on');
          step1.hidden = true; step2.hidden = false;
        } else {
          bud = v;
          $$('.qopt', step2).forEach(function (x) { x.classList.remove('is-on'); });
          b.classList.add('is-on');
          build();
          step2.hidden = true; res.hidden = false;
        }
      });
    });
    if (back) back.addEventListener('click', function () {
      occ = ''; bud = '';
      $$('.qopt', root).forEach(function (x) { x.classList.remove('is-on'); });
      step2.hidden = true; res.hidden = true; step1.hidden = false;
    });
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var txt = msgEl ? msgEl.textContent : '';
      copyText(txt).then(function () { var t = copyBtn.textContent; copyBtn.textContent = 'Скопировано'; toast('Текст скопирован — вставьте его в чат'); setTimeout(function () { copyBtn.textContent = t; }, 1500); }, function () {});
    });
    if (link) { var sp = link.querySelector('span'); if (sp) sp.textContent = qlabel; }
  });

  /* ---------- budget calculator ---------- */
  $$('[data-budget]').forEach(function (root) {
    var rng = root.querySelector('input[type="range"]');
    var out = root.querySelector('[data-bout]');
    var res = root.querySelector('[data-bres]');
    var msgEl = root.querySelector('[data-bmsg]');
    var link = root.querySelector('[data-blink]');
    if (!rng) return;
    var wa = root.getAttribute('data-wa') || '';
    var chat = root.getAttribute('data-chat') || '#';
    var qlabel = root.getAttribute('data-qlabel') || 'Открыть чат';
    var prices = [];
    try { prices = JSON.parse(root.getAttribute('data-prices') || '[]'); } catch (e) {}
    function upd() {
      var v = +rng.value;
      var mn = +rng.min, mx = +rng.max;
      rng.style.setProperty('--p', (((v - mn) / (mx - mn)) * 100).toFixed(1) + '%');
      if (out) out.textContent = fmt(v) + ' ₽';
      var cnt = 0;
      for (var i = 0; i < prices.length; i++) if (prices[i] <= v) cnt++;
      var msg = 'Здравствуйте! Бюджет до ' + fmt(v) + ' ₽ — подскажите, пожалуйста, какие букеты подойдут.';
      if (res) {
        res.innerHTML = cnt
          ? 'В прайсе <b>' + cnt + '</b> ' + plural(cnt, 'позиция', 'позиции', 'позиций') + ' до ' + fmt(v) + ' ₽ — подберём букет под эту сумму.'
          : 'Под эту сумму подберём букет индивидуально — напишите нам, и мы предложим варианты.';
      }
      if (msgEl) msgEl.textContent = msg;
      if (link) {
        link.href = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(msg) : chat;
        var sp = link.querySelector('span');
        if (sp) sp.textContent = qlabel;
      }
    }
    rng.addEventListener('input', upd);
    upd();
  });

  /* ---------- bouquet builder ---------- */
  $$('[data-bld]').forEach(function (root) {
    var sel = root.querySelector('[data-bld-item]');
    var cardInp = root.querySelector('[data-bld-card]');
    var whenBox = root.querySelector('[data-bld-when]');
    var oItem = root.querySelector('[data-bo-item]');
    var oCard = root.querySelector('[data-bo-card]');
    var oWhen = root.querySelector('[data-bo-when]');
    var oPrice = root.querySelector('[data-bo-price]');
    var msgEl = root.querySelector('[data-bld-msg]');
    var link = root.querySelector('[data-bld-link]');
    if (!msgEl) return;
    var wa = root.getAttribute('data-wa') || '';
    var chat = root.getAttribute('data-chat') || '#';
    var qlabel = root.getAttribute('data-qlabel') || 'Открыть чат';
    var when = 'сегодня';
    function upd() {
      var opt = sel && sel.options[sel.selectedIndex];
      var name = opt && opt.value ? opt.value : '';
      var ptxt = opt && opt.value ? (opt.getAttribute('data-ptxt') || '') : '';
      var pnum = opt && opt.value ? parseInt(opt.getAttribute('data-price') || '0', 10) : 0;
      var card = cardInp ? cardInp.value.trim() : '';
      if (oItem) oItem.textContent = name || 'Подскажите, что подойдёт';
      if (oCard) oCard.textContent = card || '—';
      if (oWhen) oWhen.textContent = when;
      if (oPrice) oPrice.textContent = pnum ? fmt(pnum) + ' ₽' : 'по запросу';
      var lines = ['Здравствуйте! Хочу заказать букет' + (name ? ': «' + name + '»' + (ptxt ? ' (' + ptxt + ')' : '') : ' — подскажите, что подойдёт') + '.'];
      if (card) lines.push('Текст открытки: «' + card + '».');
      lines.push('Когда нужно: ' + when + '.');
      lines.push('Подскажите, пожалуйста, по наличию и стоимости.');
      var m = lines.join('\n');
      msgEl.textContent = m;
      if (link) link.href = wa ? 'https://wa.me/' + wa + '?text=' + encodeURIComponent(m) : chat;
    }
    if (sel) sel.addEventListener('change', upd);
    if (cardInp) cardInp.addEventListener('input', upd);
    if (whenBox) whenBox.addEventListener('click', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('.chip') : null;
      if (!c) return;
      $$('.chip', whenBox).forEach(function (x) { x.classList.toggle('on', x === c); });
      when = c.getAttribute('data-v') || 'сегодня';
      upd();
    });
    if (link) { var sp = link.querySelector('span'); if (sp) sp.textContent = qlabel; }
    upd();
  });

  /* ---------- reviews slider ---------- */
  $$('[data-revs]').forEach(function (root) {
    var vp = root.querySelector('[data-revs-vp]');
    if (!vp) return;
    var card = vp.querySelector('.rev');
    function step() { return card ? card.getBoundingClientRect().width + 16 : 320; }
    var p = root.querySelector('[data-revs-prev]'), n = root.querySelector('[data-revs-next]');
    if (p) p.addEventListener('click', function () { vp.scrollBy({ left: -step(), behavior: RM ? 'auto' : 'smooth' }); });
    if (n) n.addEventListener('click', function () { vp.scrollBy({ left: step(), behavior: RM ? 'auto' : 'smooth' }); });
  });
})();
