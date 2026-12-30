(function() {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // every page shares this file: each part below checks that its elements exist first
  var BASE = document.body.getAttribute('data-base') || '/';   // "/portfolio/" on GitHub Pages
  var PAGE = document.body.getAttribute('data-page') || '';
  function byId(id) { return document.getElementById(id); }
  var root = document.documentElement;
  function plainClick(e) { return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey; }

  /* ---------- Word reveal (sections, on scroll) ---------- */
  document.querySelectorAll('[data-split]').forEach(function(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.textContent = '';
    var step = Math.min(0.05, 1.2 / words.length);
    words.forEach(function(w, i) {
      var s = document.createElement('span');
      s.className = 'word-reveal';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w;
      s.style.animationDelay = (i * step) + 's';
      el.appendChild(s);
    });
  });

  /* ---------- Scroll-triggered reveals + count-up ---------- */
  function countUp(el) {
    var target = +el.getAttribute('data-count');
    if (reduceMotion) { el.textContent = target; return; }
    var start = null, dur = 1400;
    function tick(t) {
      if (!start) start = t;
      var p = Math.min(1, (t - start) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * e);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal, .split, .feature-photo').forEach(function(el) { el.classList.add('in'); });
    window.IntersectionObserver = function() { return { observe: function() {}, unobserve: function() {}, disconnect: function() {} }; };
  }
  var io = new IntersectionObserver(function(entries) {
    entries.forEach(function(en) {
      if (!en.isIntersecting) return;
      var el = en.target;
      el.classList.add('in');
      el.querySelectorAll('[data-count]').forEach(countUp);
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal, .split, .feature-photo').forEach(function(el, i) {
    // stagger siblings in grids
    if (el.classList.contains('reveal') && el.parentElement) {
      var sibs = Array.prototype.filter.call(el.parentElement.children, function(c) { return c.classList.contains('reveal'); });
      var idx = sibs.indexOf(el);
      if (idx > 0) el.style.transitionDelay = Math.min(idx * 0.08, 0.4) + 's';
    }
    io.observe(el);
  });

  /* ---------- Menu (below 1024px), the attack map (opt-in) and the nav's "More" ---------- */
  var burgerBtn = byId('burger-btn'), menuPanel = byId('menu-panel'), mapPanel = byId('map-panel');
  var openPanel = null, panelOpener = null;
  function panelEl(name) { return name === 'menu' ? menuPanel : name === 'map' ? mapPanel : null; }
  // name: 'menu', 'map' or null (close). focusFirst: move focus into the panel (when opened from the keyboard)
  function setPanel(name, opener, focusFirst) {
    if (name && !panelEl(name)) name = null;
    if (name === openPanel) return;
    var was = openPanel;
    openPanel = name;
    if (menuPanel) menuPanel.classList.toggle('open', name === 'menu');
    if (mapPanel) mapPanel.classList.toggle('open', name === 'map');
    if (burgerBtn) {
      burgerBtn.classList.toggle('open', !!name);
      burgerBtn.setAttribute('aria-label', name ? 'Close menu' : 'Open menu');
      burgerBtn.setAttribute('aria-expanded', String(name === 'menu'));
    }
    document.querySelectorAll('[data-open-map]').forEach(function(b) { b.setAttribute('aria-expanded', String(name === 'map')); });
    if (name && !was) panelOpener = opener || document.activeElement;
    if (name && focusFirst) {
      var first = panelEl(name).querySelector('a[aria-current]') || panelEl(name).querySelector('a');
      if (first) first.focus({ preventScroll: true });
    }
  }
  function setMenu(open) { setPanel(open ? 'menu' : null); }
  function closePanels(restoreFocus) {
    var o = panelOpener;
    setPanel(null);
    if (restoreFocus && o && o.focus && document.contains(o) && o.offsetParent !== null) o.focus({ preventScroll: true });
    else if (restoreFocus && burgerBtn && burgerBtn.offsetParent !== null) burgerBtn.focus({ preventScroll: true });
  }
  if (burgerBtn) burgerBtn.addEventListener('click', function(e) {
    if (openPanel) closePanels(false); else setPanel('menu', burgerBtn, e.detail === 0); // detail 0: Enter / Space
  });
  document.querySelectorAll('[data-open-map]').forEach(function(b) {
    b.addEventListener('click', function(e) {
      if (openPanel === 'map') return closePanels(false);
      setPanel('map', openPanel === 'menu' ? burgerBtn : b, e.detail === 0);
    });
  });
  document.querySelectorAll('[data-open-menu]').forEach(function(b) {
    b.addEventListener('click', function(e) { setPanel('menu', burgerBtn, e.detail === 0); });
  });
  document.querySelectorAll('[data-close-map]').forEach(function(b) {
    b.addEventListener('click', function() { closePanels(true); });
  });
  // a link to this same page (Contact on the home page) closes the menu as it scrolls
  if (menuPanel) menuPanel.addEventListener('click', function(e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (a && a.pathname === location.pathname) setPanel(null);
  });
  var more = document.querySelector('.sn-more'); // the nav's "More" (a <details>)
  document.addEventListener('keydown', function(e) {
    if (e.key !== 'Escape') return;
    if (more && more.open) { more.open = false; more.querySelector('summary').focus(); return; }
    if (openPanel) closePanels(true);
  });
  document.addEventListener('click', function(e) {
    var t = e.target;
    if (more && more.open && !more.contains(t)) more.open = false;
    if (openPanel && !panelEl(openPanel).contains(t) && !(t.closest && t.closest('#burger-btn, [data-open-map], [data-open-menu]'))) setPanel(null);
  });
  document.addEventListener('focusin', function(e) { // tabbing away closes whatever is open
    var t = e.target;
    if (more && more.open && !more.contains(t)) more.open = false;
    if (openPanel && !panelEl(openPanel).contains(t) && !(t.closest && t.closest('#burger-btn, [data-open-map], [data-open-menu]'))) setPanel(null);
  });

  /* ---------- Going to another page: time stops for a split second (freeze + invert), then the page turns ---------- */
  function go(href, plain) {
    var url = new URL(href, location.href);
    if (url.pathname === location.pathname) { // same page (e.g. /#contact from the home page): just scroll there
      setMenu(false); root.classList.remove('freeze');
      var t = url.hash && document.getElementById(url.hash.slice(1));
      if (t) { t.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }); history.replaceState(null, '', url.hash); }
      else window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      return;
    }
    if (reduceMotion || plain) { location.href = url.href; return; }
    root.classList.add('tstop');
    setTimeout(function() { location.href = url.href; }, 220);
  }
  // every link to another page of the site turns the page this way (new tabs, downloads and files open as usual)
  document.addEventListener('click', function(e) {
    if (e.defaultPrevented || !plainClick(e)) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || url.pathname.indexOf(BASE) !== 0) return;
    if (!/(\/|\.html)$/.test(url.pathname)) return;
    e.preventDefault();
    go(url.href);
  });

  /* ---------- Attack-map menu: pivot to a page, mark visited pages OWNED ---------- */
  var mm = byId('mm'), pivotSvg = byId('mm-pivot'), owned = [];
  try { owned = JSON.parse(localStorage.getItem('jr-owned') || '[]'); } catch (e) {}
  if (!Array.isArray(owned)) owned = [];
  function renderOwned() {
    if (!mm) return;
    var nodes = mm.querySelectorAll('.mm-node'), n = 0;
    nodes.forEach(function(a) {
      var on = owned.indexOf(a.getAttribute('data-page')) > -1;
      a.classList.toggle('owned', on); if (on) n++;
    });
    mm.querySelectorAll('.mm-edges line').forEach(function(l) {
      l.classList.toggle('pwn', owned.indexOf(l.getAttribute('data-a')) > -1 && owned.indexOf(l.getAttribute('data-b')) > -1);
    });
    var label = n + '/' + nodes.length;
    document.querySelectorAll('.owned-count').forEach(function(c) { c.innerHTML = label + '<span class="ow-word"> owned</span>'; });
    document.querySelectorAll('.owned-badge').forEach(function(b) {
      b.setAttribute('aria-label', 'Attack map: ' + n + ' of ' + nodes.length + ' pages owned. Open the map');
    });
  }
  function own(id) {
    if (!id || owned.indexOf(id) > -1) return;
    owned.push(id);
    try { localStorage.setItem('jr-owned', JSON.stringify(owned)); } catch (e) {}
    renderOwned();
  }
  if (mm && mm.querySelector('.mm-node[data-page="' + PAGE + '"]')) own(PAGE);
  renderOwned();
  var contactSec = byId('contact'); // the contact section on the home page counts once you've seen it
  if (contactSec && 'IntersectionObserver' in window) {
    var contactIO = new IntersectionObserver(function(en) { if (en[0].isIntersecting) { own('contact'); contactIO.disconnect(); } }, { threshold: 0.2 });
    contactIO.observe(contactSec);
  }
  function pivot(target, done) { // a short line from the host you're on to the one you picked
    var from = mm.querySelector('.mm-node[aria-current] .mm-dot') || mm.querySelector('.mm-attacker .mm-dot');
    var to = target.querySelector('.mm-dot');
    if (reduceMotion || !pivotSvg || !from || !to || from === to) return done();
    var box = mm.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    var x1 = a.left + a.width / 2 - box.left, y1 = a.top + a.height / 2 - box.top;
    var x2 = b.left + b.width / 2 - box.left, y2 = b.top + b.height / 2 - box.top;
    pivotSvg.innerHTML = '<line class="pv" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) +
      '" style="--len:' + Math.hypot(x2 - x1, y2 - y1).toFixed(1) + '"/>';
    target.classList.add('pivoting');
    setTimeout(done, 300);
  }
  if (mm) mm.addEventListener('click', function(e) {
    var a = e.target.closest && e.target.closest('.mm-node');
    if (!a || !plainClick(e)) return;
    e.preventDefault();
    pivot(a, function() { go(a.href); });
  });
  // coming back with the browser's back button: close the menu and clear the effects
  window.addEventListener('pageshow', function(e) {
    if (!e.persisted) return;
    root.classList.remove('freeze', 'tstop');
    setMenu(false);
    if (pivotSvg) pivotSvg.innerHTML = '';
    document.querySelectorAll('.mm-node.pivoting').forEach(function(a) { a.classList.remove('pivoting'); });
  });

  /* ---------- Hero (home page only): the avatar (drag / grab) and a light that follows the pointer ---------- */
  var hero = document.querySelector('.hero');
  (function() {
    if (!hero) return;
    hero.addEventListener('pointermove', function(e) {
      if (e.pointerType !== 'mouse') return;
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--cx', (e.clientX - r.left) + 'px'); hero.style.setProperty('--cy', (e.clientY - r.top) + 'px');
    });
    var card = document.getElementById('who-card');
    var av = document.getElementById('av');
    if (!card || !av) return;
    var canvas = av.querySelector('.av-canvas');
    var eyesEls = {}, mouthEls = {};
    av.querySelectorAll('[data-eyes]').forEach(function(el) { eyesEls[el.getAttribute('data-eyes')] = el; });
    av.querySelectorAll('[data-mouth]').forEach(function(el) { mouthEls[el.getAttribute('data-mouth')] = el; });

    var active = false, frozen = false, running = false, lastFrame = null;
    var hovering = false, dragging = false, blinking = false;
    var temp = null, tempUntil = 0, tempTimer = null, blinkTimer = null, hoverAt = 0, hoverTimer = null;
    var S = { x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0, sc: 1, vsc: 0, sq: 0, vsq: 0, px: 0, py: 0, tpx: 0, tpy: 0 };
    var drag = null, B = { x0: -1e4, x1: 1e4, y0: -1e4, y1: 1e4 };
    var curEyes = 'idle', curMouth = 'grin', restMouth = 'grin', restTimer = null;
    var HELD = 0.82; // size while you're holding him
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    // expressions: one eyes layer + one mouth layer visible at a time
    function setFace(e, m) {
      if (e !== curEyes) { eyesEls[curEyes].classList.remove('on'); eyesEls[e].classList.add('on'); curEyes = e; }
      if (m !== curMouth) { mouthEls[curMouth].classList.remove('on'); mouthEls[m].classList.add('on'); curMouth = m; }
    }
    function renderFace() {
      if (frozen) return;
      var e = 'idle', m = restMouth, t = temp && Date.now() < tempUntil;
      if (t) { e = temp[0]; m = temp[1]; }                                     // laugh after a grab / throw
      else if (dragging) { e = 'happy'; m = 'flat'; }                          // held: screwed-up eyes, tight mouth
      else if (hovering && Date.now() - hoverAt < 1400) { m = 'o'; }           // pointer moving over him: "ooh"
      if (blinking && !t && !dragging) e = 'blink';
      setFace(e, m);
    }
    function showTemp(e, m, ms) {
      temp = [e, m]; tempUntil = Date.now() + ms; renderFace();
      clearTimeout(tempTimer); tempTimer = setTimeout(function() { temp = null; renderFace(); }, ms);
    }
    function poke() { // any interaction starts his resting cycle again from the grin
      restMouth = 'grin'; scheduleRest();
    }
    function scheduleBlink() {
      clearTimeout(blinkTimer);
      if (!active || reduceMotion) return;
      blinkTimer = setTimeout(function() {
        if (!frozen && !dragging && !temp && !reduceMotion) {
          blinking = true; renderFace();
          setTimeout(function() { blinking = false; renderFace(); }, 120);
        }
        scheduleBlink();
      }, 3000 + Math.random() * 3000);
    }
    // at rest he cycles: big grin -> closed smile -> plain face, 3 s each
    var REST = ['grin', 'smile', 'flat'], REST_MS = 3000;
    function scheduleRest() {
      clearTimeout(restTimer);
      if (!active) return;
      restTimer = setTimeout(function() {
        if (!frozen) { restMouth = REST[(REST.indexOf(restMouth) + 1) % REST.length]; renderFace(); }
        scheduleRest();
      }, REST_MS);
    }

    // physics: springs while released, direct manipulation while held
    function apply() {
      var sx = S.sc * (1 + 0.1 * S.sq), sy = S.sc * (1 - 0.1 * S.sq);
      av.style.transform = 'translate3d(' + S.x.toFixed(2) + 'px,' + S.y.toFixed(2) + 'px,0) rotate(' + S.rot.toFixed(2) + 'deg) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
      canvas.style.setProperty('--px', S.px.toFixed(3));
      canvas.style.setProperty('--py', S.py.toFixed(3));
    }
    function spring(pos, vel, target, k, c, dt) { vel += (-k * (pos - target) - c * vel) * dt; return [pos + vel * dt, vel]; }
    function step(t) {
      if (!active || frozen) { running = false; lastFrame = null; return; }
      var dt = lastFrame === null ? 1 / 60 : Math.min(1 / 30, (t - lastFrame) / 1000), r;
      lastFrame = t;
      if (dragging) { // held: he shrinks in your grip and leans the way he's pulled
        S.rot += (drag.rotT - S.rot) * Math.min(1, dt * 14);
        S.sc += (HELD - S.sc) * Math.min(1, dt * 20);
        drag.rotT *= Math.pow(0.03, dt); // ease the tilt back when the pointer stops
      } else {        // let go: he flies home and pops back to full size with a little overshoot
        r = spring(S.x, S.vx, 0, 240, 17, dt); S.x = r[0]; S.vx = r[1];
        r = spring(S.y, S.vy, 0, 240, 17, dt); S.y = r[0]; S.vy = r[1];
        if (S.x < B.x0 || S.x > B.x1) { S.x = clamp(S.x, B.x0, B.x1); S.vx *= -0.4; }
        if (S.y < B.y0 || S.y > B.y1) { S.y = clamp(S.y, B.y0, B.y1); S.vy *= -0.4; }
        r = spring(S.rot, S.vrot, 0, 160, 12, dt); S.rot = r[0]; S.vrot = r[1];
        r = spring(S.sc, S.vsc, 1, 300, 13, dt); S.sc = r[0]; S.vsc = r[1];
      }
      r = spring(S.sq, S.vsq, 0, 520, 16, dt); S.sq = r[0]; S.vsq = r[1];
      S.px += (S.tpx - S.px) * Math.min(1, dt * 10); S.py += (S.tpy - S.py) * Math.min(1, dt * 10);
      apply();
      var rest = !dragging && Math.abs(S.x) + Math.abs(S.y) < 0.05 && Math.abs(S.vx) + Math.abs(S.vy) < 0.05 &&
        Math.abs(S.rot) < 0.02 && Math.abs(S.vrot) < 0.05 && Math.abs(S.sc - 1) < 0.0005 && Math.abs(S.vsc) < 0.005 &&
        Math.abs(S.sq) < 0.001 && Math.abs(S.vsq) < 0.01 && Math.abs(S.tpx - S.px) + Math.abs(S.tpy - S.py) < 0.004;
      if (rest) {
        S.x = S.y = S.vx = S.vy = S.rot = S.vrot = S.vsc = S.sq = S.vsq = 0; S.sc = 1; S.px = S.tpx; S.py = S.tpy;
        apply(); running = false; lastFrame = null; return;
      }
      requestAnimationFrame(step);
    }
    function kick() { if (!running && active && !frozen) { running = true; lastFrame = null; requestAnimationFrame(step); } }
    function home() { // reduced motion: fade out, jump home, fade back in
      av.classList.add('av-fade');
      setTimeout(function() { S.x = S.y = S.rot = S.sq = 0; S.sc = 1; apply(); av.classList.remove('av-fade'); }, 160);
    }
    function squish() { // a grab / Enter: dip, pop back with a squash, and laugh
      poke(); showTemp('laugh', 'laugh', 600);
      if (reduceMotion) return;
      S.sc = Math.min(S.sc, 0.86); S.vsc = 0; S.sq = 1; S.vsq = 0; kick();
    }

    // DRAG + GRAB (pointer events)
    av.addEventListener('pointerdown', function(e) {
      e.stopPropagation();
      if (!active || frozen || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      try { av.setPointerCapture(e.pointerId); } catch (err) {}
      var sr = av.offsetParent.getBoundingClientRect(), h = hero.getBoundingClientRect();
      var L = sr.left + av.offsetLeft, T = sr.top + av.offsetTop;
      B = { x0: h.left - L, x1: h.right - (L + av.offsetWidth), y0: h.top - T, y1: h.bottom - (T + av.offsetHeight) };
      var now = performance.now();
      drag = { id: e.pointerId, ox: e.clientX - S.x, oy: e.clientY - S.y, x0: e.clientX, y0: e.clientY, t0: now, moved: false, rotT: S.rot, samples: [[now, e.clientX, e.clientY]] };
      dragging = true; S.vx = S.vy = 0;
      av.classList.add('dragging'); hero.classList.add('av-grabbing');
      poke(); renderFace();
      if (!reduceMotion) kick(); // reduced motion: the avatar just follows the pointer, no lift or tilt
    });
    av.addEventListener('pointermove', function(e) {
      if (!drag || e.pointerId !== drag.id || frozen) return;
      var now = performance.now();
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 5) drag.moved = true;
      S.x = clamp(e.clientX - drag.ox, B.x0, B.x1);
      S.y = clamp(e.clientY - drag.oy, B.y0, B.y1);
      drag.samples.push([now, e.clientX, e.clientY]);
      while (drag.samples.length > 2 && now - drag.samples[0][0] > 100) drag.samples.shift();
      var prev = drag.samples[drag.samples.length - 2];
      if (!reduceMotion) drag.rotT = clamp((e.clientX - prev[1]) / Math.max(1, now - prev[0]) * 10, -16, 16);
      if (reduceMotion) apply(); else kick();
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      if (e) e.stopPropagation();
      var d = drag, now = performance.now();
      drag = null; dragging = false;
      av.classList.remove('dragging'); hero.classList.remove('av-grabbing');
      try { av.releasePointerCapture(d.id); } catch (err) {}
      var a = d.samples[0], b = d.samples[d.samples.length - 1], span = Math.max(16, b[0] - a[0]);
      var fresh = now - b[0] < 80;
      var vx = fresh ? (b[1] - a[1]) / span * 1000 : 0, vy = fresh ? (b[2] - a[2]) / span * 1000 : 0;
      if (!d.moved && now - d.t0 < 300) { poke(); showTemp('laugh', 'laugh', 600); if (!reduceMotion) { S.sq = 1; S.vsq = 0; } } // GRAB: quick click / tap
      else showTemp('laugh', 'laugh', 750);                                 // DRAG: laughs all the way home
      if (reduceMotion) { if (d.moved) home(); }
      else { S.vx = clamp(vx, -2600, 2600); S.vy = clamp(vy, -2600, 2600); S.vrot += clamp(vx / 40, -60, 60); kick(); }
      renderFace(); poke();
    }
    av.addEventListener('pointerup', endDrag);
    av.addEventListener('pointercancel', endDrag);
    av.addEventListener('lostpointercapture', endDrag);
    av.addEventListener('click', function(e) { e.stopPropagation(); });
    function hoverMove() { // the "o" face lasts while the pointer keeps moving over him
      hoverAt = Date.now(); renderFace();
      clearTimeout(hoverTimer); hoverTimer = setTimeout(renderFace, 1450);
    }
    av.addEventListener('pointerenter', function(e) { if (e.pointerType === 'mouse') { hovering = true; poke(); hoverMove(); } });
    av.addEventListener('pointermove', function(e) { if (hovering && !drag && e.pointerType === 'mouse' && Date.now() - hoverAt > 120) hoverMove(); });
    av.addEventListener('pointerleave', function() { hovering = false; clearTimeout(hoverTimer); renderFace(); });

    // the doodles under him do what they say
    card.querySelector('.d-grab').addEventListener('click', function() { if (active && !frozen) squish(); });
    card.querySelector('.d-drag').addEventListener('click', function() {
      if (!active || frozen) return;
      poke(); showTemp('happy', 'flat', 450);
      setTimeout(function() { if (active && !frozen && !dragging) showTemp('laugh', 'laugh', 500); }, 450);
      if (!reduceMotion) { S.vx -= 700; S.vy += 600; S.vrot -= 140; S.sc = Math.min(S.sc, 0.9); kick(); }
    });

    // keyboard: Enter / Space squish, arrows nudge (then it springs back)
    av.addEventListener('keydown', function(e) {
      if (!active || frozen) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); squish(); return; }
      var dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!dir) return;
      e.preventDefault(); poke();
      showTemp('laugh', 'laugh', 450);
      if (reduceMotion) return;
      B = { x0: -1e4, x1: 1e4, y0: -1e4, y1: 1e4 };
      S.vx += dir[0] * 900; S.vy += dir[1] * 900; S.vrot += dir[0] * 120; kick();
    });

    // he looks at the pointer: eyes, nose and mouth slide toward it (less up/down, so they stay below the hairline)
    hero.addEventListener('pointermove', function(e) {
      if (!active || frozen || reduceMotion || e.pointerType !== 'mouse') return;
      var r = av.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), dist = Math.hypot(dx, dy) || 1;
      var k = Math.min(1, dist / 300);
      // the face is narrower on his left (the hair covers it) and short above the eyes, so those ways travel less
      S.tpx = dx / dist * k * (dx < 0 ? 0.5 : 1); S.tpy = dy / dist * k * (dy < 0 ? 0.35 : 0.6); kick();
    });
    hero.addEventListener('pointerleave', function() { S.tpx = S.tpy = 0; kick(); });

    // only run while he is on screen; reset everything when he scrolls away
    function setActive(on) {
      if (on === active) return;
      active = on;
      if (on) { restMouth = 'grin'; renderFace(); scheduleBlink(); scheduleRest(); return; }
      clearTimeout(blinkTimer); clearTimeout(tempTimer); clearTimeout(hoverTimer); clearTimeout(restTimer); restMouth = 'grin';
      if (drag) { try { av.releasePointerCapture(drag.id); } catch (err) {} drag = null; }
      temp = null; blinking = hovering = dragging = false;
      av.classList.remove('dragging', 'av-fade'); hero.classList.remove('av-grabbing');
      S = { x: 0, y: 0, vx: 0, vy: 0, rot: 0, vrot: 0, sc: 1, vsc: 0, sq: 0, vsq: 0, px: 0, py: 0, tpx: 0, tpy: 0 };
      apply(); renderFace();
    }
    setActive(true);
    new IntersectionObserver(function(en) { setActive(en[en.length - 1].isIntersecting); }).observe(hero);

    // ZA WARUDO: the avatar freezes with everything else
    new MutationObserver(function() {
      var f = document.body.classList.contains('timestop');
      if (f === frozen) return;
      frozen = f;
      if (!f) { renderFace(); kick(); }
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    apply();
  })();

  /* ---------- Stands ---------- */
  var STANDS = [
    { name: 'Master of Puppets', role: 'Active Directory & red teaming', cry: 'Menacing…',
      stats: 'ABAABA', ability: 'Pulls the strings of every host it touches. Enumerates the domain, Kerberoasts and AS-REP roasts service accounts, abuses ACLs, and walks the attack path all the way to Domain Admin.',
      weak: 'Needs a foothold first — and a lab it is allowed to touch.', tags: ['Active Directory', 'Kerberoasting', 'ACL abuse', 'C2 frameworks', 'MITRE ATT&CK'] },
    { name: 'Smooth Criminal', role: 'Web application exploitation', cry: 'Dododododo…',
      stats: 'BABCAA', ability: 'Slips through anything that trusts its input. 40+ web vulnerabilities found and documented — SQL injection, XSS, IDOR — every one mapped to the OWASP Top 10.',
      weak: 'Parameterised queries. Annoyingly effective.', tags: ['OWASP Top 10', 'Burp Suite', 'SQL injection', 'XSS', 'IDOR'] },
    { name: 'Harder, Better, Faster', role: 'Tooling & full-stack', cry: 'Dorarararara!',
      stats: 'CABABA', ability: 'Builds the tools it needs. Custom security tooling and full-stack apps in Python, Rust and PHP, plus machine learning with TensorFlow, PyTorch and scikit-learn.',
      weak: 'Will eventually rewrite it in Rust.', tags: ['Python', 'Rust', 'PHP', 'TensorFlow', 'PyTorch'] },
    { name: 'Say It Right', role: 'Reporting & communication', cry: 'Baan!',
      stats: 'BCAAAB', ability: 'Turns a messy attack chain into a report both engineers and executives act on — findings, risk and remediation, explained face to face with clients.',
      weak: 'Takes longer to write than the hack took.', tags: ['Report writing', 'Client presentations', 'UI/UX', 'Public relations'] }
  ];
  var AX = [['Power'], ['Speed'], ['Range'], ['Durability'], ['Precision'], ['Potential']];
  var GRADE = { A: 5, B: 4, C: 3, D: 2, E: 1 };
  (function() {
    var radar = document.getElementById('radar');
    var info = document.getElementById('stand-info');
    var tabs = document.getElementById('stand-tabs');
    if (!radar || !info || !tabs) return;
    var RC = 180, RR = 120, cur = [0, 0, 0, 0, 0, 0], tweenId = 0;
    function pt(i, r) { var a = -Math.PI / 2 + i * Math.PI / 3; return [RC + r * Math.cos(a), RC + r * Math.sin(a)]; }
    function poly(vals) { return vals.map(function(v, i) { return pt(i, RR * v / 5).map(function(n) { return n.toFixed(1); }).join(','); }).join(' '); }
    (function buildRadar() {
      var h = '';
      for (var l = 1; l <= 5; l++) h += '<polygon class="grid" points="' + poly([l, l, l, l, l, l]) + '"/>';
      for (var i = 0; i < 6; i++) { var e = pt(i, RR); h += '<line class="axis" x1="' + RC + '" y1="' + RC + '" x2="' + e[0] + '" y2="' + e[1] + '"/>'; }
      h += '<polygon class="shape" id="radar-shape" points="' + poly(cur) + '"/>';
      for (i = 0; i < 6; i++) h += '<circle class="dot" r="4" id="rd' + i + '" cx="' + RC + '" cy="' + RC + '"/>';
      for (i = 0; i < 6; i++) {
        var p = pt(i, RR + 40), anchor = Math.abs(p[0] - RC) < 5 ? 'middle' : (p[0] > RC ? 'start' : 'end');
        var x = Math.abs(p[0] - RC) < 5 ? p[0] : p[0] + (p[0] > RC ? -14 : 14);
        h += '<text text-anchor="' + anchor + '" x="' + x + '" y="' + (p[1] - 12) + '"><tspan class="g" id="rg' + i + '">–</tspan>' +
          '<tspan x="' + x + '" dy="20">' + AX[i][0] + '</tspan></text>';
      }
      radar.innerHTML = h;
    })();
    var shape = document.getElementById('radar-shape');
    function drawVals(v) {
      shape.setAttribute('points', poly(v));
      for (var i = 0; i < 6; i++) { var p = pt(i, RR * v[i] / 5); var d = document.getElementById('rd' + i); d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]); }
    }
    function selectStand(idx, focus) {
      var st = STANDS[idx];
      tabs.querySelectorAll('.stand-tab').forEach(function(t, i) { t.setAttribute('aria-selected', String(i === idx)); t.tabIndex = i === idx ? 0 : -1; if (i === idx && focus) t.focus(); });
      var target = st.stats.split('').map(function(g) { return GRADE[g]; });
      st.stats.split('').forEach(function(g, i) { document.getElementById('rg' + i).textContent = g; });
      radar.setAttribute('aria-label', st.role + ' ratings: ' + AX.map(function(a, i) { return a[0] + ' ' + st.stats[i]; }).join(', '));
      var from = cur.slice(), id = ++tweenId, t0 = null;
      function step(t) {
        if (id !== tweenId) return;
        if (!t0) t0 = t;
        var k = reduceMotion ? 1 : Math.min(1, (t - t0) / 650), e = 1 - Math.pow(1 - k, 3);
        cur = from.map(function(f, i) { return f + (target[i] - f) * e; });
        drawVals(cur);
        if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
      info.innerHTML = '<p class="stand-cry sfx-type">' + st.cry + '</p>' +
        '<p class="stand-user">Stand name: ' + st.name + '</p>' +
        '<h3 class="stand-name">' + st.role + '</h3>' +
        '<p class="stand-ability">' + st.ability + '</p>' +
        '<p class="stand-weak"><b>Weakness:</b> ' + st.weak + '</p>' +
        '<div class="xp-tags">' + st.tags.map(function(t) { return '<span class="pill">' + t + '</span>'; }).join('') + '</div>' +
        '<p class="stand-note">A — superb · E — very weak. Self-assessed, honestly.</p>';
      info.classList.remove('swap'); void info.offsetWidth; info.classList.add('swap');
    }
    tabs.innerHTML = STANDS.map(function(st, i) {
      return '<button class="stand-tab" role="tab" aria-controls="stand-panel" data-i="' + i + '"><b>' + st.role + '</b><span>Stand: ' + st.name + '</span></button>';
    }).join('');
    tabs.querySelectorAll('.stand-tab').forEach(function(t) { t.addEventListener('click', function() { selectStand(+t.getAttribute('data-i')); }); });
    tabs.addEventListener('keydown', function(e) {
      var i = +document.activeElement.getAttribute('data-i');
      if (isNaN(i)) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); selectStand((i + 1) % STANDS.length, true); }
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); selectStand((i + STANDS.length - 1) % STANDS.length, true); }
    });
    var standsIO = new IntersectionObserver(function(en) { if (en[0].isIntersecting) { selectStand(0); standsIO.disconnect(); } }, { threshold: 0.25 });
    standsIO.observe(document.getElementById('skills'));
    drawVals(cur);
    STANDS[0].stats.split('').forEach(function(g, i) { document.getElementById('rg' + i).textContent = g; });
  })();

  /* ---------- To Be Continued: the next-page arrow freezes the frame, then turns the page ---------- */
  document.querySelectorAll('[data-tbc]').forEach(function(a) {
    a.addEventListener('click', function(e) {
      if (!plainClick(e)) return;
      e.preventDefault();
      if (reduceMotion) return go(a.href);
      root.classList.add('freeze');
      setTimeout(function() { go(a.href, true); }, 360);
    });
  });
  var tbcIO = new IntersectionObserver(function(en) {
    en.forEach(function(x) { if (x.isIntersecting) { x.target.classList.add('in'); tbcIO.unobserve(x.target); } });
  }, { threshold: 0.4 });
  document.querySelectorAll('.tbc-next').forEach(function(a) { tbcIO.observe(a); });

  /* ---------- The attack path: step through the lab, or cut a link and see what stays safe ---------- */
  document.querySelectorAll('[data-ap]').forEach(function(ap) {
    var say = ap.querySelector('.ap-say'), steps = ap.querySelectorAll('.ap-step'), modes = ap.querySelectorAll('[data-ap-mode]');
    var mode = 'attack', at = 4;
    function cls(el, on, name) { el.classList.toggle(name, on); }
    function show(first) {
      var fix = mode === 'fix', reach = fix ? (at === 5 ? 0 : at - 1) : Math.min(at, 4); // how many steps the attacker still gets
      ap.setAttribute('data-mode', mode);
      function isCut(n) { return fix && (at === 5 || n === at); }
      ap.querySelectorAll('[data-link]').forEach(function(e) { var n = +e.getAttribute('data-link'); cls(e, n <= reach, 'on'); cls(e, isCut(n), 'cut'); });
      ap.querySelectorAll('[data-chip]').forEach(function(e) { var n = +e.getAttribute('data-chip'); cls(e, n <= reach, 'on'); cls(e, isCut(n), 'cut'); cls(e, !first && n === at, 'now'); });
      var state = { c1: reach >= 1 ? 'user' : '', c2: reach >= 3 ? 'admin' : reach >= 2 ? 'user' : '', dc: reach >= 4 ? 'admin' : '' };
      var words = { c1: { user: 'foothold' }, c2: { user: 'user access', admin: 'local admin' }, dc: { admin: 'Domain Admin' } };
      ap.querySelectorAll('[data-node]').forEach(function(e) {
        var k = e.getAttribute('data-node'), st = state[k] || (fix ? 'safe' : '');
        ['user', 'admin', 'safe'].forEach(function(c) { cls(e, c === st, c); });
        e.querySelector('small').textContent = st === 'safe' ? 'safe' : (words[k][st] || '');
      });
      steps.forEach(function(b, i) { b.setAttribute('aria-pressed', String(i + 1 === at)); });
      modes.forEach(function(b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ap-mode') === mode)); });
      var li = steps[at - 1].closest('li'), p = li.querySelector(fix ? '.ap-f' : '.ap-a'), t = document.createElement('b');
      t.textContent = steps[at - 1].lastChild.textContent.trim();
      var out = document.createElement('p'); out.appendChild(t); out.appendChild(document.createTextNode(p.lastChild.textContent.trim()));
      say.textContent = ''; say.appendChild(out);
      if (!first) ap.classList.add('touched');
    }
    steps.forEach(function(b) { b.setAttribute('aria-label', 'Step ' + b.getAttribute('data-step') + ': ' + b.lastChild.textContent.trim()); b.addEventListener('click', function() { at = +b.getAttribute('data-step'); show(); }); });
    modes.forEach(function(b) { b.addEventListener('click', function() { mode = b.getAttribute('data-ap-mode'); show(); }); });
    show(true);
  });

  /* ---------- Projects: a three-block chain with real SHA-256 hashes ---------- */
  (function() {
    var box = byId('mini-chain'); if (!box || !window.crypto || !crypto.subtle || !window.TextEncoder) return;
    var list = box.querySelector('.mc-list'), msg = box.querySelector('[role="status"]'), mineBtn = byId('mc-mine'), turn = 0;
    var chain = ['Genesis block', 'Joel pays Josuke 5', 'Josuke pays Okuyasu 2'].map(function(d) { return { data: d, prev: '', nonce: 0, hash: '' }; });
    var ZERO = new Array(65).join('0');
    function hashOf(b, i) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode([i, b.prev, b.nonce, b.data].join('|'))).then(function(buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function(x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      });
    }
    function good(h) { return h.slice(0, 2) === '00'; } // the "work": a hash has to start with 00
    function mine(i, id) { // try nonces until the hash fits, then go on to the next block
      if (id !== turn) return Promise.resolve();
      if (i === chain.length) { draw(); return Promise.resolve(); }
      var b = chain[i]; b.prev = i ? chain[i - 1].hash : ZERO; b.nonce = 0;
      return (function next() { return hashOf(b, i).then(function(h) { if (id !== turn) return; if (good(h)) { b.hash = h; return mine(i + 1, id); } b.nonce++; return next(); }); })();
    }
    chain.forEach(function(b, i) {
      var li = document.createElement('li'); li.className = 'mc-block';
      li.innerHTML = '<b>Block ' + i + '</b><input type="text" maxlength="60" spellcheck="false" aria-label="Data in block ' + i + '"/><p class="mc-hash">hash <code></code></p>';
      var inp = li.querySelector('input'); inp.value = b.data;
      inp.addEventListener('input', function() { b.data = inp.value; var id = ++turn; hashOf(b, i).then(function(h) { if (id === turn) { b.hash = h; draw(); } }); });
      list.appendChild(li);
    });
    function draw() {
      var broken = -1;
      chain.forEach(function(b, i) {
        var linked = i === 0 || b.prev === chain[i - 1].hash, li = list.children[i];
        if (broken < 0 && (!good(b.hash) || !linked)) broken = i;
        li.classList.toggle('bad', broken >= 0); li.classList.toggle('cut', !linked);
        li.querySelector('code').textContent = b.hash;
      });
      mineBtn.disabled = broken < 0;
      msg.textContent = broken < 0 ? 'The chain is valid: every block carries the hash of the one before it.'
        : broken === chain.length - 1 ? 'Block ' + broken + ' was changed, so its hash no longer fits.'
        : 'Block ' + broken + ' was changed. Its hash no longer fits, so nothing after it can be trusted either.';
    }
    mineBtn.addEventListener('click', function() { mine(0, ++turn).then(function() { if (document.activeElement === document.body) list.querySelector('input').focus({ preventScroll: true }); }); });
    mine(0, ++turn).then(function() { box.hidden = false; });
  })();

  /* ---------- Project card spotlight ---------- */
  document.querySelectorAll('.proj').forEach(function(card) {
    card.addEventListener('pointermove', function(e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--cx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--cy', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Certificate lightbox ---------- */
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lb-img');
  var lbCap = document.getElementById('lb-cap');
  function openCert(key, caption) {
    if (!lb) return;
    lbImg.src = BASE + 'assets/certs/' + key + '.webp';
    lbImg.alt = caption;
    lbCap.textContent = caption;
    if (typeof lb.showModal === 'function') lb.showModal(); else lb.setAttribute('open', '');
  }
  document.querySelectorAll('[data-cert]').forEach(function(b) {
    b.addEventListener('click', function(e) { // these are links to the image: ctrl/cmd-click still opens it in a new tab
      if (!lb || (b.tagName === 'A' && !plainClick(e))) return;
      e.preventDefault();
      openCert(b.getAttribute('data-cert'), b.getAttribute('data-caption'));
    });
  });
  function closeLb() { if (typeof lb.close === 'function') lb.close(); else lb.removeAttribute('open'); }
  if (lb) {
    byId('lb-close').addEventListener('click', closeLb);
    lb.addEventListener('click', function(e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function(e) { if (e.key === 'Escape' && lb.hasAttribute('open')) closeLb(); });
  }

  /* ---------- Credentials: pick a certificate and it takes over the panel ---------- */
  (function() {
    var bar = byId('cred-tabs'); if (!bar) return;
    var tabs = Array.prototype.slice.call(bar.querySelectorAll('.cred-tab'));
    var panels = tabs.map(function(t) { return byId(t.getAttribute('href').slice(1)); });
    bar.setAttribute('role', 'tablist');
    tabs.forEach(function(t, i) {
      t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('role', 'tabpanel');
    });
    function pick(i, animate) {
      tabs.forEach(function(t, k) {
        t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1;
        panels[k].classList.toggle('on', k === i); panels[k].classList.remove('swap');
      });
      if (animate) { void panels[i].offsetWidth; panels[i].classList.add('swap'); }
    }
    function current() { return panels.findIndex(function(p) { return p.classList.contains('on'); }); }
    function open(i) { if (i !== current()) pick(i, true); history.replaceState(null, '', '#' + panels[i].id); }
    tabs.forEach(function(t, i) {
      t.addEventListener('click', function(e) { if (!plainClick(e)) return; e.preventDefault(); open(i); });
    });
    bar.addEventListener('keydown', function(e) { // arrows, Home and End move between certificates
      var n = tabs.length, at = tabs.indexOf(document.activeElement); if (at < 0) return;
      var to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: n - 1 }[e.key];
      if (e.key === ' ') to = at; if (to === undefined) return;
      e.preventDefault(); to = (to + n) % n; open(to); tabs[to].focus();
    });
    // /credentials/#crta opens that certificate; a link to something inside one (#ad-skills) opens it and goes there
    function fromHash() {
      var el = location.hash && byId(location.hash.slice(1)), p = el && el.closest('.cred'), i = panels.indexOf(p);
      if (i < 0) return false;
      if (i !== current()) pick(i, false);
      el.scrollIntoView({ behavior: 'instant', block: 'start' });
      return true;
    }
    // jumping to a certificate stays clear of the nav, and of the list where that sits above the panel
    function leaveRoom() { var above = bar.getBoundingClientRect().width > window.innerWidth * 0.6; panels.forEach(function(p) { p.style.scrollMarginTop = (above ? 112 + bar.offsetHeight : 96) + 'px'; }); }
    leaveRoom(); window.addEventListener('resize', leaveRoom);
    pick(0, false);
    if (fromHash()) window.addEventListener('load', fromHash); // again once the images have settled the layout
    window.addEventListener('hashchange', fromHash);
  })();

  // the Offensive Active Directory list moved from /about/ to the CRTP certificate on /credentials/
  if (PAGE === 'about' && location.hash === '#ad-skills') location.replace(BASE + 'credentials/#ad-skills');

  /* ---------- 404: show the address that wasn't found ---------- */
  var nfLine = byId('nf-line');
  if (nfLine) nfLine.textContent = '$ curl -I ' + decodeURI(location.pathname) + ' → 404 Not Found';

  /* ---------- Copy email ---------- */
  var copyBtn = document.getElementById('copy-email');
  if (copyBtn) copyBtn.addEventListener('click', function() {
    var email = copyBtn.getAttribute('data-email');
    var label = copyBtn.querySelector('span');
    function done() {
      copyBtn.classList.add('done'); label.textContent = 'Copied';
      setTimeout(function() { copyBtn.classList.remove('done'); label.textContent = 'Copy email'; }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(email).then(done, function() { label.textContent = email; });
    else label.textContent = email;
  });

  /* ---------- Prophecy mode ---------- */
  (function() {
    var PROPHECIES = [
      { line: '“This has to be the most bizarre security portfolio on the internet.”',
        reply: 'This has to be the most bizarre security portfolio on the intern—',
        react: 'Exactly as predicted. Menacing…' },
      { line: '“Top 3% on TryHackMe? Rank #69,670? Yeah, right — prove it.”',
        reply: 'Top 3% on TryHackMe? Rank #69,670? Yeah, right — prove i—',
        react: 'Public and verifiable: <a href="https://tryhackme.com/p/kammarajoelraj" target="_blank" rel="noopener">tryhackme.com/p/kammarajoelraj</a>. The numbers don’t lie.' },
      { line: '“I’m emailing this guy before someone else hires him.”',
        reply: 'I’m emailing this guy before someone else hires h—',
        react: 'A wise decision. The button’s right above — no time-stop required.' }
    ];
    var prBox = document.getElementById('prophecy');
    if (!prBox) return;
    var prLine = document.getElementById('pr-line'), prYou = document.getElementById('pr-you'), prReply = document.getElementById('pr-reply');
    var prJoel = document.getElementById('pr-joel'), prReact = document.getElementById('pr-react');
    var prBtn = document.getElementById('pr-btn'), prBtnT = document.getElementById('pr-btn-t'), prCount = document.getElementById('pr-count');
    var prIdx = 0, prPhase = 'ready';
    function typeInto(el, text, done) {
      if (reduceMotion) { el.textContent = text; if (done) done(); return; }
      var i = 0; el.textContent = ''; el.classList.add('typing');
      (function step() {
        el.textContent = text.slice(0, ++i);
        if (i < text.length) setTimeout(step, 18 + Math.random() * 26);
        else { el.classList.remove('typing'); if (done) done(); }
      })();
    }
    function show(el) { el.classList.remove('hide'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    prBtn.addEventListener('click', function() {
      if (prBtn.disabled) return;
      prBtn.disabled = true;
      if (prPhase === 'ready') {
        show(prYou);
        typeInto(prReply, PROPHECIES[prIdx].reply, function() {
          setTimeout(function() {
            show(prJoel); prReact.innerHTML = PROPHECIES[prIdx].react;
            prBtnT.textContent = 'Next prophecy'; prPhase = 'done'; prBtn.disabled = false;
          }, 320);
        });
      } else {
        prYou.classList.add('hide'); prJoel.classList.add('hide');
        prIdx = (prIdx + 1) % PROPHECIES.length;
        prCount.textContent = '0' + (prIdx + 1) + ' / 03';
        prBtnT.textContent = 'Say the line'; prPhase = 'ready';
        typeInto(prLine, PROPHECIES[prIdx].line, function() { prBtn.disabled = false; });
      }
    });
    prBtn.disabled = true;
    var prIO = new IntersectionObserver(function(en) {
      if (!en[0].isIntersecting) return;
      prIO.disconnect();
      typeInto(prLine, PROPHECIES[0].line, function() { prBtn.disabled = false; });
    }, { threshold: 0.3 });
    prIO.observe(prBox);
  })();

  /* ---------- ZA WARUDO (stop time) ---------- */
  var zwBtn = document.getElementById('zw-btn'), zwTip = document.getElementById('zw-tip');
  var zwSphere = document.getElementById('zw-sphere'), zwFlash = document.getElementById('zw-flash');
  var zwMain = document.getElementById('zw-main'), zwSub = document.getElementById('zw-sub');
  var STOP_MS = 5000, stopped = false, zwBusy = false, zwTimer = null, frozen = [];
  function zwFlashText(main, sub) {
    zwMain.textContent = main; zwSub.textContent = sub;
    zwFlash.classList.remove('run'); void zwFlash.offsetWidth; zwFlash.classList.add('run');
  }
  function sphereTo(open, x, y) {
    var at = ' at ' + Math.round(x) + 'px ' + Math.round(y) + 'px)';
    zwSphere.style.transition = 'none';
    zwSphere.style.clipPath = 'circle(' + (open ? '0px' : '150vmax') + at;
    void zwSphere.offsetWidth;
    zwSphere.style.transition = reduceMotion ? 'none' : 'clip-path 0.9s cubic-bezier(0.7,0,0.2,1)';
    zwSphere.style.clipPath = 'circle(' + (open ? '150vmax' : '0px') + at;
  }
  function stopTime(x, y) {
    if (zwBusy || !zwBtn) return;
    zwBusy = true; setTimeout(function() { zwBusy = false; }, 600);
    var r = zwBtn.getBoundingClientRect();
    if (x == null) { x = r.left + r.width / 2; y = r.top + r.height / 2; }
    if (!stopped) {
      stopped = true;
      document.body.style.setProperty('--zw-t', STOP_MS + 'ms');
      document.body.classList.add('timestop');
      zwBtn.setAttribute('aria-label', 'Resume time'); zwTip.textContent = 'Resume time';
      sphereTo(true, x, y);
      zwFlashText('ZA WARUDO!', 'time has stopped');
      zwTimer = setTimeout(function() { zwBusy = false; stopTime(); }, STOP_MS);
    } else {
      stopped = false; clearTimeout(zwTimer);
      sphereTo(false, x, y);
      document.body.classList.remove('timestop');
      zwBtn.setAttribute('aria-label', 'Stop time (ZA WARUDO)'); zwTip.textContent = 'Stop time';
      zwFlashText('…and time resumes.', 'ora ora ora');
      frozen.forEach(function(a) { a.play(); }); frozen = [];
    }
    zwVis();
  }
  if (zwBtn) zwBtn.addEventListener('click', function() { stopTime(); });
  var zwHinted = false;
  var pastHero = false, nearEnd = false;
  function zwVis() { if (zwBtn) zwBtn.classList.toggle('show', (pastHero && !nearEnd) || stopped); }
  // shows once you're past the top of the page, hides near the end so it doesn't cover the last arrow
  var zwStart = hero || document.querySelector('main .sec-head') || document.querySelector('main');
  var zwEnd = document.querySelector('.tbc');
  if (zwEnd) new IntersectionObserver(function(en) { nearEnd = en[0].isIntersecting; zwVis(); }).observe(zwEnd);
  if (zwStart) new IntersectionObserver(function(en) {
    var past = !en[0].isIntersecting;
    pastHero = past; zwVis();
    if (past && !zwHinted) {
      zwHinted = true; zwBtn.classList.add('hint');
      setTimeout(function() { zwBtn.classList.remove('hint'); }, 3200);
    }
  }).observe(zwStart);

  /* ---------- ORA ORA: click empty space ---------- */
  var oraLayer = document.getElementById('ora-layer');
  document.addEventListener('click', function(e) {
    if (reduceMotion || !e.isTrusted) return;
    var t = e.target;
    if (!t.closest || t.closest('a, button, input, textarea, select, label, summary, dialog, .hero, .ap, .mc, .term, .prose, .post-list, #menu-panel, #map-panel, .site-nav, .burger-wrapper, .logo-wrapper, .stand-tabs, .chip, .pill')) return;
    var sel = window.getSelection && window.getSelection();
    if (sel && String(sel).length) return;
    if (!oraLayer || oraLayer.childElementCount > 80) return;
    var dark = !!t.closest('.section-dark');
    if (stopped) dark = !dark;
    var n = 5 + Math.floor(Math.random() * 4);
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      s.className = 'ora';
      s.textContent = Math.random() < 0.5 ? 'ORA!' : 'ORA';
      s.style.fontSize = (14 + Math.random() * 16) + 'px';
      var c = Math.random();
      s.style.color = c < 0.6 ? (dark ? '#e6e7e3' : '#0d0c0f') : (c < 0.85 ? '#cc4a40' : '#f6b780');
      s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
      oraLayer.appendChild(s);
      var ang = Math.random() * Math.PI * 2, d = 40 + Math.random() * 95;
      var dx = Math.cos(ang) * d, dy = Math.sin(ang) * d - 20, rot = Math.random() * 50 - 25;
      if (!s.animate) { s.remove(); continue; }
      var a = s.animate([
        { transform: 'translate(-50%,-50%) rotate(0deg) scale(.5)', opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) rotate(' + rot + 'deg) scale(1)', opacity: 0 }
      ], { duration: 440 + Math.random() * 260, easing: 'cubic-bezier(.2,.8,.3,1)' });
      a.onfinish = (function(el) { return function() { el.remove(); }; })(s);
      if (stopped) { a.currentTime = 70; a.pause(); frozen.push(a); }
    }
  });

  /* ---------- Terminal + mini CTF ---------- */
  (function() {
    var out = document.getElementById('term-out');
    var form = document.getElementById('term-form');
    var input = document.getElementById('term-input');
    var term = document.getElementById('term');
    if (!out || !form || !input || !term) return;
    var FLAGS = ['=0nbwM2My91cx81MjJXdwM3X3NTM2t3ZhxmZ', '95GMwRzM39FNfNjc081csBDM0Z3Mkt3ZhxmZ', '95GMxQHc5J3YuNzX0BjbfNXMfRjNzMHNit3ZhxmZ']
      .map(function(s) { return atob(s.split('').reverse().join('')); });
    var got = [false, false, false];
    try { var saved = JSON.parse(localStorage.getItem('jr-flags') || '[]'); if (saved.length === 3) got = saved; } catch (e) {}
    var hintIdx = 0, broken = false;
    var PAGES = {}; // page id -> URL, from the menu (one list for the whole site: _data/pages.yml)
    document.querySelectorAll('.mm-node').forEach(function(a) { PAGES[a.getAttribute('data-page')] = a.href; });
    var DIRS = Object.keys(PAGES).filter(function(p) { return p !== 'home'; });
    var history = [], hIdx = 0;

    var FILES = {
      'about.txt': 'Kammara Joel Raj — offensive security engineer.\nB.Tech CSE, Andhra University (2026), First Class with Distinction.\nCRTP and CRTA certified. Top 3% on TryHackMe. Based in India / Kuwait.\nGoal: red team operator.',
      'experience.txt': '2026-09 → 2026-11  Ethical Hacking Intern            CyberXchange (remote)\n2026-05 → 2026-08  Information Security Associate   Vatins Systems, Hyderabad\n2025-05 → 2025-08  UI/UX Intern                     Combined Group, Kuwait',
      'certs.txt': '[✓] CRTP  Certified Red Team Professional   Altered Security    Dec 2026\n[✓] CRTA  Certified Red Team Analyst        CyberWarFare Labs   Aug 2026\n[✓] Jr Penetration Tester path              TryHackMe           Aug 2026\n[…] CRTO  Certified Red Team Operator       Zero-Point Security in progress',
      'contact.txt': 'email     kammarajoelraj@gmail.com\nphone     +91 70130 49874\nlinkedin  linkedin.com/in/joel-raj-kammara-71b091284\ngithub    github.com/kammara-joel-raj\nthm       tryhackme.com/p/kammarajoelraj',
      '.secret': 'ZmxhZ3tiNHMzNjRfMXNfbjB0XzNuY3J5cHQxMG59'
    };
    var HINTS = [
      'Flag 1 — recon starts with the target. Open the About page, view its source (Ctrl+U / Cmd+Opt+U) and read the comments.',
      'Flag 2 — developers leave messages in the browser console. Open DevTools (F12) → Console on the Projects page, where the dev work lives.',
      'Flag 3 — hidden files start with a dot. Try `ls -a`, then look closely at what `cat` gives you. Encoding is not encryption.'
    ];

    function esc(s) { return String(s).replace(/[&<>"]/g, function(c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function print(html, cls) {
      var d = document.createElement('div');
      d.className = 'ln' + (cls ? ' ' + cls : '');
      d.innerHTML = html;
      out.appendChild(d);
      out.scrollTop = out.scrollHeight;
    }
    function renderFlags() {
      var n = 0;
      document.querySelectorAll('#flag-list li').forEach(function(li) {
        var i = +li.getAttribute('data-flag');
        li.classList.toggle('got', !!got[i]);
        if (got[i]) n++;
      });
      document.getElementById('flag-count').textContent = n;
      return n;
    }

    var CMDS = {
      help: function() {
        print('<span class="w">available commands</span>\n' +
          '  <span class="c">whoami</span>          who runs this box\n' +
          '  <span class="c">ls</span> [-a]         list pages and files\n' +
          '  <span class="c">cd</span> &lt;page&gt;       open a page  (<span class="c">cd ~</span> for home)\n' +
          '  <span class="c">map</span>             the attack map: pages you\'ve owned\n' +
          '  <span class="c">cat</span> &lt;file&gt;      read a file\n' +
          '  <span class="c">nmap</span> joel       scan me\n' +
          '  <span class="c">base64 -d</span> &lt;file&gt; decode a file\n' +
          '  <span class="c">submit</span> &lt;flag&gt;   submit a flag{...}\n' +
          '  <span class="c">flags</span>           your progress\n' +
          '  <span class="c">hint</span>            a nudge in the right direction\n' +
          '  <span class="c">skills</span>          skill ratings (my Stands)\n' +
          '  <span class="c">za warudo</span>       stop time\n' +
          '  <span class="c">resume</span> · <span class="c">contact</span> · <span class="c">clear</span>');
      },
      whoami: function() { print('joel — offensive security engineer · CRTP · CRTA · top 3% TryHackMe\n<span class="m">(you are guest. nice try.)</span>'); },
      ls: function(args) {
        var all = args.indexOf('-a') > -1 || args.indexOf('-la') > -1 || args.indexOf('-al') > -1;
        var names = Object.keys(FILES).filter(function(f) { return all || f.charAt(0) !== '.'; });
        print((all ? '<span class="m">.  ..</span>  ' : '') + DIRS.map(function(d) { return '<span class="w">' + d + '/</span>'; }).join('  ') + '\n' +
          names.map(function(f) { return f.charAt(0) === '.' ? '<span class="c">' + f + '</span>' : f; }).join('  '));
      },
      cat: function(args) {
        var f = args[0];
        if (!f) return print('cat: missing file operand', 'err');
        if (f === '/etc/shadow' || f === '/etc/passwd') return print('cat: ' + esc(f) + ': Permission denied <span class="m">(good instinct though)</span>', 'err');
        if (!(f in FILES)) return print('cat: ' + esc(f) + ': No such file or directory', 'err');
        print(esc(FILES[f]));
        if (f === '.secret') print('<span class="m">hmm, that looks… encoded.</span>');
      },
      base64: function(args) {
        var f = args.filter(function(a) { return a.charAt(0) !== '-'; })[0];
        if (args.indexOf('-d') < 0 && args.indexOf('--decode') < 0) return print('usage: base64 -d &lt;file&gt;', 'm');
        if (!f) return print('base64: missing file operand', 'err');
        if (!(f in FILES)) {
          try { return print(esc(atob(f))); } catch (e) { return print('base64: ' + esc(f) + ': No such file or directory', 'err'); }
        }
        try { print(esc(atob(FILES[f]))); } catch (e) { print('base64: invalid input', 'err'); }
      },
      nmap: function() {
        print('Starting Nmap against <span class="w">joel</span> …\n' +
          'PORT      STATE  SERVICE\n' +
          '22/tcp    open   python\n' +
          '80/tcp    open   php\n' +
          '443/tcp   open   rust\n' +
          '88/tcp    open   active-directory  <span class="m">(kerberoasting, as-rep, acl abuse)</span>\n' +
          '8080/tcp  open   burp-suite\n' +
          '8443/tcp  open   ai-ml  <span class="m">(tensorflow, pytorch, scikit-learn)</span>\n' +
          '636/tcp   open   crtp  <span class="m">(certified)</span>\n' +
          '9001/tcp  filtered  crto  <span class="m">(in progress)</span>\n' +
          '\nHost is up. <span class="c">Open to new opportunities.</span>');
      },
      submit: function(args) {
        var f = (args[0] || '').trim();
        if (!f) return print('usage: submit flag{...}', 'm');
        var i = FLAGS.indexOf(f);
        if (i < 0) return print('✗ not a valid flag. keep digging.', 'err');
        if (got[i]) return print('already captured — flag ' + (i + 1) + '.', 'm');
        got[i] = true;
        try { localStorage.setItem('jr-flags', JSON.stringify(got)); } catch (e) {}
        var n = renderFlags();
        term.classList.remove('flash'); void term.offsetWidth; term.classList.add('flash');
        print('<span class="ok">FLAG ' + (i + 1) + ' CAPTURED</span>  ' + n + '/3');
        if (n === 3) print('\n<span class="w">All three. You think like an attacker.</span>\nTell me how you did it → <a href="mailto:kammarajoelraj@gmail.com?subject=Flags%20captured">kammarajoelraj@gmail.com</a>');
      },
      flags: function() {
        var n = got.filter(Boolean).length;
        print('captured ' + n + '/3  ' + got.map(function(g, i) { return '[' + (g ? '✓' : ' ') + '] ' + ['recon', 'tooling', 'hidden files'][i]; }).join('  '));
      },
      hint: function() {
        var next = got.indexOf(false);
        if (next < 0) return print('no hints left — you have every flag.', 'm');
        print(HINTS[next], 'm');
      },
      resume: function() { print('résumé → <a href="' + BASE + 'assets/Kammara_Joel_Raj_Resume.pdf" download="Kammara_Joel_Raj_Resume.pdf">Kammara_Joel_Raj_Resume.pdf</a>'); },
      contact: function() { CMDS.cat(['contact.txt']); },
      sudo: function() { print('guest is not in the sudoers file. This incident will be reported.', 'err'); },
      rm: function(args) {
        if (args.join(' ').indexOf('-rf') < 0) return print('rm: nice try.', 'err');
        print('rm: removing everything …\n▓▒░ ▒░▓ ░▒ ▓▓ ░ ▒░▓▒ ░', 'err');
        broken = true; term.classList.add('broken');
        print('the terminal is shattered. only a Stand that restores things can fix this. <span class="m">(try: dora)</span>');
      },
      dora: function() {
        if (!broken) return print('<span style="color:#f6b780">DORARARARARA!</span> <span class="m">… nothing here needed fixing.</span>');
        broken = false; term.classList.remove('broken'); out.innerHTML = '';
        print('<span style="color:#f6b780">DORARARARARARA!</span>');
        print('Crazy Diamond restored the terminal. Breaking things is half the job — fixing them is the other half.');
      },
      ora: function() { print('<span style="color:#cc4a40">ORA ORA ORA ORA!</span> <span class="m">wrong part — this is Morioh. try</span> <span class="c">dora</span>'); },
      yare: function() { print('Yare yare daze. <span class="m">(good grief.)</span>'); },
      skills: function() { CMDS.stand(); },
      stand: function() {
        print('<span class="w">Stand user:</span> Kammara Joel Raj\n' + STANDS.map(function(st) {
          return st.role + new Array(Math.max(2, 34 - st.role.length)).join(' ') + st.stats.split('').map(function(g, i) { return AX[i][0].slice(0, 3).toLowerCase() + ':' + g; }).join(' ');
        }).join('\n') + '\n<span class="m">full ratings on the About page →</span> <a href="' + BASE + 'about/#skills">about/#skills</a>');
      },
      kira: function() {
        print('<span class="m">"My name is Yoshikage Kira… I just want to live a quiet life."</span>');
        setTimeout(function() {
          print('<span style="color:#f6b780">Killer Queen</span> — <span class="w">BITES THE DUST.</span>');
          setTimeout(function() { out.innerHTML = ''; history = []; hIdx = 0; print('<span class="m">… time rewound. the terminal does not remember what happened.</span>'); greet(); }, 1100);
        }, 700);
      },
      clear: function() { out.innerHTML = ''; },
      date: function() { print(new Date().toString()); },
      echo: function(args) { print(esc(args.join(' '))); },
      pwd: function() { print('/home/guest'); },
      map: function() { print('<span class="m">opening the attack map …</span>'); input.blur(); setPanel('map', input); },
      cd: function(args) {
        if (!args.length) return print('usage: cd &lt;page&gt;  — try <span class="c">ls</span>, or <span class="c">cd ~</span> for the home page', 'm');
        var raw = args[0], t = raw.toLowerCase().replace(/^(\.\/|~\/)/, '').replace(/\/+$/, '');
        if (t === '' || t === '~' || t === '..' || t === 'home') t = 'home';
        if (t === '.' || t === 'lab') return print('you\'re already in the lab. you can check out any time you like, but you can never leave.', 'm');
        if (raw in FILES) return print('cd: ' + esc(raw) + ': Not a directory', 'err');
        if (!PAGES[t]) return print('cd: ' + esc(raw) + ': No such file or directory  <span class="m">(try ls)</span>', 'err');
        print('<span class="m">opening</span> ' + (t === 'home' ? '~' : t + '/') + ' <span class="m">…</span>');
        input.blur();
        setTimeout(function() { go(PAGES[t]); }, reduceMotion ? 0 : 300);
      },
      exit: function() { print('logout — just kidding. <span class="c">cd contact</span> to get in touch.', 'm'); },
      history: function() { print(history.map(function(h, i) { return '  ' + (i + 1) + '  ' + esc(h); }).join('\n') || ' '); }
    };
    CMDS.dir = CMDS.ls;

    function run(raw) {
      var line = raw.trim();
      print('<span class="c">guest@joel:~$</span> ' + esc(line));
      if (!line) return;
      history.push(line); hIdx = history.length;
      var parts = line.split(/\s+/);
      var cmd = parts[0].toLowerCase();
      var args = parts.slice(1);
      if (broken && cmd !== 'dora' && cmd !== 'clear') return print('▓▒░ the terminal is shattered. something has to restore it. <span class="m">(dora)</span>', 'err');
      if (/^flag\{.*\}$/.test(line)) return CMDS.submit([line]);
      if (/^(bites the dust|killer queen|killer)$/i.test(line)) return CMDS.kira();
      if (/^yare yare/i.test(line)) return CMDS.yare();
      if (/^(za ?warudo!*|the world|stop time)$/i.test(line)) { print('<span style="color:#f6b780">ZA WARUDO!</span> <span class="m">time stops for 5 seconds.</span>'); input.blur(); return stopTime(); }
      if (/^dora+/i.test(cmd)) return CMDS.dora();
      if (CMDS[cmd]) CMDS[cmd](args);
      else print(esc(cmd) + ': command not found. try <span class="c">help</span>', 'err');
    }

    form.addEventListener('submit', function(e) { e.preventDefault(); run(input.value); input.value = ''; });
    input.addEventListener('keydown', function(e) {
      if (e.key === 'ArrowUp') { if (hIdx > 0) { hIdx--; input.value = history[hIdx]; } e.preventDefault(); }
      else if (e.key === 'ArrowDown') { if (hIdx < history.length - 1) { hIdx++; input.value = history[hIdx]; } else { hIdx = history.length; input.value = ''; } e.preventDefault(); }
      else if (e.key === 'Tab') {
        e.preventDefault();
        var parts = input.value.split(' ');
        var last = parts[parts.length - 1];
        var pool = parts.length === 1 ? Object.keys(CMDS) : parts[0] === 'cd' ? DIRS.concat(['~']) : Object.keys(FILES);
        var m = pool.filter(function(p) { return p.indexOf(last) === 0; });
        if (m.length === 1) { parts[parts.length - 1] = m[0]; input.value = parts.join(' ') + (parts.length === 1 ? ' ' : ''); }
        else if (m.length > 1) print(m.join('  '), 'm');
      }
    });
    out.addEventListener('click', function() { if (!window.getSelection().toString()) input.focus({ preventScroll: true }); });
    document.querySelectorAll('.lab-quick button').forEach(function(b) {
      b.addEventListener('click', function() { run(b.getAttribute('data-cmd')); input.focus({ preventScroll: true }); });
    });

    function greet() {
      print('<span class="w">joel-os 1.0</span> <span class="m">— a harmless sandbox in Morioh-cho</span>');
      print('Three flags are hidden around this site. Type <span class="c">help</span> to start, or <span class="c">hint</span> if you want a nudge.\n ');
    }
    greet();
    var n0 = renderFlags();
    if (n0) print('<span class="m">welcome back — ' + n0 + '/3 flags already captured.</span>');
  })();

  /* flag 2 lives in the console, on the Projects page (where the dev work is) */
  if (PAGE === 'projects') {
    var f2 = [102,108,97,103,123,100,51,118,116,48,48,108,115,95,52,114,51,95,52,95,119,51,52,112,48,110,125];
    console.log('%cMenacing… DevTools open? Good instinct.', 'font: 600 16px Inter, sans-serif; color: #f6b780;');
    console.log('%cHere is flag 2: ' + String.fromCharCode.apply(null, f2) + '\nSubmit it in the terminal on the Lab page: ' + location.origin + BASE + 'lab/', 'font: 13px ui-monospace, monospace; color: #858583;');
  }
})();
