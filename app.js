/* ASTMUN’27: tabs, scroll flight and everything springy. No build step, edit freely. */
(function () {
  'use strict';

  /* ---------- things you will want to change ---------- */
  var BOARD = [                        // up to 12 letters on each side
    ['COMMITTEES', 'COMING SOON'],
    ['APPLICATIONS', 'NOT OPEN YET'],
    ['STUDY GUIDES', 'COMING SOON'],
    ['CONFERENCE', 'DATE TBA']
  ];
  var PHOTOS = [                       // file, width, height, caption, description
    ['opening', 1300, 1017, 'Opening ceremony', 'Delegates and teachers seated in the school’s domed hall'],
    ['caucus', 1300, 890, 'Working out a deal', 'Five delegates leaning over one desk, negotiating'],
    ['session', 1500, 987, 'Turkish Space Agency in session', 'A full committee room with placards on the desks'],
    ['placard', 1300, 1005, 'Security Council', 'A delegate writing at her desk behind a Security Council placard'],
    ['crisis', 1200, 1003, 'How a directive works', 'A crisis committee looking at a whiteboard'],
    ['updates', 1200, 1024, 'A crisis update lands', 'Delegates and staff during a crisis update'],
    ['motions', 1200, 1045, 'Points and motions', 'A committee facing its chair'],
    ['briefing', 1300, 706, 'Briefing the delegates', 'A chair speaking to seated delegates'],
    ['certificates', 1600, 1058, 'Certificates', 'A committee on the stairs holding certificates'],
    ['together', 2200, 1363, 'Everyone together', 'Everyone from the mock debate on the school stairs']
  ];

  var WALL = [                         // the photo wall under the strip: file, width, height, caption
    ['podium', 900, 1125, 'A speech at the opening'], ['hall', 1300, 839, 'The hall filling up'], ['delegate-b', 900, 1125, 'Notes before the next speech'],
    ['room', 1300, 975, 'Placards out, session on'], ['point', 900, 1125, 'Making a point'], ['trio', 900, 1125, 'Dressed for the occasion'],
    ['stage', 900, 1125, 'Reading on stage'], ['chair', 1300, 975, 'All eyes on the chair'], ['delegate-a', 900, 1125, 'Listening closely'],
    ['floor', 1300, 975, 'One delegate has the floor'], ['cat', 900, 1125, 'Our unofficial observer'], ['delegate-c', 900, 1125, 'Waiting for a turn to speak']
  ];

  /* ---------- helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mix = function (a, b, t) { return a + (b - a) * t; };
  var ease = function (a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches, tall = matchMedia('(max-aspect-ratio: 3/4)');
  var ticks = [], view = 'home';
  function spring(x, k, c) { return { x: x, v: 0, to: x, k: k, c: c, step: function (dt) { for (var n = 2; n--;) { this.v += ((this.to - this.x) * this.k - this.v * this.c) * dt / 2; this.x += this.v * dt / 2; } return this.x; } }; }

  /* ---------- video: always silent, only the visible one plays ---------- */
  $$('video').forEach(function (v) { v.muted = v.defaultMuted = true; v.volume = 0; v.addEventListener('volumechange', function () { if (!v.muted) v.muted = true; }); });
  function play(v) {
    if (!v) return;
    if (!v.src) { v.src = tall.matches && v.dataset.phone ? v.dataset.phone : v.dataset.src; if (tall.matches && v.dataset.phone) v.poster = v.dataset.phone.replace('.mp4', '.jpg'); }
    if (still || (navigator.connection && navigator.connection.saveData)) return;
    if (v.paused) { var p = v.play(); if (p) p.catch(function () { }); }
  }
  function pause(v) { if (v && !v.paused) v.pause(); }

  if (window.IntersectionObserver) { var eye = new IntersectionObserver(function (l) { l.forEach(function (e) { var v = $('video', e.target); if (e.isIntersecting && !e.target.parentNode.hidden) play(v); else pause(v); }); }); $$('.film').forEach(function (f) { eye.observe(f); }); }

  /* ---------- tabs ---------- */
  var top = $('#top'), tabs = $('#tabs'), links = $$('.wing a', tabs), blob = $('.blob'), names = ['home'].concat(links.map(function (a) { return a.hash.slice(1); }));
  var L = spring(0, 190, 17), R = spring(0, 190, 17), O = spring(0, 120, 18), placed = false;
  function aim() {
    var a = links.filter(function (l) { return l.hasAttribute('aria-current'); })[0];
    if (!a) { O.to = 0; return; }
    var x = a.offsetLeft, w = a.offsetWidth; blob.style.top = a.offsetTop + 'px'; blob.style.height = a.offsetHeight + 'px';
    if (!placed || O.x < .05) { L.x = R.x = x + w / 2; L.v = R.v = 0; placed = true; }
    /* the edge in front pulls harder than the one behind, so the pill stretches like rubber */
    var right = x > L.to; L.k = right ? 120 : 330; R.k = right ? 330 : 120; L.to = x; R.to = x + w; O.to = 1;
    if (still) { L.x = x; R.x = x + w; O.x = 1; }
  }
  ticks.push(function (dt) {
    L.step(dt); R.step(dt); O.step(dt); var w = Math.max(18, R.x - L.x);
    blob.style.transform = 'translateX(' + L.x.toFixed(1) + 'px) scaleY(' + clamp(1 - Math.abs(R.v - L.v) / 5200, .72, 1.06).toFixed(3) + ')'; blob.style.width = w.toFixed(1) + 'px'; blob.style.opacity = clamp(O.x, 0, 1).toFixed(2);
  });

  function mark(name) { links.forEach(function (a) { if (a.hash.slice(1) === name) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); aim(); }
  function wake(name, dir) {
    $$('.view').forEach(function (s) { var on = s.dataset.name === name; s.hidden = !on; if (!on) $$('video', s).forEach(pause); });
    view = name; document.body.dataset.view = name;
    mark(name);
    var s = $('.view[data-name="' + name + '"]'), label = name === 'home' ? '' : $('h1', s).textContent + ', ';
    document.title = label + 'ASTMUN’27'; aim(); if (name !== 'home') play($('.film video', s));
    var h = $('.page h1', s);
    if (h && !still && h.animate) h.animate([{ transform: 'translateX(' + dir * 90 + 'px) scaleX(1.18)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 900, easing: 'cubic-bezier(.3,1.9,.5,1)' });
    $$('[data-string]', s).forEach(function (e) { e.pluck && setTimeout(e.pluck, 260); });
    if (enter[name]) enter[name](); measure();
  }
  var enter = {}, busy = false, wanted = null;
  function go(name, quick) {
    if (names.indexOf(name) < 0) name = 'home';
    if (name === view && !quick) { scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); return; }
    if (busy) { wanted = name; return; }
    var dir = names.indexOf(name) >= names.indexOf(view) ? 1 : -1;
    if (quick || still) { wake(name, dir); scrollTo(0, 0); return; }
    busy = true; mark(name);
    sweep(dir, function () { wake(name, dir); scrollTo(0, 0); }, function () { busy = false; var h = $('.view:not([hidden]) h1[tabindex]'); if (h) h.focus({ preventScroll: true }); if (wanted && wanted !== view) { var n = wanted; wanted = null; go(n); } wanted = null; });
  }
  addEventListener('hashchange', function () { go(location.hash.slice(1) || 'home'); });
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || a.classList.contains('skip')) return; if (a.hash.slice(1) === (location.hash.slice(1) || 'home')) { e.preventDefault(); go(a.hash.slice(1)); } });

  /* page change: a bank of cloud blows across, the page swaps while it covers everything */
  var clouds = $('#clouds'), bank = $('.bank', clouds), wisps = $$('.wisp', clouds);
  function sweep(dir, middle, done) {
    var t0 = 0, T = 1240, swapped = false, w = innerWidth, h = innerHeight, e = 1.12 * h * .5531, bw = 1.3 * w + 2 * e, from = w + 30, to = -bw - 30, ww = wisps[0].offsetWidth || 500;
    clouds.style.visibility = 'visible'; top.classList.add('cloudy');
    function at(t) {
      var u = 2 * t - 1, s = .5 + .5 * (u < 0 ? -1 : 1) * Math.pow(Math.abs(u), 1.7), p = dir > 0 ? s : 1 - s;
      bank.style.transform = 'translate3d(' + mix(from, to, p).toFixed(1) + 'px,' + (Math.sin(t * 3) * h * .018).toFixed(1) + 'px,0)';
      wisps.forEach(function (el, i) { var q = clamp(t * 1.35 - (i ? .34 : .02), 0, 1); q = dir > 0 ? q : 1 - q; el.style.transform = 'translate3d(' + mix(w + ww * .6, -ww * 1.8, q).toFixed(1) + 'px,' + (h * (i ? .50 : .02)).toFixed(1) + 'px,0) scale(' + (i ? 1.5 : 1.9) + ')'; });
    }
    at(0);
    requestAnimationFrame(function f(now) {
      if (!t0) t0 = now; var t = clamp((now - t0) / T, 0, 1);
      if (!swapped && t >= .5) { swapped = true; at(.5); middle(); t0 = performance.now() - T * .5; requestAnimationFrame(f); return; }      // a slow phone may need a moment to lay out the new page: wait for it inside the cloud
      at(t); if (t >= 1) { clouds.style.visibility = 'hidden'; top.classList.remove('cloudy'); done(); return; } requestAnimationFrame(f);
    });
  }

  /* ---------- the title is a rubber band ---------- */
  var title = $('#title'), word = 'ASTMUN’27', letters = [], REST = 116, hover = spring(0, 60, 12), px = .5, born = performance.now();
  function shade(t) { var a = [205, 255, 216], b = [148, 185, 255]; return 'rgb(' + a.map(function (v, i) { return Math.round(mix(v, b[i], t)); }) + ')'; }
  title.textContent = '';
  word.split('').forEach(function (c, i) {
    if (c === '’') title.appendChild(document.createElement('br'));
    var s = document.createElement('span'); s.textContent = c; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--a', shade(i / word.length)); s.style.setProperty('--b', shade((i + 1) / word.length)); title.appendChild(s);
    letters.push({ el: s, w: spring(still ? REST : 62, 130, 9.5), g: spring(still ? 900 : 200, 150, 16), s: spring(1, 210, 11), y: spring(0, 120, 13), last: '' });
  });
  addEventListener('pointermove', function (e) { if (view !== 'home') return; px = e.clientX / innerWidth; hover.to = e.clientY < innerHeight * 1.0 ? 1 : 0; if (window.Jet && Jet.ok) Jet.point(px * 2 - 1, e.clientY / innerHeight * 2 - 1); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', function () { hover.to = 0; });
  function rubber(dt, t, f) {
    hover.step(dt); var r = title.getBoundingClientRect(), n = letters.length, two = tall.matches, wave = still ? -9 : ((t % 7.5) / 1.5) * (n + 4) - 2, G = [], sum = 0, age = (performance.now() - born) / 1000, out = ease(.015, .19, f);
    letters.forEach(function (l, i) { var c = (l.el.offsetLeft + l.el.offsetWidth / 2) / r.width, d = (c * r.width + r.left) / innerWidth - px, g = Math.exp(-d * d / .017) * hover.x + .75 * Math.exp(-Math.pow(i - wave, 2) / 1.6); G.push(g); sum += g; });
    letters.forEach(function (l, i) {
      var from = Math.abs(i - (n - 1) / 2) * .055, up = still || age > .25 + from, g = G[i] - sum / n;
      l.w.to = up ? clamp(REST + 30 * g - 50 * out, 62, 125) : 62; l.g.to = up ? clamp(900 - (hover.x * 260 * (1 - Math.min(1, G[i] * 1.4))) - 400 * out, 200, 900) : 200; l.s.to = 1 + .16 * G[i] + .5 * out; l.y.to = -out * (innerHeight * .75 + Math.abs(i - (n - 1) / 2) * 46);
      if (still) { l.w.x = REST; l.g.x = 900; l.s.x = 1; l.y.x = l.y.to; } else { l.w.step(dt); l.g.step(dt); l.s.step(dt); l.y.step(dt); }
      var a = '"wdth" ' + clamp(l.w.x, 62, 125).toFixed(1) + ',"wght" ' + clamp(l.g.x, 100, 900).toFixed(0), k = a + l.s.x.toFixed(3) + l.y.x.toFixed(1);
      if (k !== l.last) { l.last = k; l.el.style.fontVariationSettings = a; l.el.style.transform = 'translateY(' + l.y.x.toFixed(1) + 'px) scaleY(' + l.s.x.toFixed(3) + ')'; }
    });
  }

  /* ---------- the flight ---------- */
  var flight = $('#flight'), night = $('#night'), band = $('#band'), cover = $('#cover'), what = $$('.what'), date = $('#date'), pa = $('#puffa'), pb = $('#puffb'), group = $('#group'), tog = $('#together'), launch = $('#launch'), sky = $('#sky'), F = 0, NR = 0, bandH = 0, VH = innerHeight, tagline = $('.tagline'), descend = $('.descend');
  function measure() { VH = innerHeight; bandH = band.offsetHeight; aim(); if (window.Jet && Jet.ok) Jet.resize(); }
  function put(el, on, tr) { var v = on ? 'visible' : 'hidden'; if (el.style.visibility !== v) el.style.visibility = v; if (on && tr) el.style.transform = tr; }
  function fly(dt, t) {
    if (view !== 'home') return;
    /* 2.4 screens of scroll for the climb, a short pause, then the jet slides in beside us, and we hold there */
    var r = flight.getBoundingClientRect(), travel = r.height - VH, gone = -r.top / VH, f = clamp(gone / 2.4, 0, 1), nr = clamp((gone - 2.60) / .85, 0, 1), leave = clamp((-r.top - travel) / VH, 0, 1);
    F = still ? f : F + (f - F) * (1 - Math.exp(-dt * 8.5)); if (Math.abs(F - f) < .0004) F = f; NR = still ? nr : NR + (nr - NR) * (1 - Math.exp(-dt * 6.5)); if (Math.abs(NR - nr) < .0006) NR = nr;
    var g = group.getBoundingClientRect(), hr = tog.getBoundingClientRect().top; top.classList.toggle('day', F > .235 && hr > -descend.offsetHeight * .2);
    if (g.top < VH && g.bottom > 0 && !still) {
      var seen = 1 - tog.getBoundingClientRect().top / VH; group.style.transform = 'scale(' + mix(1.10, 1, ease(0, 1.15, seen)).toFixed(4) + ')';
      if (tall.matches) group.style.objectPosition = mix(22, 72, ease(.35, 1.5, seen)).toFixed(1) + '% 60%';   // phones only fit a third of us, so the photo pans across everyone
    }
    if (r.bottom < -40) { pause(launch); pause(sky); return; }
    var b = (F - .13) / .50, h1 = bandH * .36, y = mix(-bandH - 10, VH + 10, b), swap = b > 0 && y > -h1 * .3;
    put(band, b > 0 && b < 1, 'translateY(' + y.toFixed(1) + 'px)');
    put(night, !swap && b < 1); launch.style.transform = 'translateY(' + (ease(.14, .46, F) * 40).toFixed(2) + '%)';
    if (swap || b >= 1) { pause(launch); play(sky); } else { play(launch); if (F < .2) pause(sky); else play(sky); }
    var a1 = (F - .17) / .24, a2 = (F - .27) / .24;
    put(pa, a1 > 0 && a1 < 1, 'translateY(' + mix(-70, 130, a1).toFixed(2) + 'vh) scale(1.3)'); put(pb, a2 > 0 && a2 < 1, 'translateY(' + mix(-80, 130, a2).toFixed(2) + 'vh) scale(-1.7,1.7)');
    put(cover, F < .26); if (F < .28) { rubber(dt, t, F); tagline.style.opacity = 1 - ease(.01, .10, F); }
    what.forEach(function (w) { put(w, F < .09); w.style.opacity = 1 - ease(.01, .08, F); });
    date.style.opacity = 1 - ease(.02, .16, leave); if (F > .665) date.classList.add('in'); else if (F < .615) date.classList.remove('in');
    if (window.Jet && Jet.ok) Jet.frame(t, F, leave, still, NR); else fallback(F, leave, NR);
  }
  ticks.push(fly);
  /* no 3D on this device: two still pictures do the same job */
  var pics = null;
  function fallback(f, leave, near) {
    if (!window.jetFailed) return;
    if (!pics) { pics = ['jet-ghost', 'jet-day', 'jet-near'].map(function (n) { var i = new Image(); i.src = 'img/' + n + '.webp'; i.alt = ''; i.className = 'pic ' + n; $('#stage').insertBefore(i, cover); return i; }); $('#jet').style.display = 'none'; }
    put(pics[0], f < .5, 'translate(-50%,-50%) translateY(' + (-ease(.1, .5, f) * 90) + 'vh)'); put(pics[1], f > .5 && near < .5, 'translate(-50%,-50%) translateX(' + mix(70, 0, ease(.5, .75, f)) + 'vw) scale(' + (1 + near * 1.6) + ')'); put(pics[2], near >= .5, 'translateX(' + (mix(30, 0, ease(.5, 1, near)) - leave * 150) + 'vw)');
  }
  window.startJet = function () { var ok = window.Jet && Jet.start($('#jet'), tall.matches); if (!ok) window.jetFailed = true; else measure(); };
  (function drag() { var s = $('#stage'), x = null; s.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') x = e.clientX; }); addEventListener('pointerup', function () { x = null; }); s.addEventListener('click', function () { if (NR > .5 && window.Jet && Jet.salute) Jet.salute(); }); addEventListener('pointermove', function (e) { if (x === null || !window.Jet) return; Jet.twist((e.clientX - x) * .0016); x = e.clientX; }, { passive: true }); })();

  /* ---------- gold strings you can pluck ---------- */
  $$('[data-string]').forEach(function (box) {
    var o = 0, v = 0, at = .5, held = false, fixed = false, last = null, ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path'); s.setAttribute('aria-hidden', 'true'); s.appendChild(p); box.appendChild(s);
    function draw() { var w = box.clientWidth, m = 45, x = clamp(at, .04, .96) * w; p.setAttribute('d', 'M0 ' + m + 'Q' + x + ' ' + (m + o * 2) + ' ' + w + ' ' + m); }
    box.pluck = function () { at = .3 + Math.random() * .4; v = 330; };
    box.bend = function (f) { var q = 1 - 2 * at, k = Math.abs(q) < .001 ? f : (Math.sqrt(Math.max(0, at * at + q * f)) - at) / q; return 4 * k * (1 - k) * o; };   // how far the string is off its line at f
    box.hit = function (f, p) { at = f; v += p; }; box.pull = function (f, y) { at = f; o = y; v = 0; fixed = true; };
    box.addEventListener('pointermove', function (e) { var b = box.getBoundingClientRect(), y = e.clientY - b.top - 45; if (last !== null && (y > 0) !== (last > 0)) held = true; last = y; if (held) { at = (e.clientX - b.left) / b.width; o = clamp(y * .4, -11, 11); v = 0; if (Math.abs(y) > 28) held = false; } }, { passive: true });
    box.addEventListener('pointerleave', function () { held = false; last = null; });
    draw(); addEventListener('resize', draw);
    ticks.push(function (dt) { if (held || fixed) { fixed = false; draw(); return; } if (Math.abs(o) < .05 && Math.abs(v) < 2) return; for (var n = 4; n--;) { v += (-o * 1500 - v * 9) * dt / 4; o += v * dt / 4; } if (still) o = v = 0; draw(); });
  });

  /* ---------- placards that wobble ---------- */
  var cards = $$('.card').map(function (el, i) {
    var c = { el: el, x: spring(0, 120, 13), y: spring(0, 120, 13) };
    el.addEventListener('pointermove', function (e) { var b = el.getBoundingClientRect(); c.y.to = ((e.clientX - b.left) / b.width - .5) * 12; c.x.to = -((e.clientY - b.top) / b.height - .5) * 9; });
    el.addEventListener('pointerleave', function () { c.x.to = c.y.to = 0; }); el.addEventListener('pointerdown', function () { c.x.v += 150; c.y.v += (Math.random() - .5) * 200; }); return c;
  });
  enter.committees = function () { cards.forEach(function (c, i) { c.x.x = still ? 0 : -84; c.x.v = 0; c.hold = .30 + i * .11; }); };
  ticks.push(function (dt) { if (view !== 'committees') return; cards.forEach(function (c) { if (c.hold > 0) { c.hold -= dt; c.el.style.transform = 'rotateX(' + c.x.x + 'deg)'; return; } c.x.step(dt); c.y.step(dt); c.el.style.transform = 'rotateX(' + clamp(c.x.x, -88, 40).toFixed(2) + 'deg) rotateY(' + c.y.x.toFixed(2) + 'deg)'; }); });

  /* ---------- photo strip ---------- */
  var reel = $('#reel'), box = $('#box');
  PHOTOS.forEach(function (p) {
    var f = document.createElement('figure'), b = document.createElement('button'), i = new Image(p[1], p[2]), c = document.createElement('figcaption'), d = document.createElement('div'); b.type = 'button'; i.loading = 'lazy'; i.draggable = false; i.src = 'img/' + p[0] + '.jpg'; i.alt = p[4]; c.textContent = p[3]; b.appendChild(i); d.appendChild(b); d.appendChild(c); f.appendChild(d); reel.appendChild(f);
    b.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); return; } $('img', box).src = i.src; $('img', box).alt = p[4]; $('p', box).textContent = p[3]; box.showModal(); });
  });
  WALL.forEach(function (p) {
    var f = document.createElement('figure'), b = document.createElement('button'), i = new Image(p[1], p[2]), c = document.createElement('figcaption'); b.type = 'button'; i.loading = 'lazy'; i.decoding = 'async'; i.src = 'img/day-' + p[0] + '.jpg'; i.alt = p[3]; c.textContent = p[3]; b.appendChild(i); f.appendChild(b); f.appendChild(c); $('#wall').appendChild(f);
    b.addEventListener('click', function () { $('img', box).src = i.src; $('img', box).alt = p[3]; $('p', box).textContent = p[3]; box.showModal(); });
  });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  var figs = $$('figure', reel), moved = 0, down = null, glide = 0, pull = spring(0, 160, 14), lean = spring(0, 150, 11), lastX = 0;
  reel.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse' || e.button) return; down = { x: e.clientX, s: reel.scrollLeft }; moved = 0; glide = 0; });
  addEventListener('pointermove', function (e) { if (!down) return; var d = e.clientX - down.x; moved = Math.max(moved, Math.abs(d)); if (moved > 6) reel.classList.add('drag'); var want = down.s - d, max = reel.scrollWidth - reel.clientWidth; reel.scrollLeft = want; pull.x = want < 0 ? -want * .32 : want > max ? (max - want) * .32 : 0; pull.v = 0; glide = -(e.movementX || 0) * 60; });
  addEventListener('pointerup', function () { if (!down) return; down = null; setTimeout(function () { if (Math.abs(glide) < 30) reel.classList.remove('drag'); }, 0); });
  function shift(d) { var x = reel.scrollLeft, pad = parseFloat(getComputedStyle(reel).paddingLeft), i = figs.map(function (f) { return Math.abs(f.offsetLeft - reel.offsetLeft - pad - x); }), n = i.indexOf(Math.min.apply(null, i)) + d; reel.scrollTo({ left: figs[clamp(n, 0, figs.length - 1)].offsetLeft - reel.offsetLeft - pad, behavior: still ? 'auto' : 'smooth' }); }
  $('#prev').onclick = function () { shift(-1); }; $('#next').onclick = function () { shift(1); }; reel.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); shift(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); shift(-1); } });
  enter['mock-debate'] = function () { reel.scrollLeft = 0; lastX = 0; if (!still) { pull.x = Math.min(700, innerWidth * .7); pull.v = 0; } };
  ticks.push(function (dt) {
    if (view !== 'mock-debate' || still) return;
    if (!down && Math.abs(glide) > 30) { reel.scrollLeft += glide * dt; glide *= Math.exp(-dt * 3.4); if (Math.abs(glide) <= 30) reel.classList.remove('drag'); }
    if (!down) pull.step(dt); var x = reel.scrollLeft, sp = (x - lastX) / Math.max(dt, .001); lastX = x; lean.to = clamp((sp - pull.v) / 1500, -1, 1); lean.step(dt);
    var k = lean.x, tr = 'translateX(' + pull.x.toFixed(1) + 'px) skewX(' + (-k * 2).toFixed(2) + 'deg) scaleX(' + (1 + Math.abs(k) * .02).toFixed(4) + ')'; if (tr !== reel.tr) { reel.tr = tr; figs.forEach(function (f) { f.firstChild.style.transform = tr; }); }
  });

  /* ---------- flip board: one canvas, letters stamped from a ready-made sheet, only the flaps that turn are redrawn ---------- */
  var board = $('#board'), flaps = $('#flaps'), fc = flaps.getContext('2d'), AZ = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ', sheet = document.createElement('canvas'), chars = AZ, cell = null, all = [], beat = 0, idle = 0, spun = false;
  BOARD.forEach(function (r, n) {
    r.forEach(function (s, side) { s = (s + '            ').slice(0, 12); s.split('').forEach(function (c, i) { if (chars.indexOf(c) < 0) chars += c; all.push({ row: n, side: side, i: i, to: c, now: still ? c : ' ', was: ' ', left: 0, wait: 0, half: false }); }); });
    var li = document.createElement('li'); li.textContent = r[0].toLowerCase() + ': ' + r[1].toLowerCase(); $('#boardtext').appendChild(li);
  });
  function build() {
    var W = board.clientWidth - parseFloat(getComputedStyle(board).paddingLeft) * 2; if (W < 40) return;
    var phone = innerWidth <= 760, d = Math.min(devicePixelRatio || 1, 2), gap = Math.max(2, W * .003), cols = phone ? 12 : 25, w = (W - gap * (cols - 1)) / cols, h = w / .68, lead = phone ? gap : 0, space = Math.max(phone ? 16 : 12, W * .013);
    cell = { d: d, w: Math.floor(w * d), h: Math.floor(h * d) };
    all.forEach(function (c) { c.x = Math.round((c.i + (phone ? 0 : c.side * 13)) * (w + gap) * d); c.y = Math.round((phone ? c.row * (2 * h + lead + space) + c.side * (h + lead) : c.row * (h + space)) * d); });
    var H = phone ? 4 * (2 * h + lead) + 3 * space : 4 * h + 3 * space; H *= BOARD.length === 4 ? 1 : BOARD.length / 4;
    flaps.width = Math.round(W * d); flaps.height = Math.ceil(H * d); flaps.style.height = H + 'px';
    sheet.width = chars.length * cell.w; sheet.height = 2 * cell.h; var g = sheet.getContext('2d'), rad = cell.w * .12; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + Math.round(cell.w * .82) + 'px Archivo, "Arial Black", sans-serif';
    for (var k = 0; k < 2; k++) for (var n = 0; n < chars.length; n++) {
      var x = n * cell.w, y = k * cell.h, up = g.createLinearGradient(0, y, 0, y + cell.h); up.addColorStop(0, '#20293f'); up.addColorStop(.49, '#1c2538'); up.addColorStop(.5, '#2a3554'); up.addColorStop(1, '#232d48');
      g.fillStyle = up; g.beginPath(); g.moveTo(x + rad, y); g.arcTo(x + cell.w, y, x + cell.w, y + cell.h, rad); g.arcTo(x + cell.w, y + cell.h, x, y + cell.h, rad); g.arcTo(x, y + cell.h, x, y, rad); g.arcTo(x, y, x + cell.w, y, rad); g.fill();
      g.fillStyle = k ? '#f0bb2b' : '#f3f7ff'; g.save(); g.translate(x + cell.w / 2, y + cell.h * .53); g.scale(1, 1.34); g.fillText(chars[n], 0, 0); g.restore(); g.fillStyle = 'rgba(4, 6, 13, .85)'; g.fillRect(x, y + Math.round(cell.h * .495), cell.w, Math.max(1, Math.round(cell.h * .014)));
    }
    all.forEach(stamp);
  }
  function stamp(c) {
    var w = cell.w, h = cell.h, m = h >> 1, sy = c.side * h; fc.clearRect(c.x, c.y, w, h);
    fc.drawImage(sheet, chars.indexOf(c.now) * w, sy, w, h, c.x, c.y, w, h);
    if (c.half) fc.drawImage(sheet, chars.indexOf(c.was) * w, sy + m, w, h - m, c.x, c.y + m, w, h - m);       // top flap has fallen, lower half still shows the old letter
  }
  function flip(n, wait) { all.forEach(function (c) { if (c.row === n) { c.left = 4 + Math.round((c.i + c.side * 12) * .4 + Math.random() * 3); c.wait = wait || 0; } }); }
  enter.schedule = function () { if (!still) all.forEach(function (c) { c.now = c.was = ' '; c.half = false; }); build(); if (!still) BOARD.forEach(function (r, i) { flip(i, 8 + i * 6); }); idle = 0; };
  board.addEventListener('click', function (e) { if (still || all.some(function (c) { return c.left; })) return; var b = flaps.getBoundingClientRect(); flip(clamp(Math.floor((e.clientY - b.top) / b.height * BOARD.length), 0, BOARD.length - 1)); });
  addEventListener('resize', function () { if (view === 'schedule') build(); }); if (document.fonts) { document.fonts.load('700 20px Archivo').then(function () { if (view === 'schedule') build(); }, function () { }); }
  ticks.push(function (dt) {
    if (view !== 'schedule' || still || !cell) return; beat += dt; idle += dt; if (idle > 12) { idle = 0; flip(Math.floor(Math.random() * BOARD.length)); } if (beat < .042) return; beat = 0;
    all.forEach(function (c) {
      if (c.half) { c.half = false; stamp(c); return; } if (!c.left) return; if (c.wait > 0) { c.wait--; return; }
      c.left--; c.was = c.now; c.now = c.left ? AZ[Math.floor(Math.random() * AZ.length)] : c.to; c.half = true; stamp(c);
    });
  });

  /* ---------- badges on lanyards ---------- */
  var rope = $('#rope'), hangs = $$('.hang').map(function (el, i) {
    var h = { el: el, a: 0, va: 0, s: spring(1, 230, 9), y: spring(0, 60, 13), grab: null, i: i }, badge = $('.badge', el);
    badge.addEventListener('pointerdown', function (e) { if (e.button) return; var b = el.parentNode.getBoundingClientRect(); h.grab = { x: b.left + b.width / 2, y: b.top, len: Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top), off: Math.atan2(e.clientX - b.left - b.width / 2, e.clientY - b.top) + h.a * Math.PI / 180 }; if (e.pointerType === 'mouse') e.preventDefault(); });
    badge.addEventListener('pointerenter', function (e) { h.va += clamp((e.movementX || 4) * 2, -22, 22); }); return h;
  });
  addEventListener('pointermove', function (e) { hangs.forEach(function (h) { if (!h.grab) return; var dx = e.clientX - h.grab.x, dy = e.clientY - h.grab.y, a = clamp((h.grab.off - Math.atan2(dx, Math.max(dy, 30))) * 180 / Math.PI, -58, 58); h.va = (a - h.a) * 12; h.a = a; h.s.x = clamp(Math.hypot(dx, dy) / h.grab.len, .92, 1.16); h.s.v = 0; }); }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(function (n) { addEventListener(n, function () { hangs.forEach(function (h) { h.grab = null; }); }); });
  enter['our-team'] = function () { hangs.forEach(function (h) { h.a = still ? 0 : 5 - h.i * 3; h.va = 0; h.y.x = still ? 0 : -420; h.y.v = 0; h.wait = h.i * .10; h.landed = still; }); spots(); };
  function spots() { var r = rope.getBoundingClientRect(), y0 = hangs[0].el.parentNode.offsetTop; hangs.forEach(function (h) { var li = h.el.parentNode, b = li.getBoundingClientRect(); h.f = r.width && li.offsetTop - y0 < 9 ? (b.left + b.width / 2 - r.left) / r.width : null; }); }
  addEventListener('resize', spots);
  ticks.push(function (dt, t) {
    if (view !== 'our-team' || still) return;
    hangs.forEach(function (h) { if (h.wait > 0) { h.wait -= dt; } else { h.y.step(dt); if (!h.grab) { h.va += (-h.a * 26 - h.va * 3.4 + Math.sin(t * .9 + h.i * 1.7) * 5) * dt; h.a += h.va * dt; h.s.step(dt); } } if (!h.landed && h.y.x >= 0) { h.landed = true; if (h.f !== null) rope.hit(h.f, 170); } if (h.grab && h.f !== null) rope.pull(h.f, clamp((h.s.x - 1) * 190, -14, 30)); h.el.style.transform = 'translateY(' + (h.y.x + (h.f === null ? 0 : rope.bend(h.f))).toFixed(1) + 'px) rotate(' + h.a.toFixed(2) + 'deg) scaleY(' + h.s.x.toFixed(3) + ')'; });
  });

  /* ---------- FAQ opens with a bounce ---------- */
  $$('details').forEach(function (d) {
    var s = $('summary', d), c = $('div', d), run = null;
    s.addEventListener('click', function (e) {
      if (still || !c.animate) return; e.preventDefault(); if (run) run.cancel(); var open = !d.open || d.closing; d.closing = !open; if (open) d.open = true; var h = c.scrollHeight;
      run = c.animate(open ? [{ height: 0 }, { height: h + 'px' }] : [{ height: h + 'px' }, { height: 0 }], { duration: open ? 560 : 240, easing: open ? 'cubic-bezier(.3,1.75,.5,1)' : 'ease-in' }); run.onfinish = function () { run = null; if (!open) { d.open = false; d.closing = false; } };
    });
  });

  /* ---------- the live Google map loads on the real site; previews block it ---------- */
  if (!/claude|anthropic/i.test(location.hostname) && location.protocol !== 'file:') { var m = document.createElement('iframe'); m.title = 'Map to the school'; m.loading = 'lazy'; m.src = 'https://www.google.com/maps?q=Mehmet+Altun+Havac%C4%B1l%C4%B1k+ve+Uzay+Teknolojileri+Lisesi+Melikgazi+Kayseri&output=embed'; $('#map').insertBefore(m, $('#map .btn')); }

  /* ---------- run ---------- */
  addEventListener('scroll', function () { top.classList.toggle('small', scrollY > 90); }, { passive: true });
  addEventListener('resize', measure); if (document.fonts) document.fonts.ready.then(measure); addEventListener('load', measure);
  var before = performance.now(), clock = 0;
  function loop(now) { var dt = clamp((now - before) / 1000, 0, .05); before = now; clock += dt; for (var i = 0; i < ticks.length; i++) ticks[i](dt, clock); if (!window.__hold) requestAnimationFrame(loop); }
  window.__step = function (ms) { before = performance.now() - ms; loop(performance.now()); };
  go(location.hash.slice(1) || 'home', true); born = performance.now(); requestAnimationFrame(loop);
})();
