/* CFFR capstone player. Plain JS, classic script, runs from file:// as well as a web server.
   Reads window.CAP (lines.js), window.VO_CLIPS (clips.js) and window.LIP_CLIPS (lips.js).
   URL flags: ?qa=1 (jump panel)  &mute=1  &fast=1  &at=<node id>  &flags=silence:held,recovery:no
*/
(function () {
  'use strict';
  var C = window.CAP, VO = window.VO_CLIPS || {}, LIPS = {};
  (window.LIP_CLIPS || []).forEach(function (id) { LIPS[id] = 1; });
  var FLOW = C.FLOW;
  var Q = new URLSearchParams(location.search);
  var QA = Q.get('qa') === '1', FAST = Q.get('fast') === '1';
  var KEY = 'cffr-capstone-v2';
  var ABORT = { abort: true };
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return document.getElementById(id); }
  function h(tag, props, kids) {
    var el = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'on') Object.keys(v).forEach(function (e) { el.addEventListener(e, v[e]); });
      else if (k === 'style') el.setAttribute('style', v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c != null) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return el;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  /* Things leave the way they came: animate out, then hide. Showing it again meanwhile cancels the hide. */
  function hideOut(el, ms) {
    if (!el || el.hidden) return;
    if (document.body.classList.contains('rm') || FAST) { el.hidden = true; el.classList.remove('leaving'); return; }
    var id = el._out = (el._out || 0) + 1;
    el.classList.add('leaving');
    setTimeout(function () { if (el._out === id) { el.hidden = true; el.classList.remove('leaving'); } }, ms || 260);
  }
  function showIn(el) {
    if (!el) return;
    el._out = (el._out || 0) + 1;
    if (el.classList.contains('leaving')) { el.classList.remove('leaving'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    el.hidden = false;
  }
  function announce(t) { var l = $('live'); l.textContent = ''; setTimeout(function () { l.textContent = t; }, 40); }
  function words(t) { return (t || '').split(/\s+/).filter(Boolean).length; }
  function readMs(t) { return Math.max(2200, words(t) / 2.7 * 1000 + 1200); }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-CA'); }
  function stripTags(t) { return t; }

  /* ---------- Scenes ---------- */
  var SCENE_IMG = { host: 'host', street: 'street', door: 'door', kitchen: 'kitchen', kitchen_phone: 'kitchen', tyler: 'tyler',
    kitchen_card: 'kitchen_card', card_quiet: 'card_quiet', table: 'table', gary: 'gary', walter_low: 'walter_low', joanne: 'joanne', car: 'car',
    desk: 'desk', marisol: 'marisol', driveway: 'film_driveway_start', nextdoor: 'nextdoor', kitchen_next: 'kitchen_next',
    giftcards: 'giftcards', fridge: 'fridge' };
  var SCENE_ALT = { host: 'The course host, in a bright office.', street: "Walter's street in Oshawa: snow on the lawns, a brick bungalow.",
    door: "Walter at his front door in his coat, phone to his ear, bank book in hand.", kitchen: "Walter at his kitchen table.",
    kitchen_phone: "Walter at his kitchen table, on the phone.", tyler: 'Tyler in his residence room, on the phone, just woken up.',
    kitchen_card: 'Walter on the phone to his bank, his card in his hand.', card_quiet: 'Walter, the call over, turning his credit card over in his fingers.', table: "Walter's kitchen table from above, his notepad in the middle.",
    gary: "Gary, Walter's son, standing over the kitchen table.", walter_low: 'Walter alone at the table, looking toward the window. A framed photo of Dot.',
    joanne: 'Joanne, your supervisor, at her desk with a headset.', car: 'Inside your car, parked on the street. Your hands on the wheel.',
    desk: "The fraud line desk at Northgate: a phone, a headset, a notepad.", marisol: 'Marisol in her parked car, phone to her ear.',
    driveway: "Through Walter's kitchen window: someone hurrying up the front path.", nextdoor: 'Walter at his front door, smiling, a week later.',
    kitchen_next: 'Walter in his kitchen a week later. A list is on the fridge.', giftcards: 'Gift cards and drugstore receipts on the kitchen table.',
    fridge: 'The fridge door: a handwritten list and a photo of Tyler.' };
  SCENE_ALT.film_driveway_start = SCENE_ALT.driveway;
  SCENE_ALT.film_nextweek_start = SCENE_ALT.nextdoor;
  var AMB = { street: 'street', door: 'street', nextdoor: 'street', driveway: 'kitchen', kitchen: 'kitchen', kitchen_phone: 'kitchen',
    kitchen_card: 'kitchen', card_quiet: 'kitchen', table: 'kitchen', gary: 'kitchen', walter_low: 'kitchen', joanne: 'kitchen', kitchen_next: 'kitchen',
    giftcards: 'kitchen', fridge: 'kitchen', tyler: 'kitchen', car: 'car', marisol: 'office', desk: 'office' };
  /* The first frame of each film shot, as a still, so the shot starts without a jump. */
  var FILM_STILL = { street: 'film_street_first', driveway: 'film_driveway_first', car: 'film_car_first', desk: 'film_desk_first', nextweek: 'film_nextweek_first' };
  ['first', 'end'].forEach(function (x) {
    SCENE_ALT['film_street_' + x] = SCENE_ALT.street; SCENE_ALT['film_driveway_' + x] = SCENE_ALT.driveway; SCENE_ALT['film_car_' + x] = SCENE_ALT.car;
    SCENE_ALT['film_desk_' + x] = SCENE_ALT.desk; SCENE_ALT['film_nextweek_' + x] = SCENE_ALT.nextdoor;
  });
  /* The last frame of each film shot, as a still. A shot dissolves onto it instead of freezing. */
  var FILM_END = { street: 'film_street_end', driveway: 'film_driveway_end', car: 'film_car_end', desk: 'film_desk_end', nextweek: 'film_nextweek_end' };

  /* ---------- Episodes and chapter context ---------- */
  var EPS = C.EPISODES || [];
  var CTX = [], cur = { ch: null, act: '', help: 'coached', ep: 0 };
  FLOW.forEach(function (n, i) {
    if (n.t === 'chapter') cur = { ch: n, act: n.act || '', help: n.help || 'coached', ep: n.ep || 0 };
    CTX[i] = cur;
  });
  function idxOf(id) { for (var i = 0; i < FLOW.length; i++) if (FLOW[i].id === id) return i; return -1; }
  function epInfo(k) { return EPS.filter(function (e) { return e.n === k; })[0] || null; }
  /* An episode runs from its first chapter to its recap. The last one runs to the debrief chapter. */
  function epRange(k) {
    var a = -1, b = -1;
    FLOW.forEach(function (n, i) {
      if (n.t === 'chapter' && n.ep === k && a < 0) a = i;
      if (n.t === 'recap' && n.ep === k) b = i;
    });
    if (b < 0) b = idxOf('ch10');
    return { a: a, b: b };
  }
  function epResults(st, k) {
    var r = epRange(k), out = [];
    for (var i = r.a; i <= r.b; i++) {
      var n = FLOW[i]; if (!n) continue;
      [n.id, n.id + '_honest'].forEach(function (id) { if (st.first[id]) out.push(st.first[id].g); });
    }
    return out;
  }
  function resultWords(res) {
    var c = { best: 0, ok: 0, poor: 0 };
    res.forEach(function (g) { c[g]++; });
    var parts = [];
    if (c.best) parts.push(c.best + ' best');
    if (c.ok) parts.push(c.ok + ' partly right');
    if (c.poor) parts.push(c.poor + ' to practise');
    return parts.join(', ');
  }
  function resultDots(res) {
    return h('span', { class: 'rdots', role: 'img', 'aria-label': 'First choices: ' + (resultWords(res) || 'none yet') },
      res.map(function (g) { return h('i', { class: 'gdot ' + g }); }));
  }

  /* ---------- State ---------- */
  var S, run = 0, paused = false, skipReq = false, restartReq = false, inLine = false, lastLine = null;
  var SET = { cc: true, sound: Q.get('mute') !== '1', video: !RM, rm: RM, keys: true };
  var reviewReturn = null, storageIssue = '', restoring = false;
  function fresh() {
    return { version: 2, idx: 0, flags: {}, risk: null, trust: null, first: {}, hints: {}, log: [], snaps: {}, crossed: {},
      visited: {}, effects: {}, feedback: null, tourSeen: false, done: false, replay: false, step: null, lastTime: '' };
  }
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function noStorage() {
    storageIssue = "This browser can't save your place. Keep this tab open to finish.";
    if (!$('saveWarning')) {
      var note = h('p', { class: 'warn', id: 'saveWarning', role: 'status', text: storageIssue });
      $('app').insertBefore(note, $('main'));
    }
  }
  function save() {
    if (S.replay || restoring) return;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { noStorage(); }
  }
  function object(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function valid(s) {
    if (!object(s) || (s.version != null && s.version !== 2) || typeof s.idx !== 'number' || !FLOW[s.idx] ||
        typeof s.done !== 'boolean' || s.replay || !Array.isArray(s.log) ||
        !['first', 'flags', 'snaps', 'visited', 'crossed', 'effects', 'hints'].every(function (k) { return object(s[k]); })) return false;
    if (!s.log.every(function (e) { return object(e) && typeof e.t === 'string'; })) return false;
    var active = FLOW[s.idx];
    if (s.done && active.t !== 'debrief') return false;
    if (s.work && (active.t !== 'work' || s.work.id !== active.id || !object(s.work.fields) ||
        !Array.isArray(s.work.order) || !s.work.order.every(function (id) { return typeof id === 'string'; }))) return false;
    if (s.pending && !(active.opts || []).some(function (o) { return o.k === s.pending; })) return false;
    if (s.logStart != null && (typeof s.logStart !== 'number' || s.logStart < 0 || s.logStart % 1)) return false;
    if (!Object.keys(s.snaps).every(function (id) {
      var sn = s.snaps[id];
      return idxOf(id) >= 0 && object(sn) && object(sn.flags) && (!sn.prompt || typeof sn.prompt.text === 'string');
    })) return false;
    if (!Object.keys(s.crossed).every(function (id) {
      var n = FLOW[idxOf(id)];
      return n && n.opts && Array.isArray(s.crossed[id]) && s.crossed[id].every(function (k) {
        return n.opts.some(function (o) { return o.k === k && o.then === 'rewind'; });
      });
    })) return false;
    if (s.feedback && (s.feedback.id !== FLOW[s.idx].id || !(FLOW[s.idx].opts || []).some(function (o) { return o.k === s.feedback.k; }))) return false;
    return Object.keys(s.first).every(function (id) {
      var f = s.first[id], n = FLOW[idxOf(id.replace(/_honest$/, ''))];
      if (!n || !object(f) || typeof f.v !== 'number' || f.v < 0 || f.v > 1 || f.g !== gOf(f.v) ||
          !Array.isArray(f.caps) || typeof f.k !== 'string' ||
          (f.answers && (!Array.isArray(f.answers) || !f.answers.every(function (a) { return typeof a === 'string'; })))) return false;
      if (id !== n.id) n = n.honest;
      return n && (n.kind || (n.opts || []).some(function (o) { return o.k === f.k && o.g === f.g; }));
    });
  }
  function load() {
    var raw;
    try { raw = localStorage.getItem(KEY); } catch (e) { noStorage(); return null; }
    if (!raw) return null;
    try {
      var s = JSON.parse(raw);
      if (valid(s) && (!s.final || (s.done && valid(s.final) && s.final.done && !s.final.final))) {
        s.version = 2;
        return s;
      }
    } catch (e) { /* Offer a fresh start below. */ }
    storageIssue = "Your saved week is incomplete. Start a new week to continue.";
    return null;
  }
  function snap() { return { flags: copy(S.flags), risk: S.risk, trust: S.trust, time: S.lastTime, log: S.log.length }; }
  function test(cond) { var p = cond.split('='); return (S.flags[p[0]] || '') === p[1]; }
  function derive() {
    var c = S.flags.card;
    if (c === 'now' || c === 'table') S.flags.cardrisk = 'no';
    else if (c === 'late' || c === 'missed') S.flags.cardrisk = 'yes';
  }
  function gOf(v) { return v >= 0.99 ? 'best' : v >= 0.5 ? 'ok' : 'poor'; }
  function vOf(g) { return g === 'best' ? 1 : g === 'ok' ? 0.5 : 0; }
  function record(id, g, v, k, caps, label, answers) {
    if (S.done || S.replay || S.first[id]) return;
    S.first[id] = { g: g, v: v == null ? vOf(g) : v, k: k || '', caps: caps || [], hint: !!S.hints[id], label: label || '' };
    if (answers) S.first[id].answers = answers;
    save();
  }

  /* ---------- Timing that respects pause, skip and abort ---------- */
  function sleep(ms, token, skippable) {
    return new Promise(function (res, rej) {
      var el = 0, last = performance.now();
      var iv = setInterval(function () {
        var now = performance.now();
        if (!paused) el += now - last;
        last = now;
        if (token !== run) { clearInterval(iv); rej(ABORT); return; }
        if (paused) return;
        if (restartReq && skippable) { restartReq = false; el = 0; }
        if (el >= ms || (skippable && skipReq)) { clearInterval(iv); res(); }
      }, 50);
    });
  }
  function swallow(e) { if (e !== ABORT && window.console) console.error(e); }

  /* ---------- Media ---------- */
  var VOA = new Audio(), AMBA = new Audio(), sounds = [], vids = [], vid, stillA, stillB, showA = true, vidMode = null, ambNow = '';
  VOA.preload = 'auto';
  AMBA.loop = true; AMBA.volume = 0.22;

  /* Warm the browser cache one step ahead, so a hosted copy doesn't stall when a clip starts. */
  var warm = {}, warmEls = [];
  function preload(kind, src) {
    if (FAST || warm[src] || location.protocol === 'file:') return;
    warm[src] = 1;
    if (kind === 'img') { new Image().src = src; return; }
    var el = document.createElement(kind);
    el.preload = 'auto'; el.muted = true; el.src = src;
    warmEls.push(el);
    if (warmEls.length > 8) { var old = warmEls.shift(); old.removeAttribute('src'); try { old.load(); } catch (e) { } }
  }
  function preloadLine(line) {
    if (!line) return;
    if (VO[line.id] != null) preload('audio', 'assets/vo/' + line.id + '.mp3');
    if (SET.video && LIPS[line.id]) preload('video', 'assets/lip/' + line.id + '.mp4');
    if (line.scene) { preload('img', imgFile(line.scene)); preloadPool(line.scene); }
    if (SH.line[line.id]) preloadPool(SH.line[line.id]);
    if (SH.home[line.who]) preloadPool(SH.home[line.who]);
  }
  function preloadPool(sc) { (SH.pools[sc] || []).forEach(function (f) { preload('img', imgFile(f)); }); }
  function preloadNode(n) {
    if (!n) return;
    if (n.scene) { preload('img', imgFile(n.scene)); preloadPool(n.scene); }
    if (n.video && SH.filmAfter[n.video]) SH.filmAfter[n.video].forEach(function (f) { preload('img', imgFile(f)); });
    if (n.video) { preload('img', imgFile(FILM_STILL[n.video] || n.still)); preload('img', imgFile(FILM_END[n.video] || n.still)); if (SET.video) preload('video', 'assets/video/' + n.video + '.mp4'); }
    if (n.lines && n.lines[0] && n.lines[0].id) preloadLine(n.lines[0]);
  }

  function imgFile(sc) { return 'assets/img/' + (SCENE_IMG[sc] || sc) + '.jpg'; }

  /* ---------- Camera: every still gets its own slow move, toward the point that matters in it ---------- */
  var SH = window.SHOTS || { files: {}, pools: {}, home: {}, phoneYou: {}, line: {}, filmAfter: {}, hold: {}, lipBase: {}, noLip: {} };
  function shotOf(name) {
    var f = SH.files[name] || SH.files[SCENE_IMG[name]];
    return f ? { k: f[0], faces: f[1] ? f[1].split(' ') : [], fx: f[2], fy: f[3] } : { k: 'base', faces: [], fx: .5, fy: .42 };
  }
  function hashOf(s) { var x = 2166136261; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; }
  function rng(seed) { var x = (seed >>> 0) || 1; return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
  /* Two key positions for a move: scale, and a shift in % that never shows the picture's edge. */
  function camMoves(s, kind, r) {
    var dx = s.fx - .5, dy = s.fy - .45, side = r() < .5 ? -1 : 1;
    switch (kind) {
      case 'idle': return [{ s: 1, x: 0, y: 0 }, { s: 1.06, x: -dx * 4, y: -dy * 3 }];
      case 'wide': return [{ s: 1.1, x: side * 2.6, y: 0 }, { s: 1.1, x: -side * 2.6, y: -.6 }];
      case 'ots': case 'prof': return [{ s: 1.05, x: side * 1.8, y: 0 }, { s: 1.11, x: -dx * 5 - side * .6, y: -dy * 4 }];
      case 'ins': return r() < .7 ? [{ s: 1.05, x: 0, y: 1.2 }, { s: 1.16, x: -dx * 6, y: -dy * 5 }] : [{ s: 1.14, x: -side * 2.2, y: 0 }, { s: 1.14, x: side * 2.2, y: 0 }];
      case 'high': return [{ s: 1.14, x: 0, y: 1.6 }, { s: 1.05, x: 0, y: -.4 }];
      case 'low': return [{ s: 1.04, x: 0, y: -1 }, { s: 1.11, x: -dx * 4, y: 1 }];
      case 'hold': return [{ s: 1.02, x: 0, y: 0 }, { s: 1.09, x: -dx * 4, y: -dy * 3 }];
      default: return r() < .72 ? [{ s: 1.03, x: 0, y: 0 }, { s: 1.1, x: -dx * 5, y: -dy * 4 }] : [{ s: 1.11, x: -dx * 5, y: -dy * 4 }, { s: 1.03, x: 0, y: 0 }];
    }
  }
  function camTf(m, s) {
    var mx = (m.s - 1) * 100, edge = 3;   /* .kb overhangs the frame by 3.5% on each side */
    var x = Math.max(-(mx * (1 - s.fx) + edge), Math.min(mx * s.fx + edge, m.x));
    var y = Math.max(-(mx * (1 - s.fy) + edge), Math.min(mx * s.fy + edge, m.y));
    return 'translate(' + x.toFixed(2) + '%, ' + y.toFixed(2) + '%) scale(' + m.s.toFixed(3) + ')';
  }
  function camStop(el) { if (el._cam) { try { el._cam.cancel(); } catch (e) { } el._cam = null; } el.style.transform = ''; }
  function camRun(el, name, kind, ms, seed) {
    camStop(el);
    if (SET.rm || FAST || !el.animate || kind === 'none') return;
    var s = shotOf(name), mv = camMoves(s, kind, rng(seed || hashOf(name)));
    el.style.transformOrigin = (s.fx * 100).toFixed(1) + '% ' + (s.fy * 100).toFixed(1) + '%';
    var a = el.animate([{ transform: camTf(mv[0], s) }, { transform: camTf(mv[1], s) }],
      { duration: Math.max(1500, ms), easing: kind === 'idle' ? 'cubic-bezier(.25,.1,.25,1)' : 'linear', fill: 'forwards' });
    el._cam = a; el._camKind = kind;
    if (paused) a.pause();
  }
  function camNow(el) { var t = getComputedStyle(el).transform; return t && t !== 'none' ? t : ''; }
  /* Freeze a still where it is (under a talking clip, so the two line up). */
  function camFreeze(el) { var t = camNow(el); if (el._cam) { try { el._cam.cancel(); } catch (e) { } el._cam = null; } el.style.transform = t; return t; }
  /* Carry on from wherever the still is, slowing to a stop: a shot that outlives its line never halts, and a still never jumps. */
  function camDrift(el, ms) {
    if (!el || SET.rm || FAST || !el.animate) return;
    var cur = camNow(el);
    if (el._cam) { try { el._cam.cancel(); } catch (e) { } }
    var a = el.animate([{ transform: cur || 'none' }, { transform: (cur || '') + ' scale(1.035)' }], { duration: ms || 24000, easing: 'cubic-bezier(.15,.5,.35,1)', fill: 'forwards' });
    el._cam = a; el._camKind = 'idle';
    if (paused) a.pause();
  }
  function camSettle(el) { if (el && el._cam && el._camKind !== 'idle') camDrift(el, 12000); }
  function camPause(p) { [stillA, stillB].forEach(function (el) { if (el && el._cam) { if (p) el._cam.pause(); else el._cam.play(); } }); }
  function visibleStill() { return showA ? stillA : stillB; }

  var sceneSeq = 0, shotNow = '', shotShown = '';
  /* Change the picture. A scene change dissolves; a cut within a scene is quick. The new picture only shows once it has decoded.
     opt: { cut: true for a cut, kind: the camera move ('idle' if left out, 'none' for no move), ms: how long the move runs } */
  function showScene(sc, opt) {
    if (!sc) return;
    opt = opt || {};
    var file = imgFile(sc);
    var on = showA ? stillA : stillB, off = showA ? stillB : stillA;
    var tail = vidMode === 'tail' ? vid : null;
    if (on.getAttribute('src') !== file) {
      var seq = ++sceneSeq;
      shotNow = sc;
      var swap = function () {
        if (seq !== sceneSeq) return;
        off.onload = off.onerror = null;
        shotShown = sc;
        off.classList.toggle('cut', !!opt.cut); on.classList.toggle('cut', !!opt.cut);
        camRun(off, sc, opt.kind || 'idle', opt.ms || 45000, opt.seed);
        if (tail && tail.classList.contains('show')) {
          /* A film shot is still covering the stills. Change them underneath it, then dissolve the shot away. */
          snapStill(off, true); snapStill(on, false);
          releaseTail(tail);
        } else { off.classList.add('show'); on.classList.remove('show'); }
        var gone = on;
        setTimeout(function () { if (!gone.classList.contains('show')) camStop(gone); }, 900);
      };
      off.setAttribute('src', file);
      showA = !showA;
      if (off.decode) off.decode().then(swap, swap);
      else if (off.complete && off.naturalWidth) swap(); else { off.onload = swap; off.onerror = swap; }
    } else {
      if (tail) releaseTail(tail);
    }
    if (SCENE_ALT[sc]) $('media').setAttribute('aria-label', SCENE_ALT[sc]);
    if (!/^(film_|shots\/)/.test(sc)) setAmb(AMB[sc] || '');
  }
  function snapStill(el, show) { el.style.transition = 'none'; el.classList.toggle('show', show); void el.offsetWidth; el.style.transition = ''; }
  /* A film shot that nothing needs any more keeps playing until the next picture is ready, so there is no cut back to its first frame. */
  function dropFilm() { if (vidMode === 'film' || vidMode === 'broll') vidMode = 'tail'; }
  function releaseTail(v) {
    var g = v._g;
    if (vid === v && vidMode === 'tail') vidMode = null;
    v.classList.remove('show'); v.onended = null;
    setTimeout(function () { if (v._g === g && !v.classList.contains('show')) { try { v.pause(); } catch (e) { } } }, 650);
  }
  function setAmb(name) {
    if (FAST) return;
    if (name === ambNow) { if (SET.sound && !paused && name && AMBA.paused) AMBA.play().catch(function () {}); return; }
    ambNow = name;
    if (!name) { AMBA.pause(); return; }
    AMBA.src = 'assets/sfx/amb_' + name + '.mp3';
    if (SET.sound && !paused) AMBA.play().catch(function () {});
  }
  function sfx(name, vol) {
    var cue = { knock: '[A knock at the door]', truck: '[A truck pulls up]', ring: '[The phone rings]' }[name];
    if (cue) {
      logNote(cue);
      $('srLog').appendChild(h('li', { text: cue }));
      flashCue(cue);
    }
    if (!SET.sound || FAST || paused) return;
    var a = new Audio('assets/sfx/' + name + '.mp3');
    function remove() { sounds = sounds.filter(function (item) { return item !== a; }); }
    sounds.push(a);
    a.onended = remove;
    a.volume = vol || 0.55;
    a.play().catch(function () { if (!paused) remove(); });
  }
  /* A sound that matters to the story is also shown, for anyone watching without sound. */
  var cueTimer = 0;
  function flashCue(text) {
    if (!SET.cc || FAST) return;
    var cap = $('cap');
    $('capWho').textContent = ''; $('capTxt').textContent = text;
    capSeq++;
    cap.className = 'cap cue show';
    clearTimeout(cueTimer);
    cueTimer = setTimeout(function () { if (cap.classList.contains('cue')) cap.classList.remove('show'); }, 1500);
  }

  /* Two video layers: a new clip fades in over the old one only when its first frame is ready. */
  function hideVid() {
    vids.forEach(function (v) {
      var g = v._g;
      v.classList.remove('show'); v.onended = null;
      setTimeout(function () { if (v._g === g && !v.classList.contains('show')) { try { v.pause(); } catch (e) { } } }, 650);
    });
    vidMode = null;
  }
  function useVid(src, mode) {
    var old = vid;
    vid = vids[old === vids[0] ? 1 : 0];
    var v = vid, shown = false;
    vidMode = mode;
    v._g = (v._g || 0) + 1; v._synced = 0;
    v.onended = null; v.loop = false; v.muted = true; v.playbackRate = 1;
    v.classList.remove('cut');
    v.style.transform = ''; v.style.transformOrigin = '';
    v.src = src;
    function show() {
      if (shown || vid !== v || vidMode !== mode) return;
      shown = true;
      if (mode === 'lip') {
        if (VOA.currentTime > 0.15 && VOA.currentTime < (v.duration || 99)) { try { v.currentTime = VOA.currentTime; } catch (e) { } }
        /* The talking clip was made from the scene's still. Hold the still where the camera has it and put the clip
           in exactly the same framing, so the two line up while one dissolves into the other. */
        var st = visibleStill();
        v.style.transformOrigin = st.style.transformOrigin;
        v.style.transform = camFreeze(st);
      }
      v.classList.add('show');
      old.classList.remove('show'); old.onended = null;
      var g = old._g;
      setTimeout(function () { if (old._g === g && vid !== old) { try { old.pause(); } catch (e) { } } }, 700);
    }
    v.addEventListener('loadeddata', show, { once: true });
    if (!paused) v.play().catch(function () {});
    return v;
  }
  function startLip(id, cut) { var v = useVid('assets/lip/' + id + '.mp4', 'lip'); if (cut) v.classList.add('cut'); }
  /* When the talking part of a line ends: a quick cut to the next shot, or a dissolve back to the still so nobody is left frozen mid-word. */
  function endLip(cut) {
    if (vidMode !== 'lip') return;
    var v = vid;
    vidMode = null;
    v.classList.toggle('cut', !!cut);
    v.classList.remove('show');
    if (!cut) { var st = visibleStill(); setTimeout(function () { if (vidMode !== 'lip' && visibleStill() === st) camDrift(st); }, 600); }
    setTimeout(function () { if (!v.classList.contains('show')) { try { v.pause(); } catch (e) { } } }, 650);
  }
  /* Keep the mouth with the voice. The clips now have a keyframe every second, so a correction is a clean jump,
     and it only happens when the two are clearly apart. No speed nudging: that is what made the faces stutter. */
  VOA.addEventListener('timeupdate', function () {
    if (vidMode !== 'lip' || !vid || vid.paused || !vid.duration || vid._synced > 1) return;
    var d = vid.currentTime - VOA.currentTime;
    if (Math.abs(d) > 0.3 && VOA.currentTime < vid.duration - 0.4) { vid._synced++; try { vid.currentTime = VOA.currentTime; } catch (e) { } }
  });
  /* A film shot never freezes: it dissolves onto its own last frame, and the slow drift carries on. */
  function settleFilm(v, endScene) {
    if (vid !== v || (vidMode !== 'film' && vidMode !== 'broll' && vidMode !== 'tail')) return;
    vidMode = null;
    if (endScene) showScene(endScene);
    setTimeout(function () { if (vid === v && !vidMode) v.classList.remove('show'); }, endScene ? 650 : 0);
  }
  function playFilm(n, token) {
    var start = FILM_STILL[n.video] || n.still, end = FILM_END[n.video] || start;
    if (!SET.video || FAST) { showScene(end); return sleep(FAST ? 100 : 1500, token, true); }
    return new Promise(function (res, rej) {
      showScene(start);
      var v = useVid('assets/video/' + n.video + '.mp4', 'film');
      v.onended = function () { settleFilm(v, end); };
      var elapsed = 0, last = performance.now();
      var iv = setInterval(function () {
        if (token !== run) { clearInterval(iv); rej(ABORT); return; }
        var now = performance.now();
        if (!paused) elapsed += now - last;
        last = now;
        if (paused) return;
        if (skipReq || vid !== v || vidMode !== 'film' || v.ended || elapsed > 16000 || v.error) {
          settleFilm(v, end);
          clearInterval(iv); res();
        }
      }, 100);
    });
  }
  function playAudio(src, token, durS) {
    return new Promise(function (res, rej) {
      var finished = false;
      function fin() { if (finished || token !== run) return; finished = true; clearInterval(iv); VOA.onended = VOA.onerror = null; res(); }
      VOA.onended = fin;
      VOA.onerror = function () { sleep(durS * 1000 || 2500, token, true).then(fin, function () {}); };
      // The current w04 take has stray speech after the pause at 9.34 s.
      var cut = src === 'assets/vo/w04.mp3' && durS === 11.47;
      VOA.src = src + (cut ? '#t=0,9.65' : ''); VOA.currentTime = 0;
      if (!paused) VOA.play().catch(function () { sleep(durS * 1000 || 2500, token, true).then(fin, function () {}); });
      var iv = setInterval(function () {
        if (token !== run) { clearInterval(iv); finished = true; rej(ABORT); return; }
        if (paused) return;
        if (skipReq || (cut && VOA.currentTime >= 9.55)) { VOA.pause(); fin(); return; }
        if (restartReq) { restartReq = false; VOA.currentTime = 0; if (vidMode === 'lip') { vid._synced = 0; vid.currentTime = 0; } }
      }, 80);
    });
  }

  function whoName(line) { var c = C.CAST[line.who]; return c ? c.name : line.who; }
  function showCap(line) {
    clearTimeout(cueTimer); capSeq++;
    $('capWho').textContent = line.who === 'narr' ? '' : whoName(line);
    $('capTxt').textContent = line.text;
    $('cap').className = 'cap' + (line.who === 'you' ? ' you' : line.who === 'narr' ? ' narr' : '') + (SET.cc ? ' show' : '');
  }
  var capSeq = 0;
  function hideCap() {
    var c = $('cap');
    capSeq++;
    if (!c.classList.contains('show')) return;
    if (SET.rm || FAST) { c.classList.remove('show'); return; }
    var id = capSeq;
    c.classList.add('cap-out');
    setTimeout(function () { if (id === capSeq) c.classList.remove('show', 'cap-out'); }, 190);
  }

  /* Play one line: scene, talking clip or still, caption, voice. */
  /* ---------- Coverage: a spoken line opens on its talking clip for a sentence or two, then cuts between
     stills of the same moment from other angles, each with its own slow camera move. ---------- */
  var lipMem = { node: '', who: {}, at: -1e9 }, recentShots = [];
  function poolFor(line, node, sc) {
    var name = SH.line[line.id];
    if (!name) {
      var here = SH.pools[sc] || [sc];
      var faceHere = here.some(function (f) { return shotOf(f).faces.indexOf(line.who) >= 0; });
      if (line.who === 'you' && node && node.phone && SH.phoneYou[sc]) name = SH.phoneYou[sc];
      else if (SH.home[line.who] && !faceHere) name = SH.home[line.who];
      else name = sc;
    }
    return { name: name, list: SH.pools[name] || [name] };
  }
  /* When to leave the talking clip: at the end of the first sentence that is at least 2.3 seconds in.
     If what would be left is short, the clip plays the whole line. */
  function openMs(text, span) {
    var re = /[.!?…]["”']?\s+/g, m, len = text.length || 1;
    while ((m = re.exec(text))) {
      var t = span * (m.index + 1) / len;
      if (t >= 2300) return span - t < 2400 ? span : Math.min(t + 180, 6200);
    }
    return span < 7000 ? span : 5200;
  }
  /* Pick shots for a line. The speaker's face first, then cutaways: the listener, hands, the room. Never the same
     framing twice in a row, and not one of the last few shots if there is a choice. */
  function pickShots(line, pool, n, r, avoid) {
    var who = line.who, out = [], recent = avoid.slice(-Math.min(3, pool.list.length - 1));
    var speaks = pool.list.some(function (f) { return shotOf(f).faces.indexOf(who) >= 0; });
    function weight(f, first) {
      var s = shotOf(f), face = s.faces.indexOf(who) >= 0;
      var other = s.faces.some(function (x) { return x !== who && x !== 'you'; });
      if (who === 'narr') return s.k === 'wide' || s.k === 'ins' ? 3 : 1.2;
      if (who === 'you') return s.k === 'ots' || s.faces.indexOf('you') >= 0 ? 3 : other ? 2 : s.k === 'ins' ? 1.6 : 1;
      if (!speaks) return other ? 3 : s.k === 'ins' ? 2 : 1;        /* a voice on the phone: watch the one listening */
      if (face) return s.k === 'base' ? 1.2 : 3;
      if (first) return 0.15;                                        /* open on the speaker */
      return s.k === 'ins' ? 1.6 : s.k === 'wide' ? 1.3 : other ? 1.2 : 1;
    }
    for (var i = 0; i < n; i++) {
      var prev = out.length ? out[out.length - 1] : avoid[avoid.length - 1];
      var prevK = prev ? shotOf(prev).k : '';
      var c = pool.list.filter(function (f) { return f !== prev && recent.indexOf(f) < 0 && shotOf(f).k !== prevK; });
      if (!c.length) c = pool.list.filter(function (f) { return f !== prev; });
      if (!c.length) c = pool.list.slice();
      var tot = 0, ws = c.map(function (f) { var x = weight(f, i === 0); tot += x; return x; });
      var t = r() * tot, k = 0;
      while (k < c.length - 1 && t > ws[k]) { t -= ws[k]; k++; }
      out.push(c[k]); recent.push(c[k]);
      if (recent.length > Math.min(3, pool.list.length - 1)) recent.shift();
    }
    return out;
  }
  function planLine(line, node, sc, span) {
    var pool = poolFor(line, node, sc), nid = node ? node.id : '';
    var r = rng(hashOf(line.id + ':' + nid));
    if (lipMem.node !== nid) lipMem = { node: nid, who: {}, at: -1e9 };
    var base = SH.lipBase[line.id] || pool.list[0];
    var hold = SH.hold[line.id];
    var hasLip = SET.video && !FAST && LIPS[line.id] && !SH.noLip[line.id];
    var now = performance.now();
    var useLip = !!hasLip && (!!hold || !lipMem.who[line.who] || now - lipMem.at > 14000 || span < 4200);
    var open = useLip ? (hold ? span : openMs(line.text, span)) : 0;
    if (open && SH.lipMax && SH.lipMax[line.id]) open = Math.min(open, SH.lipMax[line.id]);
    if (useLip) { lipMem.who[line.who] = 1; lipMem.at = now + open; }
    var shots = [], rest = span - open;
    if (rest > 300) {
      if (hold) shots.push({ name: hold, at: open, ms: rest, kind: 'hold' });
      else {
        var cur = shotOf(shotNow), here = pool.list.indexOf(shotNow) >= 0;
        var n = Math.max(1, Math.round(rest / 3400));
        /* A short line from someone already on screen: stay on the shot. */
        if (!useLip && span < 2800 && here && (cur.faces.indexOf(line.who) >= 0 || ((line.who === 'you' || line.who === 'narr') && cur.k !== 'base'))) n = 0;
        var avoid = recentShots.slice(); if (useLip) avoid.push(base);
        var names = pickShots(line, pool, n, r, avoid), each = rest / Math.max(1, n);
        names.forEach(function (nm, i) {
          var k = shotOf(nm).k;
          shots.push({ name: nm, at: open + i * each, ms: each, kind: k === 'base' ? 'cu' : k === 'react' ? 'react' : k });
        });
      }
    }
    return { lip: useLip, base: base, shots: shots, pool: pool, seed: hashOf(line.id) };
  }
  /* Run a line's shots against the voice's clock (or the reading clock if there is no sound). */
  function runShots(plan, line, voiced, totalMs, token) {
    var i = 0, t0 = performance.now(), pausedFor = 0, pStart = 0, lastT = 0;
    function clock() {
      if (voiced && VOA.src && !isNaN(VOA.duration)) return VOA.currentTime * 1000;
      var now = performance.now();
      if (paused) { if (!pStart) pStart = now; return -1; }
      if (pStart) { pausedFor += now - pStart; pStart = 0; }
      return now - t0 - pausedFor;
    }
    function fire(s, k) {
      var cutting = plan.pool.list.indexOf(shotShown) >= 0 || vidMode === 'lip' || k > 0;
      if (vidMode === 'lip') endLip(true);
      showScene(s.name, { cut: cutting, kind: s.kind, ms: s.ms + 2200, seed: plan.seed + k });
      recentShots.push(s.name); if (recentShots.length > 4) recentShots.shift();
    }
    var iv = setInterval(function () {
      if (token !== run) { clearInterval(iv); return; }
      var t = clock(); if (t < 0) return;
      if (t + 600 < lastT && plan.lip) {   /* the line was replayed from the start */
        i = 0; showScene(plan.base, { cut: true }); startLip(line.id, true);
      }
      lastT = t;
      while (i < plan.shots.length && t >= plan.shots[i].at - 40) { fire(plan.shots[i], i); i++; }
    }, 40);
    return function () { clearInterval(iv); };
  }

  /* Play one line: the picture (talking clip, then shots), the caption and the voice. */
  function playLine(line, node, token, opts) {
    opts = opts || {};
    skipReq = false; restartReq = false; inLine = true; lastLine = { line: line, node: node };
    var sc = line.scene || (node && node.scene);
    var filmOn = vidMode === 'film' && !line.scene;
    var dur = VO[line.id] || 0;
    var p, voiced = SET.sound && !FAST && VO[line.id] != null;
    var totalMs = FAST ? 200 : Math.max(dur * 1000, readMs(line.text));
    if (!FAST && line.id === 'w04' && dur === 11.47) totalMs = 9650;
    var span = voiced ? (line.id === 'w04' && dur === 11.47 ? 9650 : dur * 1000) : totalMs;
    var plan = sc && !filmOn && !line.broll && !FAST ? planLine(line, node, sc, span) : null;
    var lip = false;
    if (plan) {
      if (plan.lip) {
        var cutIn = plan.pool.list.indexOf(shotShown) >= 0 && shotShown !== plan.base;
        showScene(plan.base, { cut: cutIn });
        startLip(line.id, cutIn);
        lip = true;
      } else if (vidMode === 'lip') endLip(true);
      if (!plan.lip && !plan.shots.length && plan.pool.list.indexOf(shotNow) < 0) showScene(plan.pool.list[0]);
    } else {
      if (sc && !filmOn) showScene(sc);
      lip = SET.video && !FAST && LIPS[line.id];
      if (lip) startLip(line.id);
      else if (vidMode === 'lip') endLip();
    }
    if (node && node.phone && line.who === 'marisol') callBadge('On the line: Marisol');
    showCap(line);
    if (!opts.noLog) logLine(line);
    if (voiced) p = playAudio('assets/vo/' + line.id + '.mp3', token, dur);
    else p = sleep(totalMs, token, true);
    var stopB = line.broll ? runBroll(line.broll, voiced, totalMs, token) : null;
    var stopS = plan && plan.shots.length ? runShots(plan, line, voiced, totalMs, token) : null;
    function halt() { if (stopB) stopB(); if (stopS) stopS(); }
    return p.then(function () {
      halt();
      if (lip) endLip();
      camSettle(visibleStill());
      inLine = false; hideCap(); return sleep(FAST ? 30 : 320, token);
    },
      function (e) { if (token === run) { halt(); inLine = false; } throw e; });
  }
  /* B-roll: while a presenter line plays, cut away to scenes or film at set points (fraction of the line). */
  function runBroll(list, voiced, totalMs, token) {
    var done = {}, t0 = performance.now(), pausedFor = 0, pStart = 0;
    function frac() {
      if (voiced && VOA.duration) return VOA.currentTime / VOA.duration;
      var now = performance.now();
      if (paused) { if (!pStart) pStart = now; return -1; }
      if (pStart) { pausedFor += now - pStart; pStart = 0; }
      return (now - t0 - pausedFor) / totalMs;
    }
    function fire(b) {
      if (b.film && SET.video && !FAST && !SET.rm) {
        showScene(FILM_STILL[b.film] || b.scene);
        var v = useVid('assets/video/' + b.film + '.mp4', 'broll');
        v.onended = function () { settleFilm(v, FILM_END[b.film]); };
      } else {
        dropFilm();
        if (vidMode === 'lip') endLip(true);
        var k = shotOf(b.scene).k;
        showScene(b.scene, { cut: true, kind: k === 'base' ? 'cu' : k, ms: 7000 });
      }
      setAmb('');
    }
    var iv = setInterval(function () {
      if (token !== run) { clearInterval(iv); return; }
      var f = frac(); if (f < 0) return;
      list.forEach(function (b, i) { if (!done[i] && f >= b.at) { done[i] = true; fire(b); } });
    }, 60);
    return function () { clearInterval(iv); dropFilm(); };
  }
  function playLines(lines, node, token) {
    var p = Promise.resolve();
    (lines || []).forEach(function (l, i) {
      p = p.then(function () { preloadLine(lines[i + 1]); return playLine(l, node, token); });
    });
    return p;
  }

  /* ---------- What is said: kept for the transcript, and read out politely for screen readers ---------- */
  function logLine(line) {
    S.log.push({ w: whoName(line), t: line.text, k: line.who === 'you' ? 'you' : line.who === 'narr' ? 'narr' : 'line' });
    $('srLog').appendChild(h('li', {}, [line.who === 'narr' ? '' : whoName(line) + ': ', line.text]));
  }
  function logNote(t, k) { S.log.push({ w: '', t: t, k: k || 'note' }); }

  /* ---------- Header ---------- */
  function buildRail() {
    var r = clear($('rail'));
    C.STEPS.forEach(function (s) {
      r.appendChild(h('span', { class: 'step' + (s.id === 'esc' ? ' esc' : ''), 'data-step': s.id },
        [h('b', { text: s.id === 'esc' ? '!' : s.id }), h('span', { class: 'nm', text: s.name })]));
    });
  }
  function setStep(step) {
    S.step = step;
    Array.prototype.forEach.call(document.querySelectorAll('.step'), function (el) {
      var on = el.getAttribute('data-step') === step;
      el.classList.toggle('now', on);
      if (on) el.setAttribute('aria-current', 'step'); else el.removeAttribute('aria-current');
    });
    var name = '';
    C.STEPS.forEach(function (s) { if (s.id === step) name = s.name; });
    $('rail').setAttribute('aria-label', 'The six steps and escalation' + (name ? '. Now: ' + name : ''));
  }
  function setClock(day, time) {
    $('clockDay').textContent = day || '';
    if (time && time !== S.lastTime) { S.lastTime = time; var c = $('clock'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    $('clockTime').textContent = time || S.lastTime || '';
  }
  function renderMeters(bumpWhich, values) {
    var mr = $('mRisk'), mt = $('mTrust'), meters = values || S;
    mr.hidden = meters.risk == null;
    if (meters.risk != null) {
      $('mRiskVal').textContent = money(meters.risk);
      mr.classList.toggle('hot', meters.risk > 0); mr.classList.toggle('zero', meters.risk === 0);
      mr.setAttribute('aria-label', 'Money at risk right now: ' + money(meters.risk));
    }
    mt.hidden = meters.trust == null;
    if (meters.trust != null) {
      var d = clear($('mTrustDots'));
      for (var i = 0; i < 5; i++) d.appendChild(h('i', { class: i < meters.trust ? 'on' : '' }));
      d.setAttribute('aria-label', 'Trust: ' + meters.trust + ' out of 5');
    }
    if (bumpWhich) { var el = bumpWhich === 'risk' ? mr : mt; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  }
  function applyMeters(m, relativeTrust) {
    if (!m) return;
    if ('risk' in m) { S.risk = m.risk; renderMeters('risk'); if (m.risk != null) announce('Money at risk: ' + money(m.risk)); }
    if ('trust' in m) {
      if (m.trust === null) S.trust = null;
      else if (relativeTrust) { if (m.trust !== 0 && S.trust != null) { S.trust = Math.max(0, Math.min(5, S.trust + m.trust)); announce(m.trust > 0 ? 'Trust went up.' : 'Trust went down.'); } }
      else S.trust = m.trust;
      renderMeters('trust');
    }
  }
  function callBadge(text) { var b = $('callBadge'); if (text) { $('callText').textContent = text; b.hidden = false; } else b.hidden = true; }

  /* ---------- Navigation ---------- */
  function stopAll() {
    closeSort();
    replayingLine = false;
    inLine = skipReq = restartReq = false;
    VOA.onended = VOA.onerror = null;
    try { VOA.pause(); } catch (e) { }
    if (vidMode === 'film' || vidMode === 'broll') dropFilm(); else if (vidMode !== 'tail') hideVid();
    hideCap();
    hideOut($('conseq'), 320); hideOut($('chapCard'), 520);
    closeSheet();
    callBadge(null);
    $('tagAI').hidden = true;
  }
  function goTo(i) {
    if (!FLOW[i]) return;
    if (reviewReturn && (i >= reviewReturn.idx || FLOW[i].t === 'debrief')) { leaveReview(); return; }
    run++;
    stopAll();
    if (i !== S.idx) { S.feedback = null; S.pending = null; S.work = null; }
    S.idx = i;
    enter(run);
  }
  function next() { goTo(S.idx + 1); }
  function setProgress() {
    var cx = CTX[S.idx], ep = cx.ep ? epInfo(cx.ep) : null, pct;
    if (ep) {
      var r = epRange(ep.n);
      pct = Math.max(0, Math.min(100, Math.round((S.idx - r.a) / Math.max(1, r.b - r.a) * 100)));
      $('chapName').textContent = 'Episode ' + ep.n + ' of ' + EPS.length + ' · ' + ep.title;
      $('progTxt').textContent = 'Episode ' + ep.n + ' · ' + pct + '%';
    } else {
      pct = FLOW[S.idx].t === 'debrief' || cx.ch && cx.ch.n === 10 ? 100 : 0;
      $('chapName').textContent = cx.ch ? cx.ch.title : '';
      $('progTxt').textContent = '';
    }
    $('progBar').style.width = pct + '%';
  }
  function enter(token) {
    var n = FLOW[S.idx];
    while (n && n.when && !test(n.when)) { S.idx++; n = FLOW[S.idx]; }
    if (!n) return;
    if (reviewReturn && S.idx >= reviewReturn.idx) { leaveReview(); return; }
    if (n.t === 'chapter') {
      lastLine = null;
      if (!S.snaps[n.id]) S.snaps[n.id] = snap();
      S.lastTime = n.time || (n.sub.match(/\d+:\d+ [AP]M/) || [''])[0];
      clear($('srLog'));
    }
    if (n.t === 'talk' || n.t === 'film') S.logStart = S.log.length;
    document.body.setAttribute('data-node', n.t);
    if (stacked()) window.scrollTo(0, 0);
    S.visited[n.id] = 1;
    var cx = CTX[S.idx];
    document.body.classList.toggle('help-coached', cx.help === 'coached');
    setProgress();
    setClock(cx.act, n.time);
    if (n.step) setStep(n.step);
    else if (n.t === 'chapter') setStep(null);
    if (n.meters) applyMeters(n.meters, false);
    if (n.t === 'choice' || n.t === 'work') {
      if (!S.snaps[n.id]) S.snaps[n.id] = snap();
      if (n.t === 'choice' && !S.snaps[n.id].prompt) S.snaps[n.id].prompt = choicePrompt();
    }
    /* The content note stays up, quietly, for the whole conversation about suicide. */
    var sens = n.id === 'low' || !!n.sensitive, nb = $('notice');
    if (sens && nb.hidden) { clear(nb).appendChild(contentNote()); nb.hidden = false; announce(nb.textContent); }
    else if (!sens) nb.hidden = true;
    if (QA) qaPanel();
    if (n.t === 'debrief') { doDebrief(n, token); return; }
    save();
    for (var j = S.idx + 1; j < FLOW.length && j < S.idx + 3; j++) preloadNode(FLOW[j]);
    var f = { chapter: doChapter, talk: doTalk, film: doFilm, choice: doChoice, work: doWork, warmup: doWarmup, recap: doRecap }[n.t];
    f(n, token);
  }

  /* ---------- The tray: everything the learner does sits here, over the picture ---------- */
  function panel(kind) {
    var p = clear($('panel'));
    p.className = 'panel' + (kind ? ' ' + kind : '');
    p.scrollTop = 0;
    return p;
  }
  function stepNote(n) {
    var s = null; C.STEPS.forEach(function (x) { if (x.id === n.step) s = x; });
    if (!s) return null;
    return h('span', { class: 'stepnote' + (n.step === 'esc' ? ' esc' : '') }, [n.step === 'esc' ? 'Escalation' : 'Step ' + s.id + ' · ' + s.name]);
  }
  function stacked() { return window.matchMedia('(max-width: 900px), (max-height: 559px)').matches; }
  function focusEl(el) { if (!el) return; if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: false }); }

  /* ---------- Node: chapter (an episode card or a short scene card; both move on by themselves) ---------- */
  function lookAheadScene(i) {
    for (var j = i + 1; j < FLOW.length && j < i + 4; j++) {
      var m = FLOW[j];
      if (m.scene) return m.scene;
      if (m.video) return FILM_STILL[m.video] || m.still;
      if (m.still) return m.still;
    }
    return null;
  }
  function doChapter(n, token) {
    showScene(lookAheadScene(S.idx) || 'host');
    callBadge(null); setStep(null);
    panel();
    var ep = n.epStart ? epInfo(n.ep) : null;
    var helpText = { coached: 'Hints are on, if you want them.', less: 'Fewer hints from here.', own: 'No hints in this episode. Your cards are still in the toolkit.' }[n.help];
    var eyebrow = ep ? 'Episode ' + ep.n + ' of ' + EPS.length : n.n === 0 ? 'Before you start' : n.n === 10 ? 'Debrief' : (n.act || '');
    var cc = clear($('chapCard'));
    cc.className = 'chapcard' + (ep ? ' ep' : '');
    cc.appendChild(h('div', {}, [
      h('div', { class: 'n', text: eyebrow }),
      h('h2', { text: n.title }), h('p', { class: 'when', text: n.sub }),
      ep ? h('p', { class: 'blurb', text: ep.blurb }) : null,
      ep ? h('p', { class: 'meta', text: 'About ' + ep.mins + ' minutes. ' + helpText }) : null]));
    showIn(cc);
    logNote((ep ? 'Episode ' + ep.n + ': ' : '') + n.title + ' · ' + n.sub, 'ch');
    var said = eyebrow + '. ' + n.title + '. ' + n.sub + (ep ? ' ' + ep.blurb : '');
    announce(said);
    skipReq = false;
    sleep(FAST ? 40 : ep ? Math.min(9000, readMs(said)) : 2600, token, true).then(function () { next(); }, swallow);
  }

  /* ---------- Node: talk / film. What is said shows as captions on the picture, nowhere else. ---------- */
  function talkTray(n) {
    var p = panel('quiet');
    if (n.id === 'intro') p.appendChild(h('button', { class: 'btn ghostly', type: 'button', text: 'Skip the introduction', on: { click: next } }));
    if (n.id === 'outro') p.appendChild(h('button', { class: 'btn ghostly', type: 'button', text: 'Skip to your results', on: { click: function () { goTo(idxOf('debrief')); } } }));
  }
  function doTalk(n, token) {
    talkTray(n);
    if (n.scene) showScene(n.scene);
    if (n.phone) callBadge('On the line: Marisol'); else callBadge(null);
    $('tagAI').hidden = n.scene !== 'host';
    if (n.sfx) sfx(n.sfx, 0.6);
    var wait = n.sfx ? sleep(FAST ? 50 : 1400, token) : Promise.resolve();
    wait.then(function () { return playLines(n.lines, n, token); })
      .then(function () { return sleep(FAST ? 30 : 400, token); })
      .then(function () { next(); }, swallow);
  }
  function doFilm(n, token) {
    talkTray(n);
    callBadge(null);
    if (n.sfx) sfx(n.sfx, 0.5);
    var fp = playFilm(n, token);
    if (!n.filmFirst) fp.catch(swallow);
    var after = SH.filmAfter[n.video];
    if (after && !n.filmFirst && SET.video && !FAST) fp.then(function () { afterFilm(after, n, token); }, function () { });
    var p = n.filmFirst ? fp : Promise.resolve();
    p.then(function () { return playLines(n.lines, n, token); })
      .then(function () { return sleep(FAST ? 30 : 600, token); })
      .then(function () { next(); }, swallow);
  }

  /* When the narration runs on past the end of a film shot, cut to stills of the same place. */
  function afterFilm(list, n, token) {
    var i = 0;
    function step() {
      if (token !== run || FLOW[S.idx] !== n || i >= list.length) return;
      var k = shotOf(list[i]).k;
      showScene(list[i], { kind: k === 'base' ? 'idle' : k, ms: 7000 });
      i++;
      sleep(5200, token).then(step, function () { });
    }
    sleep(1500, token).then(step, function () { });
  }

  /* ---------- Node: recap. The breather at the end of an episode. ---------- */
  function goHome() {
    run++;
    stopAll();
    setAmb('');
    closeDrawer();
    userPaused = false; syncPlayback();
    save();
    buildStart();
    showIn($('startScreen'));
    document.body.classList.remove('playing');
    $('startScreen').scrollTop = 0;
    focusEl($('startH'));
  }
  function doRecap(n, token) {
    callBadge(null); setStep(null);
    var ep = epInfo(n.ep), nx = epInfo(n.ep + 1);
    dropFilm(); showScene(ep.img);
    var res = epResults(S, n.ep);
    var p = panel('recap');
    var hd = h('h2', { id: 'recapH', text: n.title });
    p.appendChild(h('p', { class: 'eyebrow', text: 'End of episode ' + ep.n + ' of ' + EPS.length + ' · ' + ep.title }));
    p.appendChild(hd);
    p.appendChild(h('ul', { class: 'recap-points' }, n.points.filter(function (x) { return !x.when || test(x.when); }).map(function (x) { return h('li', { text: x.text }); })));
    if (res.length) p.appendChild(h('p', { class: 'recap-score' }, [h('b', { text: 'Your first choices: ' }), resultDots(res), h('span', { text: ' ' + resultWords(res) })]));
    p.appendChild(h('p', { class: 'keep' }, [h('b', { text: 'Keep this: ' }), n.keep]));
    if (n.nextNote) p.appendChild(h('p', { class: 'ctx', text: n.nextNote }));
    var go = h('button', { class: 'btn', type: 'button', text: nx ? 'Next: Episode ' + nx.n + ', ' + nx.title : 'Continue', on: { click: function () {
      go.disabled = true; var t = run;
      trayAway($('panel'), function () { if (t === run) next(); });
    } } });
    var row = h('div', { class: 'row' }, [go]);
    if (!S.replay && !reviewReturn) {
      row.appendChild(h('button', { class: 'btn quiet', type: 'button', text: 'Take a break', on: { click: function () {
        S.feedback = S.pending = S.work = null;
        S.idx = S.idx + 1;
        goHome();
      } } }));
      p.appendChild(row);
      p.appendChild(h('p', { class: 'note', text: 'Your place is saved on this device. You can stop here and come back.' }));
    } else p.appendChild(row);
    logNote('End of episode ' + ep.n + '. ' + n.keep, 'note');
    if (!FAST) sfx('good', 0.3);
    focusEl(hd);
  }

  /* ---------- Node: choice ---------- */
  function contentNote() {
    return h('p', { class: 'warn', id: 'sensitiveNote' }, ["This part is about suicide. If it's hard for you right now, you can pause. If you need support yourself, ",
      h('span', { class: 'number', text: '9-8-8' }), ': call or text, any time.']);
  }
  function cardButton(n) {
    var links = {
      d04: 'cards:1', d06: 'cards:4', d07: 'cards:4', d08: 'home:0', d09: 'home:1',
      d10: 'esc:1', d11: 'esc:1', d12: 'esc:0', d13: 'esc:5', d14: 'esc:0', d15: 'esc:4',
      d20: 'cards:3', d21: 'partner:2', d22: 'cards:3', d23: 'cards:3',
      d25: 'cards:2', d26: 'cards:4', d27: 'partner:4', w_red: 'red:0', w_table: 'cards:0',
      w_notes: 'partner:3', w_refer2: 'cards:3'
    };
    var key = (links[n.id] || 'protocol:' + n.step).split(':');
    var card = C.TOOLKIT.filter(function (t) { return t.id === key[0]; })[0];
    var label = card.id === 'red' ? card.title : card.body[key[1]][0];
    return h('button', { class: 'linkbtn cardlink', type: 'button', 'aria-haspopup': 'dialog',
      text: 'See this card', 'aria-label': 'See this card, ' + label, on: { click: function () {
        tkTab = card.id;
        openDrawer('drawerToolkit');
        var entry = $('tkPanel').querySelectorAll('dt')[key[1]];
        entry.classList.add('target');
        focusEl(entry);
        entry.scrollIntoView({ block: 'start' });
      } } });
  }
  function meterNote(n, o, before) {
    var why = {
      d03: 'Walter plans to withdraw another $6,000 for the courier today.',
      w_red: 'You asked Walter to stop the $6,000 payment.',
      d06: 'Walter gave Bennett his card number for a $1,140 fee.',
      d07: 'Walter agreed to call the card company now.',
      d18: 'Victor wants another $1,500 by 5 PM today.'
    };
    var text = '';
    if (o && o.meter && o.meter.trust && before != null && S.trust !== before) {
      text = 'Trust ' + (S.trust > before ? 'rose' : 'fell') + ' from ' + before + ' to ' + S.trust + ' out of 5.';
    } else if (why[n.id] && S.risk != null && (!o || (o.meter && 'risk' in o.meter))) {
      text = 'Money at risk: ' + money(S.risk) + '. ' + why[n.id];
    }
    return text ? h('p', { class: 'change', text: text }) : null;
  }
  function choicePrompt() {
    if (lastLine) return lastLine.line;
    // A direct jump can start without a transcript. Use the preceding scripted line.
    for (var i = S.idx - 1; i >= 0; i--) {
      var prev = FLOW[i];
      if (prev.t === 'chapter' || prev.t === 'recap') break;
      if (prev.when && !test(prev.when)) continue;
      var lines = prev.after || (prev.t === 'talk' || prev.t === 'film' ? prev.lines : null);
      if (lines && lines.length) return lines[lines.length - 1];
      if (prev.t === 'choice') {
        var choices = prev.opts.filter(function (o) { return o.then === 'go' && (!o.set || Object.keys(o.set).every(function (k) { return S.flags[k] === o.set[k]; })); });
        if (choices.length === 1) return choices[0].line || youLine(prev, choices[0]);
      }
    }
    return null;
  }
  function doChoice(n, token) {
    dropFilm();
    showScene(n.scene);
    callBadge(n.phone ? 'On the line: Marisol' : n.scene === 'joanne' ? 'On the phone with Joanne' : null);
    n.opts.forEach(function (o) { preloadLine(youLine(n, o)); preloadLine(o.line); });
    var o = null;
    if (S.pending) {
      o = n.opts.filter(function (x) { return x.k === S.pending; })[0];
      if (o) { renderChoice(n, token); pick(n, o, token); return; }
    }
    if (S.feedback && S.feedback.id === n.id) {
      o = n.opts.filter(function (x) { return x.k === S.feedback.k; })[0];
      if (o) {
        if (o.line) lastLine = { line: o.line, node: n };
        if (o.then === 'rewind') showRewind(n, o, token, true);
        else afterGo(n, o, token, true);
        return;
      }
    }
    renderChoice(n, token);
  }
  /* What they just said stays on the picture as a speech line. The learner's turn is the card under it. */
  function saidLine(line) {
    if (!line) return null;
    var narr = line.who === 'narr';
    return h('p', { class: 'said' + (narr ? ' narr' : line.who === 'you' ? ' you' : ''), id: 'promptLine' },
      [narr ? null : h('b', { text: whoName(line) }), h('span', { text: line.text })]);
  }
  function renderChoice(n, token) {
    var cx = CTX[S.idx], p = panel('turn');
    var crossed = S.crossed[n.id] || [];
    var line = S.snaps[n.id].prompt;
    lastLine = line ? { line: line, node: n } : null;
    var said = saidLine(line);
    if (said) p.appendChild(said);
    var card = h('div', { class: 'turn-card' });
    p.appendChild(card);
    card.appendChild(h('p', { class: 'turn-head' }, [h('span', { class: 'yt', text: 'Your turn' }), stepNote(n)]));
    if (n.ctx) card.appendChild(h('p', { class: 'ctx', text: n.ctx }));
    var mn = n.meters ? meterNote(n) : null;
    if (mn) card.appendChild(mn);
    var ask = h('h2', { id: 'askH', text: n.ask });
    var desc = (n.sensitive ? 'sensitiveNote ' : '') + (line ? 'promptLine' : '');
    if (desc.trim()) ask.setAttribute('aria-describedby', desc.trim());
    card.appendChild(ask);
    if (cx.help === 'coached' && !S.first[n.id] && n.id === 'd01') card.appendChild(h('p', { class: 'coach' }, [h('b', { text: 'Your first choice is the one that counts.' })]));
    if (crossed.length) card.appendChild(h('p', { class: 'coach', text: 'Have another go. Your first choice has already been counted, so this one is just for practice.' }));
    var ol = h('ol', { class: 'opts', 'aria-labelledby': 'askH' });
    n.opts.forEach(function (o, i) {
      var isX = crossed.indexOf(o.k) >= 0;
      var b = h('button', { class: 'opt' + (isX ? ' crossed' : ''), type: 'button', 'data-k': o.k, disabled: isX ? true : null,
        'aria-label': (isX ? 'Already tried, crossed off. ' : '') + 'Option ' + (i + 1) + ': ' + o.text,
        on: { click: function () { pick(n, o, token); } } }, [h('span', { class: 'k', 'aria-hidden': 'true', text: String(i + 1) }), h('span', { class: 't', text: o.text })]);
      ol.appendChild(h('li', {}, [b]));
    });
    card.appendChild(ol);
    if (n.hint && cx.help !== 'own' && !S.first[n.id]) {
      var hintBox = h('div', { class: 'hint', id: 'hintBox', hidden: !S.hints[n.id] }, [h('b', { text: 'Hint: ' }), n.hint]);
      var hb = h('button', { class: 'hintbtn', type: 'button', 'aria-expanded': S.hints[n.id] ? 'true' : 'false', 'aria-controls': 'hintBox',
        text: S.hints[n.id] ? 'Hide hint' : 'Need a hint?',
        on: { click: function () {
          if (!S.first[n.id]) S.hints[n.id] = true;
          hintBox.hidden = !hintBox.hidden;
          hb.setAttribute('aria-expanded', String(!hintBox.hidden));
          hb.textContent = hintBox.hidden ? 'Show hint' : 'Hide hint';
          if (!hintBox.hidden) { hintBox.scrollIntoView({ block: 'nearest' }); announce(n.hint); }
          save();
        } } });
      card.appendChild(hb); card.appendChild(hintBox);
    }
    focusEl(ask);
    p.scrollTop = 0;
  }
  function fbBox(g, text, rewind) {
    var lab = g === 'best' ? 'Good choice' : g === 'ok' ? 'Partly right' : rewind ? 'Why it went wrong' : 'Not the best choice';
    if (g === 'best' && text.indexOf("That's right.") !== 0) text = "That's right. " + text;
    var box = h('div', { class: 'fb ' + g, role: 'status' }, [h('span', { class: 'lab', text: lab }), h('p', { text: text })]);
    return box;
  }
  /* The learner's own words (or action), voiced by the narrator. Same id rule as tools/list_lines.js. */
  function youLine(n, o) {
    var quoted = /^"/.test(o.text);
    if (!quoted && !/^You /.test(o.text)) return null;   /* judgments and to-do choices aren't spoken */
    return { id: 'you_' + n.id + o.k, who: 'you', text: quoted ? o.text.replace(/^"|"$/g, '') : o.text };
  }
  function pick(n, o, token) {
    var tray = $('panel');
    if (tray.classList.contains('answered') || tray.classList.contains('leaving')) return;
    stopReplay();
    S.pending = o.k;
    record(n.id, o.g, null, o.k, n.caps, n.ask);
    save();
    var chosen = tray.querySelector('.opt[data-k="' + o.k + '"]');
    if (chosen) chosen.classList.add('chosen');
    trayAway(tray);                      /* the tray steps aside while the moment plays out on the picture */
    S.log.push({ w: 'You chose', t: o.text, k: 'pick' });
    $('srLog').appendChild(h('li', { text: 'You chose: ' + o.text }));
    var t = run;
    var you = youLine(n, o);
    var p = you ? playLine(you, n, t, { noLog: true }) : Promise.resolve();
    p.then(function () { return o.line ? playLine(o.line, n, t) : null; })
      .then(function () {
        if (o.then === 'rewind') showRewind(n, o, t);
        else afterGo(n, o, t);
      }).catch(swallow);
  }
  function trayAway(tray, then) {
    if (SET.rm || FAST) { tray.classList.add('answered'); if (then) then(); return; }
    tray.classList.add('leaving');
    setTimeout(function () {
      if (!tray.classList.contains('leaving')) return;   /* the tray was rebuilt meanwhile */
      tray.classList.remove('leaving'); tray.classList.add('answered');
      if (then) then();
    }, 340);
  }
  function resultTray(n, o) {
    var p = panel('result');
    p.appendChild(h('p', { class: 'yousaid' }, [h('b', { text: 'You chose' }), h('span', { text: o.text })]));
    return p;
  }
  function showRewind(n, o, token, restored) {
    if (!restored) sfx('soft_no', 0.5);
    var cq = $('conseq');
    $('conseqH').textContent = o.what;
    showIn(cq);
    if (!restored) logNote('What happened next: ' + o.what, 'cons');
    S.pending = null; S.feedback = { id: n.id, k: o.k }; save();
    panel();
    if (restored) { rewindFeedback(n, o, token, cq); return; }
    announce('What happened next: ' + o.what);
    skipReq = false;
    var wid = 'what_' + n.id + o.k;
    var wait = (SET.sound && !FAST && VO[wid] != null) ? playAudio('assets/vo/' + wid + '.mp3', token, VO[wid]) : sleep(FAST ? 100 : readMs(o.what), token, true);
    wait.then(function () { rewindFeedback(n, o, token, cq); }, swallow);
  }
  function rewindFeedback(n, o, token, cq) {
    var p = resultTray(n, o);
    var box = fbBox(o.g, o.fb, true);
    var again = h('button', { class: 'btn', type: 'button', text: 'Try that moment again', on: { click: function () {
      sfx('rewind', 0.45);
      hideOut(cq, 320);
      S.feedback = null;
      stopReplay();
      (S.crossed[n.id] = S.crossed[n.id] || []).push(o.k);
      S.log.push({ w: '', t: 'You went back and tried that moment again.', k: 'note' });
      save();
      hideVid();
      showScene(n.scene);
      renderChoice(n, token);
    } } });
    p.appendChild(box);
    p.appendChild(h('div', { class: 'row' }, [again, cardButton(n)]));
    focusFeedback(box);
  }
  function focusFeedback(box) {
    focusEl(box);
    var row = box.nextElementSibling;
    if (row && row.getBoundingClientRect().bottom > window.innerHeight) row.scrollIntoView({ block: 'nearest' });
    if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: 'start' });
  }
  function afterGo(n, o, token, restored) {
    if (!restored) {
      if (o.set) { Object.keys(o.set).forEach(function (k) { S.flags[k] = o.set[k]; }); derive(); }
      if (o.meter && !S.effects[n.id]) {
        applyMeters(o.meter, true);
        S.effects[n.id] = true;
      }
      S.pending = null;
      S.feedback = { id: n.id, k: o.k };
      if (o.g === 'best') sfx('good', 0.4);
    }
    var p = resultTray(n, o);
    var box = fbBox(o.g, o.fb);
    var change = meterNote(n, o, S.snaps[n.id].trust);
    if (change) box.appendChild(change);
    var go = h('button', { class: 'btn', type: 'button', text: 'Continue', on: { click: function () {
      go.disabled = true;
      stopReplay();
      var t = run;
      trayAway($('panel'), function () { if (t === run) carryOn(); });
    } } });
    function carryOn() {
      var t = run;
      var after = Array.isArray(n.after) ? n.after.filter(function (l) { return !l.when || test(l.when); }) : [];
      if (after.length) {
        panel();
        playLines(after, n, t).then(function () { return sleep(FAST ? 30 : 400, t); }).then(function () { next(); }, swallow);
      } else next();
    }
    p.appendChild(box);
    p.appendChild(h('div', { class: 'row' }, [go, cardButton(n)]));
    save();
    focusFeedback(box);
  }

  /* ---------- Work screens: a card over the dimmed scene ---------- */
  var sheetOpen = false;
  function openSheet(n) {
    var sh = clear($('sheet'));
    var inner = h('div', { class: 'sheet-in' });
    sh.appendChild(inner);
    var sn = stepNote(n); if (sn) inner.appendChild(h('p', { class: 'turn-head' }, [h('span', { class: 'yt', text: 'Your turn' }), sn]));
    var hd = h('h2', { id: 'sheetH', text: n.title });
    inner.appendChild(hd);
    if (n.intro) inner.appendChild(h('p', { class: 'intro', text: n.intro }));
    showIn(sh); sheetOpen = true;
    $('main').inert = true;
    $('app').classList.add('has-sheet');
    document.querySelector('.skip').href = '#sheet';
    sh.scrollTop = 0;
    focusEl(hd);
    return inner;
  }
  function closeSheet() {
    hideOut($('sheet'), 240); sheetOpen = false;
    $('main').inert = false;
    $('app').classList.remove('has-sheet');
    document.querySelector('.skip').href = '#panel';
  }
  function doWork(n, token) {
    showScene(n.scene);
    callBadge(null);
    panel();
    var draft = S.work && S.work.id === n.id ? S.work : null;
    var inner = openSheet(n);
    S.work = { id: n.id, fields: {}, order: [], checked: !!(draft && draft.checked), memo: (draft && draft.memo) || '' };
    if (S.work.checked) {
      /* Coming back after the answer was checked: show the result, not the whole activity again. */
      var f = S.first[n.id];
      var box = fbBox(f ? f.g : 'ok', n.fb);
      inner.appendChild(box);
      workContinue(inner, function () { workAfter(n); });
      focusEl(box);
      return;
    }
    ({ redlines: workRedlines, table: workTable, refer: workRefer, close: workChecks, notes: workChecks })[n.kind](n, inner, token);
  }
  function checkWork(n, g, v, key, answers, notDone) {
    if (!notDone) S.work.checked = true;
    record(n.id, g, v, key, n.caps, n.title, answers);
    save();
  }
  /* What plays once a work screen closes. It only needs the saved state, so it also works after a reload. */
  function workAfter(n) {
    var t = run;
    if (n.kind === 'redlines') {
      playLines(n.say, n, t).then(function () {
        applyMeters(n.afterMeters);
        var mn = meterNote(n); if (mn) panel('quiet').appendChild(mn);
        return sleep(FAST ? 30 : 2600, t, true);
      }).then(function () { next(); }, swallow);
    } else if (n.kind === 'table') {
      if (!S.flags.card) {
        if (S.work && S.work.memo === 'card') {
          S.flags.card = 'table'; derive(); save();
          playLine(n.cardCatch, n, t).then(function () {
            return playLine({ id: 'n_table_card', who: 'narr', text: 'Walter calls the number on the back of his card and cancels it, with you sitting beside him.' }, n, t);
          }).then(function () { next(); }, swallow);
          return;
        }
        S.flags.card = 'missed'; derive();
      }
      save(); next();
    } else if (n.readback) {
      playLine(S.flags[n.flag] === 'yes' ? n.readback.warned : n.readback.not, n, t)
        .then(function () { return sleep(FAST ? 30 : 400, t); }).then(function () { next(); }, swallow);
    } else next();
  }
  function actions(inner) { var r = h('div', { class: 'row' }); inner.appendChild(r); return r; }
  function workContinue(inner, onContinue) {
    var r = actions(inner);
    var go = h('button', { class: 'btn', type: 'button', text: 'Continue', on: { click: function () { go.disabled = true; closeSheet(); panel(); onContinue(); } } });
    r.appendChild(go);
    r.appendChild(cardButton(FLOW[S.idx]));
    return r;
  }
  function workDone(inner, n, g, extra) {
    var fbx = fbBox(g, (extra ? extra + ' ' : '') + n.fb);
    fbx.querySelector('.lab').textContent = g === 'best' ? 'Good work' : g === 'ok' ? 'Nearly there' : 'Worth another look';
    inner.appendChild(fbx);
    var r = workContinue(inner, function () { workAfter(n); });
    if (g === 'best') sfx('good', 0.4);
    focusFeedback(fbx);
    return r;
  }
  function subSteps(inner, names) {
    var bar = h('ol', { class: 'substeps' }, names.map(function (t, i) { return h('li', {}, [h('b', { 'aria-hidden': 'true', text: String(i + 1) }), h('span', { text: t })]); }));
    inner.appendChild(bar);
    return function (at) {
      Array.prototype.forEach.call(bar.children, function (li, i) {
        li.className = i < at ? 'done' : i === at ? 'now' : '';
        if (i === at) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      });
    };
  }

  /* Redlines: choose and order */
  function workRedlines(n, inner, token) {
    var seq = [];
    var grid = h('div', { class: 'grid2' });
    var left = h('div', { class: 'box' }, [h('h3', { text: 'The RED lines' }), h('p', { class: 'sub', text: 'Tap the lines in the order you would say them. Tap again to take one out.' })]);
    var right = h('div', { class: 'box' }, [h('h3', { text: 'Your order' })]);
    var seqEl = h('div', { class: 'seq', 'aria-live': 'polite' });
    right.appendChild(seqEl);
    var btns = {};
    n.lines.forEach(function (l) {
      var b = h('button', { id: 'red_' + l.k, class: 'redline' + (l.done ? ' done' : ''), type: 'button', disabled: l.done ? true : null, 'aria-pressed': 'false',
        on: { click: function () { var i = seq.indexOf(l.k); if (i >= 0) seq.splice(i, 1); else seq.push(l.k); paint(); } } },
        [h('span', { class: 'num', text: String(l.k) }), h('span', {}, [l.text, l.done ? h('span', { class: 'dn', text: l.done }) : null])]);
      btns[l.k] = b; left.appendChild(b);
    });
    function paint() {
      clear(seqEl);
      if (!seq.length) seqEl.appendChild(h('span', { class: 'note', text: 'Nothing chosen yet.' }));
      seq.forEach(function (k, i) { seqEl.appendChild(h('span', { class: 'chip', text: (i + 1) + '. Line ' + k })); });
      Object.keys(btns).forEach(function (k) {
        var on = seq.indexOf(+k) >= 0; btns[k].classList.toggle('sel', on); btns[k].setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      check.disabled = !seq.length;
    }
    grid.appendChild(left); grid.appendChild(right); inner.appendChild(grid);
    var r = actions(inner);
    var check = h('button', { class: 'btn', type: 'button', text: 'Check', on: { click: doCheck } });
    var reset = h('button', { class: 'btn quiet', type: 'button', text: 'Clear', on: { click: function () { seq = []; paint(); } } });
    r.appendChild(check); r.appendChild(reset);
    paint();
    function grade(s) {
      if (s.join() === n.key.join()) return 1;
      var i2 = s.indexOf(n.key[0]), i5 = s.indexOf(n.key[1]);
      if (i2 >= 0 && i5 >= 0) return 0.5;
      return 0;
    }
    function doCheck() {
      var v = grade(seq), g = gOf(v);
      checkWork(n, g, v, seq.join('-'), seq.map(function (k) { return 'Line ' + k; }));
      n.lines.forEach(function (l) {
        if (l.done) return;
        var want = n.key.indexOf(l.k) >= 0, got = seq.indexOf(l.k) >= 0;
        var msg = want === got ? (want ? 'Yes, this one fits.' : 'Right to leave it out.') : (want ? 'This one fits Walter: say it.' : (n.why[l.k] || 'Leave this one out.'));
        btns[l.k].classList.add(want === got ? 'right' : 'wrong');
        btns[l.k].appendChild(h('span', { class: 'why' }, [h('span', { class: 'mark ' + (want === got ? 'y' : 'n'), text: want === got ? 'Right. ' : 'Not this time. ' }), msg]));
      });
      clear(r); r.remove();
      Object.keys(btns).forEach(function (k) { btns[k].disabled = true; });
      var extra = '';
      if (v < 1) {
        extra = ((seq.indexOf(5) >= 0 && seq.indexOf(2) > seq.indexOf(5)) ? n.why.order + ' ' : '') + 'The lines that fit: line 2, then line 5.';
        right.appendChild(h('h3', { text: "The card's order" }));
        right.appendChild(h('div', { class: 'seq' }, n.key.map(function (k, i) { return h('span', { class: 'chip', text: (i + 1) + '. Line ' + k }); })));
      }
      var fbx = fbBox(g, v < 1 ? extra : n.fb);
      inner.appendChild(fbx);
      var row = workContinue(inner, function () { workAfter(n); });
      row.firstChild.textContent = 'Say them to Walter';
      if (g === 'best') sfx('good', 0.4);
      focusFeedback(fbx);
    }
  }

  /* Walter's notepad, in three short steps: the pressures, the card, what was exposed */
  function workTable(n, inner, token) {
    var at = subSteps(inner, ['The pressure', 'The card', 'What was exposed']);
    var area = h('div', { class: 'subarea' });
    inner.appendChild(area);
    var res = { mOk: 0, picks: [], card: null, xOk: 0 };
    var order = ['authority', 'urgency', 'hijack', 'isolation'].map(function (k) { return n.mechs.filter(function (m) { return m.k === k; })[0]; }).filter(Boolean);
    stepPressure();

    function stepPressure() {
      at(0);
      var i = 0;
      var pad = h('div', { class: 'pad', role: 'group', 'aria-label': "Walter's notepad" });
      var lines = {};
      n.pad.forEach(function (p) {
        var b = h('button', { class: 'padline', type: 'button', id: 'pl_' + p.k, on: { click: function () { tap(p); } } }, [h('span', { class: 'hw', text: p.text })]);
        lines[p.k] = b; pad.appendChild(b);
      });
      var top = h('div', { class: 'tabletop', style: "background-image:url('assets/img/table.jpg')" }, [pad]);
      var ask = h('h3', { id: 'mechAsk', tabindex: '-1' });
      var last = h('p', { class: 'lastfb', role: 'status' });
      var side = h('div', { class: 'box ask-box' }, [h('p', { class: 'count', id: 'mechCount' }), ask,
        h('p', { class: 'sub', text: "Bennett leaned on Walter in four ways. Tap the line on the pad where you can see each one. Three of the lines only record what happened." }), last]);
      area.appendChild(h('div', { class: 'grid2 padgrid' }, [top, side]));
      function show() {
        var m = order[i];
        $('mechCount').textContent = (i + 1) + ' of ' + order.length;
        clear(ask); ask.appendChild(document.createTextNode('Where is the ')); ask.appendChild(h('em', { text: m.name.toLowerCase() })); ask.appendChild(document.createTextNode('?'));
        if (QA) ask.setAttribute('data-want', 'pl_' + n.pad.filter(function (p) { return p.mech === m.k; })[0].k);
      }
      function tap(p) {
        var m = order[i], want = n.pad.filter(function (x) { return x.mech === m.k; })[0];
        var ok = p.k === want.k;
        if (ok) res.mOk++;
        res.picks.push(m.short + ': ' + p.text);
        lines[want.k].classList.add('tagged'); lines[want.k].disabled = true;
        lines[want.k].appendChild(h('span', { class: 'tag ' + (ok ? 'y' : 'n'), text: m.short }));
        last.className = 'lastfb ' + (ok ? 'y' : 'n');
        last.textContent = ok ? 'Yes. "' + want.text + '" is ' + m.name.toLowerCase() + '.'
          : 'Not that line. ' + m.name + ' is "' + want.text + '".' + (p.mech ? '' : ' The line you tapped only records what happened.');
        i++;
        if (i < order.length) { show(); return; }
        Object.keys(lines).forEach(function (k) { lines[k].disabled = true; });
        clear(ask); ask.textContent = 'That is all four.';
        $('mechCount').textContent = res.mOk + ' of ' + order.length + ' on the first tap';
        side.appendChild(h('p', { class: 'keep', text: n.mechFb }));
        var go = h('button', { class: 'btn', type: 'button', text: 'Next: the card', on: { click: function () { clear(area); stepCard(); } } });
        side.appendChild(h('div', { class: 'row' }, [go]));
        focusEl(go);
      }
      show();
    }

    function stepCard() {
      at(1);
      var hd = h('h3', { id: 'cardAsk', tabindex: '-1', text: 'Which Playbook card do you record as the main one?' });
      var box = h('div', { class: 'box' }, [hd, h('p', { class: 'sub', text: "A grandson in trouble, a lawyer, bail money, and a voice that sounded exactly like Tyler's." })]);
      var ol = h('ol', { class: 'opts', 'aria-labelledby': 'cardAsk' });
      n.cards.forEach(function (c, i) {
        ol.appendChild(h('li', {}, [h('button', { class: 'opt', type: 'button', id: 'cl_' + c.k, on: { click: function () {
          res.card = c;
          Array.prototype.forEach.call(ol.querySelectorAll('.opt'), function (b) { b.disabled = true; });
          $('cl_' + c.k).classList.add('picked', 'g-' + c.g);
          if (c.g !== 'best') n.cards.forEach(function (x) { if (x.g === 'best') $('cl_' + x.k).classList.add('answer'); });
          var fb = fbBox(c.g, c.fb);
          box.appendChild(fb);
          var go = h('button', { class: 'btn', type: 'button', text: 'Next: what was exposed', on: { click: function () { clear(area); stepExposed(); } } });
          box.appendChild(h('div', { class: 'row' }, [go]));
          focusEl(fb);
        } } }, [h('span', { class: 'k', 'aria-hidden': 'true', text: String(i + 1) }), h('span', { class: 't', text: c.name })])]));
      });
      box.appendChild(ol);
      area.appendChild(box);
      focusEl(hd);
    }

    function stepExposed() {
      at(2);
      var hd = h('h3', { id: 'expAsk', tabindex: '-1', text: 'What did Bennett get from Walter?' });
      var box = h('div', { class: 'box' }, [hd, h('p', { class: 'sub', text: 'Choose every one that applies, from the pad and from what Walter told you.' })]);
      var checks = h('div', { class: 'checks chips', role: 'group', 'aria-labelledby': 'expAsk' });
      n.exposures.forEach(function (x) {
        checks.appendChild(h('label', { id: 'xl_' + x.k }, [h('input', { type: 'checkbox', value: x.k }), h('span', { text: x.name })]));
      });
      box.appendChild(checks);
      var r = h('div', { class: 'row' });
      box.appendChild(r);
      area.appendChild(box);
      r.appendChild(h('button', { class: 'btn', type: 'button', text: 'Check', on: { click: function () {
        var cardTicked = false, got = [];
        n.exposures.forEach(function (x) {
          var l = $('xl_' + x.k), inp = l.querySelector('input'), on = inp.checked;
          inp.disabled = true;
          if (on) got.push(x.name);
          if (x.k === 'card') cardTicked = on;
          if (on === x.yes) res.xOk++;
          l.classList.add(on === x.yes ? 'right' : 'wrong');
          if (on || x.yes) l.appendChild(h('span', { class: 'fbx', text: (on === x.yes ? '' : on ? 'Leave out. ' : 'Include. ') + x.fb }));
        });
        var v = Math.round((res.mOk / order.length + vOf(res.card.g) + res.xOk / n.exposures.length) / 3 * 100) / 100, g = gOf(v);
        S.work.memo = cardTicked ? 'card' : '';
        checkWork(n, g, v, res.card.k, res.picks.concat([res.card.name, 'Exposed: ' + (got.join(', ') || 'None selected')]));
        r.remove();
        workDone(box, n, g, 'Pressures ' + res.mOk + ' of ' + order.length + ', card ' + (res.card.g === 'best' ? 'right' : 'not quite') + ', what was exposed ' + res.xOk + ' of ' + n.exposures.length + '.');
      } } }));
      focusEl(hd);
    }
  }

  /* Referral list: tap to add, in the order the person should call */
  function workRefer(n, inner, token) {
    var list = [], later = null, checked = false, max = n.slots || 3;
    var grid = h('div', { class: 'grid2 refgrid' });
    var pool = h('div', { class: 'pool' });
    var left = h('div', { class: 'box' }, [h('h3', { text: 'Places you could suggest' }),
      h('p', { class: 'sub', text: 'Tap a place to add it. The first one you add is the first call. You can move or remove them after.' }), pool]);
    var right = h('div', { class: 'box listbox' }, [h('h3', { text: n.title })]);
    var doneItems = (n.done || []).slice();
    if (n.doneIfCard && (S.flags.card === 'now')) doneItems.push(n.doneIfCard);
    if (n.doneIfCard && (S.flags.card === 'table')) doneItems.push('Credit card cancelled: done together at the table.');
    if (doneItems.length) right.appendChild(h('ul', { class: 'done-list', 'aria-label': 'Already done' }, doneItems.map(function (d) { return h('li', { text: d }); })));
    var slotList = h('ol', { class: 'slots', 'aria-live': 'polite', 'aria-label': 'The list, in order' });
    right.appendChild(slotList);
    var laterBox = h('div', { class: 'laterbox' });
    if (n.later) right.appendChild(laterBox);
    grid.appendChild(left); grid.appendChild(right); inner.appendChild(grid);
    var r = actions(inner);
    var check = h('button', { class: 'btn', type: 'button', text: 'Check the list', on: { click: doCheck } });
    r.appendChild(check);
    function nameOf(k) { return n.pool.filter(function (p) { return p.k === k; })[0]; }
    function mini(label, aria, fn, id) { return h('button', { class: 'mini', type: 'button', id: id || null, 'aria-label': aria, text: label, on: { click: fn } }); }
    function paint(focusId) {
      clear(pool);
      n.pool.forEach(function (p) {
        var used = list.indexOf(p.k) >= 0 || later === p.k;
        var full = list.length >= max;
        var row = h('div', { class: 'poolitem' + (used ? ' used' : ''), id: 'pi_' + p.k }, [h('div', {}, [h('span', { class: 'nm', text: p.name }), p.note ? h('span', { class: 'nt', text: p.note }) : null])]);
        var btns = h('div', { class: 'addbtns' });
        if (used) btns.appendChild(h('span', { class: 'added', text: later === p.k ? 'Kept for later' : 'On the list' }));
        else if (!checked) {
          btns.appendChild(h('button', { class: 'mini add', type: 'button', id: 'add_' + p.k, disabled: full ? true : null,
            'aria-label': 'Add ' + p.name + ' to the list', text: '+ Add', on: { click: function () { list.push(p.k); paint('sl_' + (list.length - 1)); announce(p.name + ' added at number ' + list.length + '.'); } } }));
          if (n.later) btns.appendChild(h('button', { class: 'mini', type: 'button', id: 'later_' + p.k, disabled: later ? true : null,
            'aria-label': 'Keep ' + p.name + ' for later', text: 'Later', on: { click: function () { later = p.k; paint('laterSlot'); announce(p.name + ' kept for later.'); } } }));
        }
        row.appendChild(btns);
        pool.appendChild(row);
      });
      if (!checked && list.length >= max) pool.appendChild(h('p', { class: 'note', text: 'The list holds ' + max + '. Remove one to add another.' }));
      clear(slotList);
      if (!list.length) slotList.appendChild(h('li', { class: 'slot empty' }, [h('span', { class: 'n', text: '1' }), h('span', { class: 'em', text: 'Nothing on the list yet.' })]));
      list.forEach(function (k, i) {
        var p = nameOf(k);
        var ctl = h('span', { class: 'ctl' });
        if (!checked) {
          if (i > 0) ctl.appendChild(mini('↑', 'Move ' + p.name + ' up', function () { list.splice(i - 1, 0, list.splice(i, 1)[0]); paint('sl_' + (i - 1)); announce(p.name + ' is now number ' + i + '.'); }, 'up_' + k));
          if (i < list.length - 1) ctl.appendChild(mini('↓', 'Move ' + p.name + ' down', function () { list.splice(i + 1, 0, list.splice(i, 1)[0]); paint('sl_' + (i + 1)); announce(p.name + ' is now number ' + (i + 2) + '.'); }, 'down_' + k));
          ctl.appendChild(mini('Remove', 'Remove ' + p.name, function () { list.splice(i, 1); paint(); focusEl(right.querySelector('h3')); announce(p.name + ' removed.'); }, 'rm_' + k));
        }
        slotList.appendChild(h('li', { class: 'slot full', id: 'sl_' + i, tabindex: '-1' }, [h('span', { class: 'n', text: String(i + 1) }),
          h('span', {}, [h('b', { text: p.name })]), ctl]));
      });
      if (n.later) {
        clear(laterBox);
        var lp = later ? nameOf(later) : null;
        laterBox.appendChild(h('div', { class: 'slot later' + (lp ? ' full' : ''), id: 'laterSlot', tabindex: '-1' }, [h('span', { class: 'n', text: 'Later' }),
          lp ? h('span', {}, [h('b', { text: lp.name })]) : h('span', { class: 'em', text: 'One thing for later, if she has room. You can leave this empty.' }),
          lp && !checked ? mini('Remove', 'Remove ' + lp.name + ' from later', function () { later = null; paint(); focusEl(right.querySelector('h3')); }, 'rm_later') : h('span')]));
      }
      check.disabled = !list.length;
      if (focusId && $(focusId)) $(focusId).focus();
    }
    paint();
    function grade(placed) {
      var all = placed.concat(later ? [later] : []);
      if (n.key.best) {                     // Walter's list
        var bad = all.some(function (k) { return ['police', 'cafc'].indexOf(k) < 0; });
        if (bad) return 0;
        if (placed.join() === n.key.best[0].join()) return 1;
        return 0.5;
      }
      var wrong = all.some(function (k) { return k === 'ircc' || k === 'friend'; });
      if (wrong) return 0;
      if (placed.join() === ['rep', 'cicc', 'cafc'].join() && (!later || later === 'bureaus')) return 1;
      var has = ['rep', 'cicc', 'cafc'].filter(function (k) { return placed.indexOf(k) >= 0; }).length;
      return has >= 2 ? 0.5 : 0;
    }
    function rightSpot(k) {
      if (n.key.best) return { police: 0, cafc: 1 }[k];
      return { rep: 0, cicc: 1, cafc: 2, bureaus: 'L' }[k];
    }
    function doCheck() {
      checked = true;
      var placed = list.slice();
      var v = grade(placed), g = gOf(v);
      var answers = placed.map(function (k, i) { return (i + 1) + '. ' + nameOf(k).name; });
      if (later) answers.push('Later: ' + nameOf(later).name);
      checkWork(n, g, v, placed.join('-') + (later ? '+' + later : ''), answers, !!n.honest);
      paint();
      placed.concat(later ? [later] : []).forEach(function (k, i) {
        var isL = i >= placed.length, want = rightSpot(k), li = isL ? $('laterSlot') : $('sl_' + i);
        var ok = want === (isL ? 'L' : i);
        li.classList.add(ok ? 'right' : 'wrong');
        var position = ok ? 'Right place. ' : want === undefined ? 'Leave this one out. ' : want === 'L' ? 'This one can wait for later. ' : 'This should be number ' + (want + 1) + '. ';
        li.appendChild(h('span', { class: 'why', text: position + (n.why[k] || '') }));
      });
      var missing = n.pool.filter(function (p) { var w = rightSpot(p.k); return w !== undefined && w !== 'L' && placed.indexOf(p.k) < 0; });
      var extra = missing.map(function (p) { return 'Missing: ' + p.name + '. ' + (n.why[p.k] || ''); }).join(' ');
      if (v < 1 && n.why.order) extra += (extra ? ' ' : '') + n.why.order;
      r.remove();
      if (n.honest) honestStep(extra, g);
      else workDone(inner, n, g, extra);
    }
    function honestStep(extra, g) {
      var fbx = fbBox(g, extra || 'The list is in the right order.');
      inner.appendChild(fbx);
      var hq = n.honest, hid = n.id + '_honest';
      var box = h('div', { class: 'box honest' }, [h('p', { class: 'turn-head' }, [h('span', { class: 'yt', text: 'One more question' })]), h('h3', { id: 'honH', text: hq.ask })]);
      var ol = h('ol', { class: 'opts', 'aria-labelledby': 'honH' });
      hq.opts.forEach(function (o, i) {
        ol.appendChild(h('li', {}, [h('button', { class: 'opt', type: 'button', 'data-k': o.k, on: { click: function () {
          record(hid, o.g, null, o.k, ['C6'], hq.ask);
          S.work.checked = true; save();
          Array.prototype.forEach.call(ol.querySelectorAll('.opt'), function (b) { b.disabled = true; if (b.getAttribute('data-k') === o.k) b.classList.add('picked', 'g-' + o.g); });
          var best = null; hq.opts.forEach(function (x) { if (x.g === 'best') best = x; });
          workDone(inner, n, o.g, o.fb + (o.g !== 'best' ? ' A better answer: ' + best.text : ''));
        } } }, [h('span', { class: 'k', 'aria-hidden': 'true', text: String(i + 1) }), h('span', { class: 't', text: o.text })])]));
      });
      box.appendChild(ol);
      inner.appendChild(box);
      focusEl(fbx);
    }
  }

  /* The close (choose what belongs) and the visit notes (choose what to take out) */
  function workChecks(n, inner, token) {
    var notes = n.kind === 'notes';
    var items = notes ? n.lines : n.items;
    var cardKnown = S.flags.card === 'now' || S.flags.card === 'table' || S.flags.card === 'late';
    var cardCalled = S.flags.card === 'now' || S.flags.card === 'table';
    function textOf(x) {
      if ((x.k === 'exp' || x.k === 'num') && cardKnown && x.textCard) return x.textCard;
      if (x.k === 'act' && cardCalled && x.textCard) return x.textCard;
      return x.text;
    }
    var outCount = items.filter(function (x) { return !x.yes; }).length;
    var box = h('div', { class: 'box' + (notes ? ' notepage' : '') });
    if (notes) box.appendChild(h('p', { class: 'notehead', text: n.head }));
    var checks = h('div', { class: 'checks' + (notes ? ' strike' : ''), role: 'group', 'aria-label': n.title });
    var order = items.slice();
    if (!notes && !QA) order.sort(function (a, b) { return (a.k.charCodeAt(0) * 7 + a.k.length) % 11 - (b.k.charCodeAt(0) * 7 + b.k.length) % 11; });
    order.forEach(function (x) {
      checks.appendChild(h('label', { id: 'ck_' + x.k }, [h('input', { type: 'checkbox', value: x.k, 'aria-label': (notes ? 'Take out: ' : '') + textOf(x) }), h('span', { class: 'tx', text: textOf(x) })]));
    });
    box.appendChild(checks);
    var count = h('p', { class: 'count', role: 'status' });
    function updateCount() {
      var c = checks.querySelectorAll('input:checked').length;
      count.textContent = notes ? 'Taken out: ' + c + ' of ' + outCount : 'Chosen: ' + c;
    }
    checks.addEventListener('change', updateCount);
    updateCount();
    inner.appendChild(box);
    var r = actions(inner);
    r.appendChild(h('button', { class: 'btn', type: 'button', text: 'Check', on: { click: function () {
      var miss = 0, wrong = 0, recover = false, chosen = [];
      items.forEach(function (x) {
        var l = $('ck_' + x.k), inp = l.querySelector('input'), got = inp.checked;
        var kept = notes ? !got : got;
        inp.disabled = true;
        if (got) chosen.push(textOf(x));
        if (x.k === n.flagKey) recover = got;
        if (kept !== x.yes) { if (x.yes) miss++; else wrong++; }
        l.classList.add(kept === x.yes ? 'right' : 'wrong');
        var t = '';
        if (notes) t = !x.yes ? (got ? 'Right to take it out. ' : 'This one should come out. ') + x.fb : got ? 'This one belongs in your notes.' : '';
        else t = !x.yes ? (got ? 'Leave this out. ' : 'Right to leave it out. ') + x.fb : got ? x.fb : "You'd want this one too. " + x.fb;
        if (t) l.appendChild(h('span', { class: 'fbx', text: t }));
      });
      var m = miss + wrong, v = m === 0 ? 1 : m === 1 ? 0.5 : 0, g = gOf(v);
      checkWork(n, g, v, 'miss' + miss + '/wrong' + wrong, chosen);
      if (n.flag) { S.flags[n.flag] = recover ? 'yes' : 'no'; save(); }
      r.remove(); count.remove();
      var extra = '';
      if (notes) extra = (wrong ? wrong + (wrong === 1 ? ' line' : ' lines') + ' still to take out. ' : '') + (miss ? miss + ' taken out that belonged. ' : '');
      else extra = (miss ? 'Missing: ' + miss + '. ' : '') + (wrong ? 'To leave out: ' + wrong + '. ' : '');
      workDone(inner, n, g, extra.trim());
    } } }));
    r.appendChild(count);
  }

  /* ---------- Warm-up ---------- */
  var sortHandle = null, touring = false;
  function closeSort() {
    if (!sortHandle) return;
    var handle = sortHandle;
    sortHandle = null;
    handle.close();
    syncPlayback();
  }
  function showTour(done) {
    var tour = C.TOUR, token = run;
    if (!window.CapTour || !tour) { if (done) done(); return; }
    touring = true;
    closeDrawer();
    closeSort();
    syncPlayback();
    // Keep the real meters and their accessible names intact during the preview.
    var original = [$('mRisk'), $('mTrust')];
    var previews = original.map(function (el) {
      var preview = el.cloneNode(true);
      el.parentNode.replaceChild(preview, el);
      return preview;
    });
    renderMeters(null, { risk: 0, trust: 3 });
    document.body.classList.add('touring');
    window.CapTour.start({
      steps: tour.steps,
      labels: { back: tour.back, next: tour.next, skip: tour.skip, done: tour.done },
      onDone: function (finished) {
        previews.forEach(function (el, i) { el.parentNode.replaceChild(original[i], el); });
        document.body.classList.remove('touring');
        touring = false;
        S.tourSeen = true;
        save();
        syncPlayback();
        if (token === run && done) done();
      }
    });
  }
  function doWarmup(n, token) {
    showScene('host'); $('tagAI').hidden = true;
    var W = C.WARMUP, p = panel();
    p.appendChild(h('p', { class: 'stepnote', text: 'Not scored' }));
    var hd = h('h2', { text: W.title });
    p.appendChild(hd);
    p.appendChild(h('p', { class: 'ctx', text: W.intro }));
    var steps = C.STEPS.filter(function (s) { return s.id !== 'esc'; });
    var shuffled = [steps[3], steps[0], steps[5], steps[2], steps[4], steps[1]];
    function complete() {
      if (token !== run) return;
      if (!S.tourSeen && window.CapTour && C.TOUR) { panel(); showTour(next); }
      else next();
    }
    if (window.CapSort) {
      sortHandle = window.CapSort.open({
        title: W.title, note: 'Not scored', intro: W.intro,
        items: shuffled.map(function (s) { return { id: s.id, label: s.name }; }),
        answer: steps.map(function (s) { return s.id; }), doneText: W.done, retryText: W.retry,
        labels: { check: 'Check my order', cont: 'Continue', skip: 'Skip the warm-up', up: 'Move up', down: 'Move down' },
        onDone: complete, onSkip: complete
      });
      syncPlayback();
      return;
    }
    var seq = [];
    var ol = h('div', { class: 'opts' });
    var out = h('div', { class: 'seq', 'aria-live': 'polite', style: 'margin:8px 0' });
    var fb = h('div');
    function paint() {
      clear(ol); clear(out);
      shuffled.forEach(function (s) {
        var at = seq.indexOf(s.id);
        ol.appendChild(h('button', { class: 'opt' + (at >= 0 ? ' picked' : ''), id: 'warm_' + s.id, type: 'button', 'aria-pressed': at >= 0 ? 'true' : 'false',
          on: { click: function () { var i = seq.indexOf(s.id); if (i >= 0) seq.splice(i, 1); else seq.push(s.id); clear(fb); paint(); if (seq.length === 6) checkIt(); $('warm_' + s.id).focus(); } } },
          [h('span', { class: 'k', 'aria-hidden': 'true', text: at >= 0 ? String(at + 1) : '·' }), h('span', { class: 't', text: s.name })]));
      });
      seq.forEach(function (id, i) { var s = steps.filter(function (x) { return x.id === id; })[0]; out.appendChild(h('span', { class: 'chip', style: 'background:var(--accent)', text: (i + 1) + '. ' + s.name })); });
    }
    function checkIt() {
      clear(fb);
      var ok = seq.join() === '0,1,2,3,4,5';
      if (ok) {
        sfx('good', 0.4);
        fb.appendChild(fbBox('best', "That's right. " + W.done));
        var b = h('button', { class: 'btn', type: 'button', text: 'Go to Tuesday', on: { click: complete } });
        fb.appendChild(h('div', { class: 'row' }, [b]));
        focusEl(fb.firstChild);
      } else {
        fb.appendChild(fbBox('ok', W.retry));
        fb.appendChild(h('div', { class: 'row' }, [h('button', { class: 'btn quiet', type: 'button', text: 'Start the order again', on: { click: function () { seq = []; clear(fb); paint(); } } })]));
        focusEl(fb.firstChild);
      }
    }
    p.appendChild(ol); p.appendChild(out); p.appendChild(fb);
    p.appendChild(h('button', { class: 'hintbtn', type: 'button', text: 'Skip the warm-up', on: { click: complete } }));
    paint();
    focusEl(hd);
  }

  /* ---------- Debrief ---------- */
  function scoreNow() {
    var attempt = reviewReturn || S.final || S, ids = Object.keys(attempt.first), sum = 0;
    ids.forEach(function (id) { sum += attempt.first[id].v; });
    var score = ids.length ? Math.round(sum / ids.length * 100) : 0;
    var count = Object.keys(attempt.hints).length;
    var hints = ids.some(function (id) { return attempt.first[id].hint; }) || count > 0;
    return { score: score, n: ids.length, pass: score >= 80, medal: score >= 80 && !hints, hints: count };
  }
  function capStats() {
    var st = {};
    Object.keys(C.CAPS).forEach(function (c) { st[c] = { sum: 0, n: 0 }; });
    Object.keys(S.first).forEach(function (id) { (S.first[id].caps || []).forEach(function (c) { if (st[c]) { st[c].sum += S.first[id].v; st[c].n++; } }); });
    return st;
  }
  var filterMissed = false, returnId = '';
  function firstAnswer(n, id, f) {
    var opts = id === n.id ? n.opts : n.honest.opts;
    if (opts) return [opts.filter(function (o) { return o.k === f.k; })[0].text];
    if (f.answers) return f.answers.length ? f.answers : ['None selected'];
    if (n.kind === 'redlines') return f.k.split('-').map(function (k) { return 'Line ' + k; });
    if (n.kind === 'refer') return f.k.split(/[-+]/).filter(Boolean).map(function (k) {
      var place = n.pool.filter(function (p) { return p.k === k; })[0];
      return (f.k.indexOf('+' + k) >= 0 ? 'Later: ' : '') + (place ? place.name : k);
    });
    return (n.kind === 'table' ? [f.k] : []).concat(['This save has no item details.']);
  }
  function doDebrief(n, token) {
    var submit = !S.done;
    if (S.final) {
      var completed = S.final;
      S = copy(completed);
      S.final = completed;
    } else {
      S.done = true; S.replay = false;
      S.final = copy(S);
    }
    save();
    hideReplayBar();
    closeSheet();
    try { VOA.pause(); AMBA.pause(); } catch (e) { }
    ambNow = '';
    var sc = scoreNow(), st = capStats();
    var d = clear($('debrief'));
    var inner = h('div', { class: 'db-in' });
    d.appendChild(inner);
    var ring = h('div', { class: 'ring', style: '--p:' + sc.score, role: 'img', 'aria-label': 'Score ' + sc.score + ' out of 100' }, [h('div', { class: 'in' }, [h('div', {}, [h('div', { class: 'sc', text: String(sc.score) }), h('div', { class: 'of', text: 'out of 100' })])])]);
    inner.appendChild(h('p', { class: 'kicker', text: C.kicker + ' · Debrief' }));
    inner.appendChild(h('h1', { id: 'dbH', tabindex: '-1', style: 'margin:4px 0 8px;font-size:clamp(28px,4vw,44px);line-height:1.1', text: 'How the week went' }));
    var head = h('div', {}, [
      h('p', {}, [h('span', { class: 'badge-pass ' + (sc.pass ? 'y' : 'n'), text: sc.pass ? 'Passed (80 or more)' : 'You need 80 to pass' }),
        sc.medal ? h('span', { class: 'medal' }, [h('i', { 'aria-hidden': 'true' }), 'No hints used']) : null]),
      h('p', { class: 'note', text: 'Your score covers ' + sc.n + ' decisions. Only your first answer counts. You can earn partial marks.' +
        (sc.hints ? ' You used ' + sc.hints + (sc.hints === 1 ? ' hint' : ' hints') + '. Hints never lower your score.' : '') })]);
    var results = h('div', { class: 'db-top' }, [ring, head]);
    var skills = h('details', { class: 'skills' }, [h('summary', { text: 'The eight things a Specialist can do' })]);

    var caps = h('div', { class: 'caps' });
    Object.keys(C.CAPS).forEach(function (c) {
      var s = st[c], pct = s.n ? Math.round(s.sum / s.n * 100) : 0, got = s.n && pct >= 80;
      caps.appendChild(h('div', { class: 'capc' + (got ? ' got' : '') }, [h('div', { class: 'ic', 'aria-hidden': 'true', text: c }),
        h('div', {}, [h('b', { text: C.CAPS[c].name + (got ? ' ✓' : '') }), h('span', { text: C.CAPS[c].what }),
          h('div', { class: 'bar', role: 'img', 'aria-label': pct + ' percent on first picks' }, [h('i', { style: 'width:' + pct + '%' })])])]));
    });
    skills.appendChild(caps);

    inner.appendChild(h('h2', { text: 'What your choices changed' }));
    var outs = h('div', { class: 'outs' });
    var IMG = { 'recovery=yes': 'kitchen_next', 'recovery=no': 'giftcards', 'card=now': 'fridge', 'card=table': 'table', 'cardrisk=yes': 'kitchen_card', 'mclose=full': 'marisol', 'mclose=thin': 'marisol' };
    ['walter', 'marisol'].forEach(function (who) {
      C.OUTCOMES[who].forEach(function (o) {
        if (!test(o.when)) return;
        outs.appendChild(h('div', { class: 'out' + (o.good ? '' : ' bad') }, [h('img', { src: 'assets/img/' + (IMG[o.when] || 'kitchen') + '.jpg', alt: '' }),
          h('div', {}, [h('span', { class: 'eb', text: o.good ? 'What went right' : 'What it cost' }), h('b', { text: o.title }), h('p', { text: o.text })])]));
      });
    });
    inner.appendChild(outs);
    inner.appendChild(results);
    inner.appendChild(skills);

    inner.appendChild(h('h2', { text: 'Your first choices' }));
    inner.appendChild(h('p', { class: 'note', text: 'Choose Go back to practise a decision. Your score stays the same.' }));
    var missed = Object.keys(S.first).filter(function (id) { return S.first[id].g !== 'best'; }).length;
    var filter = h('button', { class: 'btn quiet', id: 'missed', type: 'button', 'aria-controls': 'firstMap',
      text: 'Practise what I missed (' + missed + ')', on: { click: function () { filterMissed = !filterMissed; applyFilter(); } } });
    if (missed) inner.appendChild(filter);
    else filterMissed = false;
    var tb = h('tbody');
    FLOW.forEach(function (m, i) {
      var ids = [m.id]; if (m.honest) ids.push(m.id + '_honest');
      ids.forEach(function (id) {
        var f = S.first[id]; if (!f) return;
        var stp = ''; C.STEPS.forEach(function (s) { if (s.id === m.step) stp = s.id === 'esc' ? 'Escalation' : 'Step ' + s.id; });
        var gl = { best: 'Best', ok: 'Reasonable', poor: 'To practise' }[f.g];
        var answer = firstAnswer(m, id, f);
        var question = id !== m.id ? m.honest.ask : m.ask || m.title;
        var detail = h('div', { class: 'answer' }, answer.map(function (a) { return h('p', { text: a }); }));
        var attempt = answer.length > 1 ? h('details', {}, [h('summary', { text: 'Your selections' }), detail]) : detail;
        tb.appendChild(h('tr', { class: f.g }, [
          h('td', { class: 'hide-s', text: (CTX[i].act || '') + (m.time ? ', ' + m.time : '') }),
          h('td', {}, [h('span', { class: 'moment', text: (CTX[i].ep ? 'Episode ' + CTX[i].ep + ' · ' : '') + CTX[i].ch.title + (m.time ? ' · ' + m.time : '') }), h('b', { text: question }), attempt]),
          h('td', {}, [h('span', { class: 'gdot ' + f.g, 'aria-hidden': 'true' }), gl + (f.hint ? ' (hint)' : '')]),
          h('td', { class: 'hide-s', text: (f.caps || []).join(' ') }),
          h('td', {}, [h('button', { class: 'linkbtn', type: 'button', id: 'again_' + id, text: 'Go back',
            'aria-label': 'Go back to ' + CTX[i].ch.title + ' ' + (m.time || '') + '. ' + question,
            on: { click: function () { returnId = 'again_' + id; replayFrom(i); } } })])]));
      });
    });
    function applyFilter() {
      filter.setAttribute('aria-pressed', String(filterMissed));
      Array.prototype.forEach.call(tb.rows, function (row) { row.hidden = filterMissed && row.classList.contains('best'); });
    }
    applyFilter();
    inner.appendChild(h('table', { class: 'map', id: 'firstMap' }, [h('thead', {}, [h('tr', {}, [h('th', { class: 'hide-s', text: 'When' }), h('th', { text: 'Your first answer' }), h('th', { text: 'Result' }), h('th', { class: 'hide-s', text: 'Skills' }), h('th', { text: 'Practice' })])]), tb]));

    inner.appendChild(h('h2', { text: 'Take it with you' }));
    inner.appendChild(h('div', { class: 'row' }, [
      h('button', { class: 'btn', type: 'button', text: 'Print the job aid', on: { click: printAid } }),
      h('button', { class: 'btn quiet', type: 'button', text: 'Read the transcript', on: { click: function () { openDrawer('drawerTranscript'); } } }),
      restartButton()]));

    inner.appendChild(h('h2', { text: 'About this scenario' }));
    inner.appendChild(h('p', { class: 'note', text: 'Practice only. Walter, his family, Marisol, Mr. Bennett, Victor, Joanne and Northgate Community Support are fictional. The steps, cards and limits follow the CFFR protocol taught in Modules 1 to 8.' }));
    inner.appendChild(h('p', { class: 'note', text: 'The host is an AI-generated presenter. The characters, voices, pictures and short film shots were made with generative tools from a written script.' }));
    inner.appendChild(h('p', { class: 'note', text: C.version + '.' }));
    d.hidden = false;
    document.body.classList.add('on-debrief');
    d.scrollTop = 0;
    if (returnId && $(returnId)) $(returnId).focus();
    else focusEl($('dbH'));
    returnId = '';
    if (submit && window.parent && window.parent !== window) { try { window.parent.postMessage({ type: 'complete', score: sc.score, passed: sc.pass }, '*'); } catch (e) { } }
  }
  function replayFrom(i, snapshotId) {
    $('debrief').hidden = true; document.body.classList.remove('on-debrief');
    var sn = S.snaps[snapshotId || FLOW[i].id];
    if (sn) {
      S.flags = copy(sn.flags); S.risk = sn.risk; S.trust = sn.trust;
      S.lastTime = sn.time || '';
      S.log = S.log.slice(0, sn.log || 0);
    }
    S.replay = true; S.crossed = {}; S.effects = {}; S.feedback = S.work = S.pending = null;
    S.snaps = {};
    lastLine = !snapshotId && sn && sn.prompt ? { line: sn.prompt, node: FLOW[i] } : null;
    userPaused = false; syncPlayback();
    renderMeters(); showReplayBar();
    goTo(i);
  }
  function leaveReview() {
    S = reviewReturn;
    reviewReturn = null;
    hideReplayBar();
    prepareResume();
    renderMeters();
    goTo(S.idx);
  }
  function prepareResume() {
    var n = FLOW[S.idx];
    if ((n.t === 'film' || n.t === 'talk') && typeof S.logStart === 'number') S.log.length = Math.min(S.log.length, S.logStart);
    lastLine = null;
    setStep(S.step);
  }
  function showReplayBar() {
    var b = $('replayBar');
    if (!b) {
      b = h('div', { class: 'replaybar', id: 'replayBar', role: 'region', 'aria-label': 'Practice replay' }, [reviewReturn ? 'Scene review. Your answers here won\'t count.' : 'Practice replay. Your score is already set.',
        h('button', { class: 'btn', type: 'button', text: reviewReturn ? 'Return to my week' : 'Back to the debrief',
          on: { click: function () { if (reviewReturn) leaveReview(); else goTo(idxOf('debrief')); } } })]);
      $('app').insertBefore(b, $('main'));
      $('app').classList.add('replaying');
    }
  }
  function hideReplayBar() {
    if ($('replayBar')) $('replayBar').remove();
    $('app').classList.remove('replaying');
  }
  function printAid() {
    var old = $('printAid'); if (old) old.remove();
    var a = h('div', { id: 'printAid', class: 'printonly' }, [h('h1', { text: 'CFFR job aid · The six steps, RED lines and escalation' })]);
    C.TOOLKIT.forEach(function (t) {
      if (['protocol', 'red', 'esc', 'home'].indexOf(t.id) < 0) return;
      a.appendChild(h('h2', { text: t.title }));
      a.appendChild(h('dl', {}, [].concat.apply([], t.body.map(function (b) { return [h('dt', { text: (t.id === 'red' ? 'Line ' : '') + b[0] }), h('dd', { text: b[1] })]; }))));
    });
    a.appendChild(h('p', { text: '9-8-8: call or text, any time.' }));
    document.body.appendChild(a);
    window.print();
  }
  function restartButton() {
    var group = h('span', { class: 'restart' });
    var start = h('button', { class: 'btn quiet', type: 'button', text: 'Start the week again', on: { click: function () {
      start.hidden = true;
      group.appendChild(h('button', { class: 'btn', type: 'button', text: 'Yes, start again', on: { click: restart } }));
      var cancel = h('button', { class: 'btn quiet', type: 'button', text: 'Cancel', on: { click: function () {
        clear(group).appendChild(start); start.hidden = false; start.focus();
      } } });
      group.appendChild(cancel); cancel.focus();
    } } });
    group.appendChild(start);
    return group;
  }
  function restart() {
    reviewReturn = null; filterMissed = false; returnId = '';
    lastLine = null;
    inLine = skipReq = restartReq = false;
    VOA.onended = VOA.onerror = null;
    sounds.forEach(function (a) { a.pause(); });
    sounds = [];
    hideVid(); setAmb('');
    closeDrawer();
    userPaused = false;
    syncPlayback();
    hideCap(); clear($('capWho')); clear($('capTxt'));
    $('cap').classList.remove('you');
    try { localStorage.removeItem(KEY); } catch (e) { }
    S = fresh(); renderMeters();
    $('debrief').hidden = true; document.body.classList.remove('on-debrief');
    hideReplayBar();
    goTo(0);
  }

  /* ---------- Drawers ---------- */
  var lastFocus = null, openId = null, background = [];
  function openDrawer(id) {
    if (sortHandle || touring) return;
    if (openId) closeDrawer();
    lastFocus = document.activeElement;
    var d = $(id);
    if (id === 'drawerToolkit') buildToolkit(d);
    if (id === 'drawerTranscript') buildTranscript(d);
    if (id === 'drawerMenu') buildMenu(d);
    showIn(d); showIn($('scrim')); openId = id;
    syncPlayback();
    background = Array.prototype.filter.call($('app').children, function (el) {
      return el !== d && el !== $('scrim') && !el.inert;
    });
    background.push(document.querySelector('.skip'));
    background.forEach(function (el) { el.inert = true; });
    d.scrollTop = 0;
    var hd = d.querySelector('h2'); focusEl(hd);
  }
  function closeDrawer() {
    if (!openId) return;
    hideOut($(openId), 240); hideOut($('scrim'), 240); openId = null;
    background.forEach(function (el) { el.inert = false; });
    background = [];
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
    syncPlayback();
  }
  function dHead(d, id, title) {
    d.appendChild(h('div', { class: 'dhead' }, [h('h2', { id: id, text: title }), h('button', { class: 'tbtn', type: 'button', 'aria-label': 'Close', text: '✕', on: { click: closeDrawer } })]));
  }
  var tkTab = 'protocol';
  function buildToolkit(d) {
    clear(d); dHead(d, 'tkH', 'Your toolkit');
    var tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Toolkit cards' });
    var body = h('div', { role: 'tabpanel', id: 'tkPanel', tabindex: '0' });
    C.TOOLKIT.forEach(function (t) {
      tabs.appendChild(h('button', { class: 'tab', type: 'button', role: 'tab', id: 'tab_' + t.id, 'aria-controls': 'tkPanel', 'aria-selected': t.id === tkTab ? 'true' : 'false', tabindex: t.id === tkTab ? '0' : '-1', text: t.title,
        on: { click: function () { tkTab = t.id; buildToolkit(d); $('tab_' + t.id).focus(); },
          keydown: function (e) { var ids = C.TOOLKIT.map(function (x) { return x.id; }), i = ids.indexOf(t.id);
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); tkTab = ids[(i + (e.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length]; buildToolkit(d); $('tab_' + tkTab).focus(); } } } }));
    });
    var t = C.TOOLKIT.filter(function (x) { return x.id === tkTab; })[0];
    body.setAttribute('aria-labelledby', 'tab_' + t.id);
    var dl = h('dl', { class: 'tk' });
    t.body.forEach(function (b) {
      dl.appendChild(h('dt', {}, t.id === 'red' ? [h('span', { class: 'redn', text: b[0] }), 'Line ' + b[0]] : [b[0]]));
      dl.appendChild(h('dd', { text: t.id === 'red' ? b[1] : b[1] }));
    });
    body.appendChild(dl);
    d.appendChild(tabs); d.appendChild(body);
  }
  function buildTranscript(d) {
    clear(d); dHead(d, 'trH', 'Transcript so far');
    var ul = h('ul', { class: 'tr' });
    if (!S.log.length) ul.appendChild(h('li', { text: 'Nothing yet.' }));
    S.log.forEach(function (e) {
      if (e.k === 'ch') ul.appendChild(h('li', { class: 'ch', text: e.t }));
      else ul.appendChild(h('li', {}, [e.w ? h('span', { class: 'w', text: e.w + ': ' }) : null, e.k === 'cons' || e.k === 'note' || e.k === 'narr' ? h('i', { text: e.t }) : e.t]));
    });
    d.appendChild(ul);
  }
  function buildMenu(d) {
    clear(d); dHead(d, 'mnH', 'Menu');
    d.appendChild(h('h3', { text: 'Settings' }));
    d.appendChild(settings());
    if (window.CapTour && C.TOUR) d.appendChild(h('button', { class: 'btn quiet', type: 'button', text: 'Show the screen tour', on: { click: function () { showTour(); } } }));
    if (!S.done && !S.replay && !reviewReturn) d.appendChild(h('button', { class: 'btn quiet', type: 'button', id: 'btnHome', text: 'Take a break (back to the episode list)', on: { click: function () { closeDrawer(); goHome(); } } }));
    d.appendChild(h('h3', { text: 'Episodes and scenes' }));
    if (!S.done) d.appendChild(h('p', { class: 'note', text: 'You can review earlier scenes without changing your answers.' }));
    var ul = h('ul', { class: 'menu-list' });
    FLOW.forEach(function (n, i) {
      if (n.t !== 'chapter') return;
      var origin = reviewReturn || S.final || S;
      var can = QA || (origin.done && n.id === 'ch10') || (origin.snaps[n.id] && i < origin.idx);
      var curCh = CTX[S.idx] && CTX[S.idx].ch === n;
      ul.appendChild(h('li', {}, [h('button', { type: 'button', class: curCh ? 'cur' : '', disabled: can ? null : true, 'aria-current': curCh ? 'true' : null,
        'data-ep': n.epStart ? '1' : null,
        text: (n.n === 0 ? 'Before you start: ' : n.n === 10 ? 'Debrief: ' : n.epStart ? 'Episode ' + n.ep + ': ' : '') + n.title + (can || curCh || origin.visited[n.id] ? '' : ' (not reached yet)'),
        on: { click: function () {
          closeDrawer();
          if (n.id === 'ch10' && S.done) { goTo(idxOf('debrief')); return; }
          if (QA && !S.done) { goTo(i); return; }
          if (!origin.done) reviewReturn = origin;
          S = copy(origin);
          if (origin.done) S.final = origin;
          replayFrom(i, n.id);
        } } })]));
    });
    d.appendChild(ul);
    d.appendChild(h('h3', { class: 'keys-heading', hidden: !SET.keys, text: 'Keyboard' }));
    var keys = [['Space', 'Pause or play'], ['N', 'Skip the line'], ['R', 'Replay the line'], ['C', 'Captions'], ['M', 'Sound'], ['K', 'Toolkit'], ['T', 'Transcript'], ['P', 'This menu'], ['1 2 3', 'Choose an option'], ['Esc', 'Close a panel']];
    d.appendChild(h('div', { class: 'keys', hidden: !SET.keys }, [].concat.apply([], keys.map(function (k) { return [h('span', { class: 'kbd', text: k[0] }), h('span', { text: k[1] })]; }))));
    d.appendChild(h('div', { class: 'row', style: 'margin-top:18px' }, [restartButton()]));
  }
  /* ---------- Settings and controls ---------- */
  function settings() {
    var box = h('div', { class: 'settings', role: 'group', 'aria-label': 'Settings' });
    [['cc', 'Captions'], ['sound', 'Sound'], ['video', 'Video and talking clips'], ['rm', 'Reduce motion'], ['keys', 'Single-key shortcuts']].forEach(function (pair) {
      var k = pair[0];
      box.appendChild(h('label', {}, [h('input', { type: 'checkbox', 'data-setting': k, checked: SET[k], disabled: k === 'video' && SET.rm,
        on: { change: function (e) { setSetting(k, e.target.checked); } } }), pair[1]]));
    });
    return box;
  }
  function keyLabels() {
    var labels = { btnMenu: ['Menu and chapters', 'P'], btnToolkit: ['Toolkit', 'K'], pReplay: ['Replay the last line', 'R'],
      pSkip: ['Skip this line', 'N'], pCC: ['Captions', 'C'], pSound: ['Sound', 'M'], pPlay: [paused ? 'Play' : 'Pause', 'Space'] };
    Object.keys(labels).forEach(function (id) {
      var name = labels[id][0] + (SET.keys ? ' (' + labels[id][1] + ')' : '');
      $(id).setAttribute('aria-label', name); $(id).title = name;
    });
    var keys = document.querySelector('.keys');
    if (keys) keys.hidden = !SET.keys;
    var heading = document.querySelector('.keys-heading');
    if (heading) heading.hidden = !SET.keys;
  }
  function setSetting(k, v) {
    SET[k] = v;
    if (k === 'cc') { var b = $('pCC'); b.setAttribute('aria-pressed', v); b.classList.toggle('on', v); if (!v) hideCap(); else if (inLine && lastLine) showCap(lastLine.line); }
    if (k === 'sound') { var s = $('pSound'); s.setAttribute('aria-pressed', v); s.classList.toggle('on', v); $('pSoundIco').innerHTML = v ? '&#128264;' : '&#128263;';
      if (!v) { VOA.muted = true; AMBA.pause(); sounds.forEach(function (a) { a.pause(); }); sounds = []; }
      else { VOA.muted = false; if (!paused && ambNow) AMBA.play().catch(function () {}); } }
    if (k === 'rm') { document.body.classList.toggle('rm', v); if (v) { SET.video = false; hideVid(); camStop(stillA); camStop(stillB); } }
    if (k === 'video' && !v) hideVid();
    if (k === 'keys') keyLabels();
    Array.prototype.forEach.call(document.querySelectorAll('[data-setting]'), function (input) {
      var name = input.getAttribute('data-setting');
      input.checked = SET[name]; input.disabled = name === 'video' && SET.rm;
    });
    try { localStorage.setItem(KEY + '-set', JSON.stringify(SET)); } catch (e) { }
  }
  var userPaused = false;
  function syncPlayback() {
    var hold = !!(userPaused || openId || sortHandle || touring);
    if (hold === paused) return;
    paused = hold;
    $('pPlayIco').innerHTML = paused ? '&#9654;' : '&#10074;&#10074;';
    keyLabels();
    document.body.classList.toggle('paused', paused);
    if (paused) {
      VOA.pause(); vids.forEach(function (v) { v.pause(); }); AMBA.pause(); camPause(true);
      sounds.forEach(function (a) { a.pause(); });
    }
    else {
      // A muted voice still supplies the line's end time.
      if (VOA.onended && !VOA.ended) VOA.play().catch(function () {});
      if (vidMode && vid && !vid.ended && (inLine || vidMode === 'film' || vidMode === 'broll' || vidMode === 'tail')) vid.play().catch(function () {});
      camPause(false);
      if (SET.sound && ambNow) AMBA.play().catch(function () {});
      if (SET.sound) sounds.forEach(function (a) { a.play().catch(function () {}); });
      else sounds = [];
    }
  }
  function togglePause() {
    userPaused = !userPaused;
    syncPlayback();
    announce(paused ? 'Paused' : 'Playing');
  }
  var replayingLine = false;
  function stopReplay() {
    if (!replayingLine) return;
    run++;
    replayingLine = inLine = false;
    VOA.onended = VOA.onerror = null; VOA.pause(); hideVid(); hideCap();
  }
  function replay() {
    if (inLine) { restartReq = true; if (lastLine) showCap(lastLine.line); return; }
    if (!lastLine || sheetOpen || VOA.onended || FLOW[S.idx].t !== 'choice' ||
        !$('panel').querySelector('.opt:enabled, .btn:enabled')) return;
    var t = run, ll = lastLine;
    replayingLine = true;
    playLine(ll.line, ll.node, t, { noLog: true }).then(function () { replayingLine = false; }, swallow);
  }
  function wire() {
    vids = [$('vid'), $('vid2')]; vid = vids[1]; stillA = $('still'); stillB = $('still2');
    $('pPlay').addEventListener('click', togglePause);
    $('pReplay').addEventListener('click', replay);
    $('pSkip').addEventListener('click', function () { skipReq = true; });
    $('pCC').addEventListener('click', function () { setSetting('cc', !SET.cc); });
    $('pSound').addEventListener('click', function () { setSetting('sound', !SET.sound); });
    $('pTranscript').addEventListener('click', function () { openDrawer('drawerTranscript'); });
    $('btnToolkit').addEventListener('click', function () { openDrawer('drawerToolkit'); });
    $('btnMenu').addEventListener('click', function () { openDrawer('drawerMenu'); });
    $('scrim').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) {
      if (sortHandle || touring || (window.CapTour && window.CapTour.active())) return;
      var t = e.target, tag = (t.tagName || '').toLowerCase();
      if (e.key === 'Escape') { if (openId) { closeDrawer(); e.preventDefault(); } return; }
      if (openId && e.key === 'Tab') { trapTab(e); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || !SET.keys || e.repeat) return;
      if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
      if (!$('startScreen').hidden && !$('startScreen').classList.contains('leaving')) return;
      var k = e.key.toLowerCase();
      if (openId) {
        if ({ k: 'drawerToolkit', t: 'drawerTranscript', p: 'drawerMenu' }[k] === openId) closeDrawer();
        return;
      }
      if (!$('debrief').hidden && k !== 'k' && k !== 't' && k !== 'p') return;
      if (sheetOpen && k !== 'k' && k !== 't' && k !== 'p' && k !== ' ') return;
      if (k === ' ' && tag !== 'button' && tag !== 'a' && tag !== 'summary') { e.preventDefault(); togglePause(); }
      else if (k === 'n') skipReq = true;
      else if (k === 'r') replay();
      else if (k === 'c') setSetting('cc', !SET.cc);
      else if (k === 'm') setSetting('sound', !SET.sound);
      else if (k === 'k') openDrawer('drawerToolkit');
      else if (k === 't') openDrawer('drawerTranscript');
      else if (k === 'p') openDrawer('drawerMenu');
      else if (/^[1-4]$/.test(k) && !sheetOpen && !openId) {
        var opts = document.querySelectorAll('#panel .opt:not([disabled])');
        var all = document.querySelectorAll('#panel .opts .opt');
        var b = all[+k - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); }
      }
    });
  }
  function trapTab(e) {
    var d = $(openId); if (!d) return;
    var f = Array.prototype.filter.call(d.querySelectorAll('button, input, [tabindex="0"]'), function (el) {
      return !el.disabled && el.tabIndex >= 0 && el.getClientRects().length;
    });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    var outside = f.indexOf(document.activeElement) < 0;
    if (e.shiftKey && (outside || document.activeElement === first)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (outside || document.activeElement === last)) { e.preventDefault(); first.focus(); }
  }

  /* ---------- Home screen: the week in five episodes ---------- */
  function epStatus(st, k) {
    var r = epRange(k);
    if (st.done || st.idx > r.b) return 'done';
    if (st.idx > r.a) return 'going';
    if (st.idx === r.a || (k === 1 && st.idx < r.a)) return 'next';
    return 'later';
  }
  function buildStart() {
    var s = clear($('startScreen'));
    var saved = load();
    var started = !!(saved && saved.idx > 0);
    var view = saved || fresh();
    var curEp = null;
    EPS.forEach(function (e) { var st = epStatus(view, e.n); if (!curEp && (st === 'going' || st === 'next')) curEp = e; });
    var startBtn = h('button', { class: 'btn' + (started ? ' quiet' : ''), type: 'button', id: 'btnStart', text: started ? 'Start again from the beginning' : 'Start the week', on: { click: function () {
      if (started) {
        startBtn.hidden = true;
        var yes = h('button', { class: 'btn', type: 'button', text: 'Yes, start again', on: { click: function () { begin(false); } } });
        var cancel = h('button', { class: 'btn quiet', type: 'button', text: 'Cancel', on: { click: function () {
          yes.remove(); cancel.remove(); startBtn.hidden = false; startBtn.focus();
        } } });
        row.appendChild(yes); row.appendChild(cancel); cancel.focus();
      } else begin(false);
    } } });
    var row = h('div', { class: 'row' }, [startBtn]);
    if (started) {
      var label = saved.done ? 'Return to the debrief' : curEp ? (epStatus(saved, curEp.n) === 'going' ? 'Carry on with' : 'Start') + ' Episode ' + curEp.n + ': ' + curEp.title : 'Pick up where you left off';
      row.insertBefore(h('button', { class: 'btn', type: 'button', id: 'btnResume', text: label, on: { click: function () { begin(true); } } }), startBtn);
    }
    var hero = h('div', { class: 'hero', style: "background-image:url('assets/img/street.jpg')" }, [h('div', { class: 'hero-in' }, [
      h('span', { class: 'kicker', text: C.kicker }),
      h('h1', { id: 'startH', tabindex: '-1', text: C.title }),
      h('p', { text: "One week as a Northgate volunteer: a Tuesday home visit with Walter, a Thursday afternoon on the fraud line, and what comes back the next Tuesday. It uses everything from Modules 1 to 8, in the order you'd meet it." }),
      h('p', { class: 'hero-meta', text: 'Five short episodes, about 35 minutes in all. Your place is saved, so you can stop after any of them.' }),
      row])]);
    s.appendChild(hero);
    var body = h('div', { class: 'start-body' });
    var eps = h('ol', { class: 'eps' });
    EPS.forEach(function (e) {
      var st = epStatus(view, e.n), res = st === 'done' ? epResults(view, e.n) : [];
      var chip = { done: 'Done', going: 'In progress', next: started ? 'Up next' : 'Starts here', later: '' }[st];
      eps.appendChild(h('li', { class: 'epcard ' + st }, [
        h('img', { src: 'assets/img/' + e.img + '.jpg', alt: '' }),
        h('div', { class: 'epcard-in' }, [
          h('p', { class: 'epn' }, [h('span', { text: 'Episode ' + e.n }), chip ? h('span', { class: 'chip ' + st, text: chip }) : null]),
          h('h3', { text: e.title }),
          h('p', { class: 'epwhen', text: e.when + ' · about ' + e.mins + ' min' }),
          h('p', { class: 'epblurb', text: e.blurb }),
          res.length ? h('p', { class: 'epres' }, [resultDots(res), h('span', { text: ' ' + resultWords(res) })]) : null])]));
    });
    body.appendChild(h('section', { class: 'weeks', 'aria-labelledby': 'epsH' }, [h('h2', { id: 'epsH', text: 'The week, in five episodes' }), eps]));
    var how = h('div', {}, [h('h2', { text: 'How it works' }), h('ol', { class: 'how' }, [
      ['1', 'Watch and listen. What people say shows on the picture, and you can pause any time.'],
      ['2', "When it's your turn, a card comes up with the question and your options. Your first choice is the one that counts."],
      ['3', "If a choice would hurt someone, you'll see what happens next and then get another go. Some choices catch up with you a week later."],
      ['4', 'Each episode ends with a short recap. Hints are there on Tuesday. On Thursday you work from your cards.']
    ].map(function (x) { return h('li', {}, [h('span', { 'aria-hidden': 'true', text: x[0] }), h('p', { style: 'margin:0', text: x[1] })]); }))]);
    var setBox = h('details', { class: 'preferences' }, [h('summary', { text: 'Playback and keyboard settings' }), settings()]);
    var before = h('div', { class: 'start-controls' }, [h('h2', { text: 'Before you start' }),
      h('p', { class: 'warn' }, ['Content note: episode 3 includes a conversation about suicide, handled the way the course teaches. If you need support yourself, ',
        h('span', { class: 'number', text: '9-8-8' }), ': call or text, any time.']),
      storageIssue ? h('p', { class: 'warn', text: storageIssue }) : null, setBox,
      h('p', { class: 'note', text: 'Practice scenario. All people and Northgate Community Support are fictional. The host is an AI-generated presenter.' })]);
    var cast = h('div', { class: 'cast' });
    [['walter', 'Walter Kowalczyk', '82, retired millwright'], ['gary', 'Gary', "Walter's son"], ['tyler', 'Tyler', "Walter's grandson"], ['marisol', 'Marisol Dizon', 'calls the fraud line'], ['joanne', 'Joanne', 'your supervisor']].forEach(function (c) {
      cast.appendChild(h('figure', {}, [h('img', { src: 'assets/img/ref_' + c[0] + '.jpg', alt: '' }), h('figcaption', {}, [h('b', { text: c[1] }), c[2]])]));
    });
    body.appendChild(how); body.appendChild(before);
    body.appendChild(h('div', { class: 'people' }, [h('h2', { text: "Who you'll meet" }), cast]));
    s.appendChild(body);
    $('main').inert = document.querySelector('.top').inert = document.querySelector('.skip').inert = true;
  }
  function begin(resume) {
    var saved = load();
    S = resume && saved ? saved : fresh();
    if (!S.effects) S.effects = {};
    if (!resume) { try { localStorage.removeItem(KEY); } catch (e) { } }
    hideOut($('startScreen'), 460);
    $('main').inert = document.querySelector('.top').inert = document.querySelector('.skip').inert = false;
    document.body.classList.add('playing');
    if (resume) prepareResume();
    renderMeters();
    // Unlock audio on this click for browsers that need a gesture.
    VOA.src = 'assets/sfx/good.mp3'; VOA.volume = 0; VOA.play().then(function () { VOA.pause(); VOA.volume = 1; }, function () { VOA.volume = 1; });
    var at = Q.get('at');
    if (!resume && at && idxOf(at) >= 0) { applyQaFlags(); goTo(idxOf(at)); }
    else goTo(S.idx || 0);
  }
  function applyQaFlags() {
    var f = Q.get('flags'); if (!f) return;
    f.split(',').forEach(function (p) { var kv = p.split(':'); if (kv[0]) S.flags[kv[0]] = kv[1]; });
    derive();
  }

  /* ---------- QA ---------- */
  function qaPanel() {
    var q = $('qa'); q.hidden = false; clear(q);
    q.appendChild(h('div', { text: 'node ' + S.idx + ' ' + FLOW[S.idx].id + ' · flags ' + JSON.stringify(S.flags) + ' · score ' + scoreNow().score }));
    FLOW.forEach(function (n, i) {
      if (n.t === 'talk' || n.t === 'film') return;
      q.appendChild(h('button', { type: 'button', text: n.id, on: { click: function () { goTo(i); } } }));
    });
  }

  /* ---------- Boot ---------- */
  function boot() {
    try { var ss = JSON.parse(localStorage.getItem(KEY + '-set') || 'null'); if (ss) Object.keys(ss).forEach(function (k) { if (k in SET && typeof ss[k] === 'boolean') SET[k] = ss[k]; }); } catch (e) { }
    if (Q.get('mute') === '1') SET.sound = false;
    if (RM) SET.rm = true;
    if (SET.rm) SET.video = false;
    document.body.classList.toggle('rm', SET.rm);
    $('kicker').textContent = C.kicker;
    buildRail();
    wire();
    keyLabels();
    S = load() || fresh();
    setSetting('cc', SET.cc); setSetting('sound', SET.sound);
    buildStart();
    if (Q.get('at')) { begin(false); }
    window.CAPSTONE = { state: function () { return S; }, goTo: function (id) { goTo(typeof id === 'number' ? id : idxOf(id)); }, score: scoreNow };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
