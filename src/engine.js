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
  var KEY = 'cffr-capstone-v1';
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
  var FILM_STILL = { street: 'street', driveway: 'film_driveway_start', car: 'car', desk: 'desk', nextweek: 'film_nextweek_start' };

  /* ---------- Precompute chapter context ---------- */
  var CTX = [], cur = { ch: null, act: '', help: 'coached' };
  FLOW.forEach(function (n, i) {
    if (n.t === 'chapter') cur = { ch: n, act: n.act || '', help: n.help || 'coached' };
    CTX[i] = cur;
  });
  function idxOf(id) { for (var i = 0; i < FLOW.length; i++) if (FLOW[i].id === id) return i; return -1; }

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
  var VOA = new Audio(), AMBA = new Audio(), sounds = [], vid, stillA, stillB, showA = true, vidMode = null, ambNow = '';
  VOA.preload = 'auto';
  AMBA.loop = true; AMBA.volume = 0.22;

  function showScene(sc) {
    if (!sc) return;
    var file = 'assets/img/' + (SCENE_IMG[sc] || sc) + '.jpg';
    var on = showA ? stillA : stillB, off = showA ? stillB : stillA;
    if (on.getAttribute('src') !== file) {
      off.setAttribute('src', file);
      off.classList.toggle('kb', !SET.rm);
      off.classList.add('show'); on.classList.remove('show');
      showA = !showA;
    }
    $('media').setAttribute('aria-label', SCENE_ALT[sc] || '');
    setAmb(AMB[sc] || '');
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
      if (logList) logList.appendChild(h('li', { class: 'soundCue', text: cue }));
    }
    if (!SET.sound || FAST || paused) return;
    var a = new Audio('assets/sfx/' + name + '.mp3');
    function remove() { sounds = sounds.filter(function (item) { return item !== a; }); }
    sounds.push(a);
    a.onended = remove;
    a.volume = vol || 0.55;
    a.play().catch(function () { if (!paused) remove(); });
  }
  function hideVid() { vid.classList.remove('show'); vidMode = null; try { vid.pause(); } catch (e) { } }
  function startLip(id) {
    vidMode = 'lip';
    vid.loop = false; vid.muted = true;
    vid.src = 'assets/lip/' + id + '.mp4';
    vid.currentTime = 0;
    vid.classList.add('show');
    if (!paused) vid.play().catch(function () {});
  }
  VOA.addEventListener('timeupdate', function () {
    if (vidMode === 'lip' && !vid.paused && Math.abs(vid.currentTime - VOA.currentTime) > 0.15 && VOA.currentTime < vid.duration) vid.currentTime = VOA.currentTime;
  });
  function playFilm(n, token) {
    var still = FILM_STILL[n.video] || n.still;
    if (!SET.video || FAST) { showScene(still); return sleep(FAST ? 100 : 1500, token, true); }
    return new Promise(function (res, rej) {
      showScene(still);
      vidMode = 'film';
      vid.src = 'assets/video/' + n.video + '.mp4';
      vid.currentTime = 0;
      vid.classList.add('show');
      if (!paused) vid.play().catch(function () {});
      var elapsed = 0, last = performance.now();
      var iv = setInterval(function () {
        if (token !== run) { clearInterval(iv); rej(ABORT); return; }
        var now = performance.now();
        if (!paused) elapsed += now - last;
        last = now;
        if (!paused && (skipReq || vidMode !== 'film' || vid.ended || elapsed > 16000 || vid.error)) {
          if (skipReq && vidMode === 'film') hideVid();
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
        if (restartReq) { restartReq = false; VOA.currentTime = 0; if (vidMode === 'lip') vid.currentTime = 0; }
      }, 80);
    });
  }

  function whoName(line) { var c = C.CAST[line.who]; return c ? c.name : line.who; }
  function showCap(line) {
    $('capWho').textContent = whoName(line);
    $('capTxt').textContent = line.text;
    var cap = $('cap');
    cap.classList.toggle('you', line.who === 'you');
    cap.classList.toggle('show', SET.cc);
  }
  function hideCap() { $('cap').classList.remove('show'); }

  /* Play one line: scene, talking clip or still, caption, voice. */
  function playLine(line, node, token, opts) {
    opts = opts || {};
    skipReq = false; restartReq = false; inLine = true; lastLine = { line: line, node: node };
    var sc = line.scene || (node && node.scene);
    if (sc && !(vidMode === 'film' && !line.scene)) showScene(sc);
    var lip = SET.video && !FAST && LIPS[line.id];
    if (lip) startLip(line.id);
    else if (vidMode === 'lip') hideVid();
    if (node && node.phone && line.who === 'marisol') callBadge('On the line: Marisol');
    showCap(line);
    if (!opts.noLog) logLine(line);
    var dur = VO[line.id] || 0;
    var p, voiced = SET.sound && !FAST && VO[line.id] != null;
    var totalMs = FAST ? 200 : Math.max(dur * 1000, readMs(line.text));
    if (!FAST && line.id === 'w04' && dur === 11.47) totalMs = 9650;
    if (voiced) p = playAudio('assets/vo/' + line.id + '.mp3', token, dur);
    else p = sleep(totalMs, token, true);
    var stopB = line.broll ? runBroll(line.broll, voiced, totalMs, token) : null;
    return p.then(function () {
      if (stopB) stopB();
      if (lip && vidMode === 'lip') vid.pause();
      inLine = false; hideCap(); return sleep(FAST ? 30 : 260, token);
    },
      function (e) { if (token === run) { if (stopB) stopB(); inLine = false; } throw e; });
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
        vidMode = 'broll';
        vid.loop = true; vid.muted = true;
        vid.src = 'assets/video/' + b.film + '.mp4';
        vid.currentTime = 0;
        vid.classList.add('show');
        if (!paused) vid.play().catch(function () {});
      } else if (vidMode) hideVid();
      showScene(b.scene);
      setAmb('');
    }
    var iv = setInterval(function () {
      if (token !== run) { clearInterval(iv); return; }
      var f = frac(); if (f < 0) return;
      list.forEach(function (b, i) { if (!done[i] && f >= b.at) { done[i] = true; fire(b); } });
    }, 60);
    return function () { clearInterval(iv); if (vidMode === 'broll') { vid.loop = false; hideVid(); } };
  }
  function playLines(lines, node, token) {
    var p = Promise.resolve();
    (lines || []).forEach(function (l) { p = p.then(function () { return playLine(l, node, token); }); });
    return p;
  }

  /* ---------- Panel log ---------- */
  var logList = null;
  function logLine(line) {
    S.log.push({ w: whoName(line), t: line.text, k: line.who === 'you' ? 'you' : line.who === 'narr' ? 'narr' : 'line' });
    if (logList) {
      var prev = logList.querySelector('.now'); if (prev) prev.classList.remove('now');
      var li = h('li', { class: (line.who === 'you' ? 'you' : line.who === 'narr' ? 'narr' : '') + ' now' }, [h('span', { class: 'w', text: whoName(line) }), line.text]);
      logList.appendChild(li);
      if (!$('cap').classList.contains('show') || window.innerWidth > 960 || FLOW[S.idx].t === 'choice') {
        li.scrollIntoView({ block: 'nearest' });
      }
    }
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
    vid.loop = false; hideVid(); hideCap(); logList = null;
    $('conseq').hidden = true; $('chapCard').hidden = true;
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
  function enter(token) {
    var n = FLOW[S.idx];
    while (n && n.when && !test(n.when)) { S.idx++; n = FLOW[S.idx]; }
    if (!n) return;
    if (reviewReturn && S.idx >= reviewReturn.idx) { leaveReview(); return; }
    if (n.t === 'chapter') {
      lastLine = null;
      if (!S.snaps[n.id]) S.snaps[n.id] = snap();
      S.lastTime = n.time || (n.sub.match(/\d+:\d+ [AP]M/) || [''])[0];
    }
    if (n.t === 'talk' || n.t === 'film') S.logStart = S.log.length;
    document.body.setAttribute('data-node', n.t);
    if (window.innerWidth <= 960) {
      window.scrollTo(0, 0);
      $('main').scrollTop = 0;
    }
    S.visited[n.id] = 1;
    var cx = CTX[S.idx];
    $('chapName').textContent = cx.ch ? cx.ch.title : '';
    document.body.classList.toggle('help-coached', cx.help === 'coached');
    $('progBar').style.width = Math.round(S.idx / (FLOW.length - 1) * 100) + '%';
    $('progTxt').textContent = Math.round(S.idx / (FLOW.length - 1) * 100) + '%';
    setClock(cx.act, n.time);
    if (n.step) setStep(n.step);
    else if (n.t === 'chapter') setStep(null);
    if (n.meters) applyMeters(n.meters, false);
    if (n.t === 'choice' || n.t === 'work') {
      if (!S.snaps[n.id]) S.snaps[n.id] = snap();
      if (n.t === 'choice' && !S.snaps[n.id].prompt) S.snaps[n.id].prompt = choicePrompt();
    }
    if (QA) qaPanel();
    if (n.t === 'debrief') { doDebrief(n, token); return; }
    save();
    var f = { chapter: doChapter, talk: doTalk, film: doFilm, choice: doChoice, work: doWork, warmup: doWarmup, debrief: doDebrief }[n.t];
    f(n, token);
  }

  /* ---------- Panel helpers ---------- */
  function panel() {
    var p = clear($('panel'));
    p.classList.remove('answered');
    p.scrollTop = 0;
    return p;
  }
  function stepNote(n) {
    var s = null; C.STEPS.forEach(function (x) { if (x.id === n.step) s = x; });
    if (!s) return null;
    return h('div', { class: 'stepnote' + (n.step === 'esc' ? ' esc' : '') }, [n.step === 'esc' ? 'Escalation' : 'Step ' + s.id + ' · ' + s.name]);
  }
  function capsNote(caps) {
    if (!caps || !caps.length) return null;
    return h('p', { class: 'note', text: 'Skills in this moment: ' + caps.map(function (c) { return C.CAPS[c].name; }).join(', ') });
  }
  function focusEl(el) { if (!el) return; if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: false }); }

  /* ---------- Node: chapter ---------- */
  function lookAheadScene(i) {
    for (var j = i + 1; j < FLOW.length && j < i + 4; j++) {
      var m = FLOW[j];
      if (m.scene) return m.scene;
      if (m.still) return m.still;
    }
    return null;
  }
  function doChapter(n, token) {
    showScene(lookAheadScene(S.idx) || 'host');
    callBadge(null); setStep(null);
    var cc = clear($('chapCard'));
    cc.appendChild(h('div', {}, [
      h('div', { class: 'n', text: n.n === 0 ? 'Start' : n.n === 10 ? 'Debrief' : 'Part ' + n.n + (n.act ? ' · ' + n.act : '') }),
      h('h2', { text: n.title }), h('p', { text: n.sub })]));
    cc.hidden = false;
    logNote(n.title + ' · ' + n.sub, 'ch');
    var helpText = { coached: 'Hints are on for this part, if you want them.', less: 'Fewer hints from here.', own: 'On your own: no hints. Your cards are still in the toolkit.' }[n.help];
    var p = panel();
    var hd = h('h2', { text: n.title });
    var btn = h('button', { class: 'btn', type: 'button', text: n.n === 0 ? 'Begin' : n.n === 10 ? 'See how the week went' : 'Continue',
      on: { click: function () { if (n.n === 10) goTo(idxOf('debrief')); else next(); } } });
    p.appendChild(h('p', { class: 'stepnote', text: n.n === 0 ? 'Start' : n.n === 10 ? 'Debrief' : 'Part ' + n.n }));
    p.appendChild(hd);
    p.appendChild(h('p', { class: 'ctx', text: n.sub }));
    if (n.n > 0 && n.n < 10) p.appendChild(h('p', { class: 'coach', text: helpText }));
    var row = actions(p);
    row.appendChild(btn);
    if (n.n === 0) row.appendChild(h('button', { class: 'linkbtn', type: 'button', text: 'Skip the introduction', on: { click: function () { goTo(idxOf('warm')); } } }));
    if (n.n === 10) row.appendChild(h('button', { class: 'linkbtn', type: 'button', text: 'Listen to the host first', on: { click: next } }));
    focusEl(btn);
    announce(n.title + '. ' + n.sub);
  }

  /* ---------- Node: talk / film ---------- */
  function talkPanel(n) {
    var p = panel();
    var cx = CTX[S.idx];
    p.appendChild(h('p', { class: 'stepnote', text: (cx.act || '') + (n.time ? ' · ' + n.time : '') }));
    p.appendChild(h('h2', { text: n.phone ? 'On the call' : n.t === 'film' ? 'Watch' : 'Listen' }));
    logList = h('ol', { class: 'log', 'aria-live': 'polite', 'aria-label': 'What is said' });
    p.appendChild(logList);
    if (n.id === 'low') {
      var warning = contentNote();
      p.insertBefore(warning, p.firstChild);
      announce(warning.textContent);
    }
    if (n.id === 'intro') p.appendChild(h('button', { class: 'linkbtn', type: 'button', text: 'Skip the introduction', on: { click: next } }));
    p.appendChild(h('p', { class: 'waiting', text: SET.keys ? 'Press N to skip a line. You can also use the player controls.' : 'Use the player controls to pause or skip a line.' }));
  }
  function doTalk(n, token) {
    talkPanel(n);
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
    talkPanel(n);
    callBadge(null);
    if (n.sfx) sfx(n.sfx, 0.5);
    var fp = playFilm(n, token);
    if (!n.filmFirst) fp.catch(swallow);
    var p = n.filmFirst ? fp : Promise.resolve();
    p.then(function () { return playLines(n.lines, n, token); })
      .then(function () { return sleep(FAST ? 30 : 600, token); })
      .then(function () { next(); }, swallow);
  }

  /* ---------- Node: choice ---------- */
  function contentNote() {
    return h('p', { class: 'warn' }, ["This part is about suicide. If it's hard for you right now, you can pause. If you need support yourself, ",
      h('span', { class: 'number', text: '9-8-8' }), ': call or text, any time.']);
  }
  function cardButton(n) {
    var links = {
      d04: 'cards:1', d06: 'cards:4', d07: 'cards:4', d08: 'home:0', d09: 'home:1',
      d10: 'esc:1', d11: 'esc:1', d12: 'esc:0', d13: 'esc:5', d14: 'esc:0', d15: 'esc:4',
      d19: 'cards:3', d20: 'cards:3', d21: 'partner:2', d22: 'cards:3', d23: 'cards:3',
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
      d18: 'Victor wants another $1,500 by 5 PM today.',
      d19: "Marisol says she won't pay Victor any more."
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
      if (prev.t === 'chapter') break;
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
    logList = null;
    showScene(n.scene);
    if (vidMode === 'film') hideVid();
    callBadge(n.phone ? 'On the line: Marisol' : n.scene === 'joanne' ? 'On the phone with Joanne' : null);
    renderChoice(n, token);
    if (S.pending) {
      var pending = n.opts.filter(function (o) { return o.k === S.pending; })[0];
      if (pending) { pick(n, pending, token); return; }
    }
    if (S.feedback && S.feedback.id === n.id) {
      n.opts.forEach(function (o) {
        if (o.k !== S.feedback.k) return;
        setOptsDisabled(o.k, o.g);
        if (o.line) {
          lastLine = { line: o.line, node: n };
          logList.appendChild(h('li', { class: 'now' }, [h('span', { class: 'w', text: whoName(o.line) }), o.line.text]));
        }
        if (o.then === 'rewind') showRewind(n, o, token, true);
        else afterGo(n, o, token, true);
      });
    }
  }
  function renderChoice(n, token) {
    var cx = CTX[S.idx], p = panel();
    var crossed = S.crossed[n.id] || [];
    p.appendChild(stepNote(n));
    if (n.sensitive) p.appendChild(contentNote());
    if (n.ctx) p.appendChild(h('p', { class: 'ctx', text: n.ctx }));
    var line = S.snaps[n.id].prompt;
    lastLine = line ? { line: line, node: n } : null;
    if (line) p.appendChild(h('p', { class: 'prompt', id: 'promptLine' }, [h('b', { text: whoName(line) }), line.text]));
    if (n.meters) p.appendChild(meterNote(n));
    var ask = h('h2', { id: 'askH', text: n.ask });
    if (line) ask.setAttribute('aria-describedby', (n.sensitive ? 'sensitiveNote ' : '') + 'promptLine');
    if (n.sensitive) p.querySelector('.warn').id = 'sensitiveNote';
    p.appendChild(ask);
    if (cx.help === 'coached' && !S.first[n.id] && n.id === 'd01') p.appendChild(h('p', { class: 'coach' }, [h('b', { text: 'Your first choice is the one that counts.' })]));
    if (crossed.length) p.appendChild(h('p', { class: 'coach', text: 'Have another go. Your first choice has already been counted, so this one is just for practice.' }));
    var ol = h('ol', { class: 'opts', 'aria-labelledby': 'askH' });
    n.opts.forEach(function (o, i) {
      var isX = crossed.indexOf(o.k) >= 0;
      var b = h('button', { class: 'opt' + (isX ? ' crossed' : ''), type: 'button', 'data-k': o.k, disabled: isX ? true : null,
        'aria-label': (isX ? 'Already tried, crossed off. ' : '') + 'Option ' + (i + 1) + ': ' + o.text,
        on: { click: function () { pick(n, o, token); } } }, [h('span', { class: 'k', 'aria-hidden': 'true', text: String(i + 1) }), h('span', { class: 't', text: o.text })]);
      ol.appendChild(h('li', {}, [b]));
    });
    p.appendChild(ol);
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
      p.appendChild(hb); p.appendChild(hintBox);
    }
    var cn = capsNote(n.caps); if (cn) p.appendChild(cn);
    focusEl(ask);
    p.scrollTop = 0;
    if (window.innerWidth <= 960) p.scrollIntoView({ block: 'start' });
  }
  function setOptsDisabled(pickedK, g) {
    $('panel').classList.add('answered');
    var hint = $('panel').querySelector('.hintbtn');
    if (hint) hint.remove();
    Array.prototype.forEach.call(document.querySelectorAll('#panel .opt'), function (b) {
      b.disabled = true;
      if (b.getAttribute('data-k') === pickedK) b.classList.add('picked', 'g-' + g);
      else b.parentNode.hidden = true;
    });
    talkPanelAppend();
    $('panel').scrollTop = 0;
    if (window.innerWidth <= 960) $('panel').scrollIntoView({ block: 'start' });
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
    if (document.querySelector('#panel .opt.picked')) return;
    stopReplay();
    S.pending = o.k;
    record(n.id, o.g, null, o.k, n.caps, n.ask);
    save();
    setOptsDisabled(o.k, o.g);
    S.log.push({ w: 'You chose', t: o.text, k: 'pick' });
    var t = run;
    var you = youLine(n, o);
    var p = you ? playLine(you, n, t, { noLog: true }) : Promise.resolve();
    p.then(function () { return o.line ? playLine(o.line, n, t) : null; })
      .then(function () {
        if (o.then === 'rewind') showRewind(n, o, t);
        else afterGo(n, o, t);
      }).catch(swallow);
  }
  function showRewind(n, o, token, restored) {
    if (!restored) sfx('soft_no', 0.5);
    var cq = $('conseq');
    $('conseqH').textContent = o.what;
    cq.hidden = false;
    if (!restored) logNote('What happened next: ' + o.what, 'cons');
    S.pending = null; S.feedback = { id: n.id, k: o.k }; save();
    var p = $('panel');
    var wid = 'what_' + n.id + o.k;
    var whatP = h('div', { class: 'conseq-text' }, [h('p', { class: 'ctx' }, [h('b', { text: 'What happened next: ' }), o.what])]);
    p.appendChild(whatP);
    if (restored) { rewindFeedback(n, o, token, p, cq); return; }
    announce('What happened next: ' + o.what);
    skipReq = false;
    var wait = (SET.sound && !FAST && VO[wid] != null) ? playAudio('assets/vo/' + wid + '.mp3', token, VO[wid]) : sleep(FAST ? 100 : 900, token, true);
    wait.then(function () { rewindFeedback(n, o, token, p, cq); }, swallow);
  }
  function rewindFeedback(n, o, token, p, cq) {
    var box = fbBox(o.g, o.fb, true);
    var again = h('button', { class: 'btn', type: 'button', text: 'Try that moment again', on: { click: function () {
      sfx('rewind', 0.45);
      cq.hidden = true;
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
    var edge = sheetOpen ? $('sheet').getBoundingClientRect().top : $('player').getBoundingClientRect().bottom;
    if (window.innerWidth > 960 && !sheetOpen) edge = $('panel').getBoundingClientRect().top;
    if (box.getBoundingClientRect().top < edge) box.scrollIntoView({ block: 'start' });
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
    var p = $('panel');
    var box = fbBox(o.g, o.fb);
    var change = meterNote(n, o, S.snaps[n.id].trust);
    if (change) box.appendChild(change);
    var go = h('button', { class: 'btn', type: 'button', text: 'Continue', on: { click: function () {
      go.disabled = true;
      stopReplay();
      var t = run;
      if (Array.isArray(n.after) && n.after.length) {
        talkPanelAppend();
        playLines(n.after, n, t).then(function () { return sleep(FAST ? 30 : 400, t); }).then(function () { next(); }, swallow);
      } else next();
    } } });
    p.appendChild(box);
    p.appendChild(h('div', { class: 'row' }, [go, cardButton(n)]));
    save();
    focusFeedback(box);
  }
  function talkPanelAppend() {
    var p = $('panel');
    logList = h('ol', { class: 'log', 'aria-live': 'polite', 'aria-label': 'What is said' });
    p.appendChild(logList);
  }

  /* ---------- Work screens ---------- */
  var sheetOpen = false;
  function openSheet(n) {
    var sh = clear($('sheet'));
    var inner = h('div', { class: 'sheet-in' });
    sh.appendChild(inner);
    inner.appendChild(stepNote(n));
    var hd = h('h2', { id: 'sheetH', text: n.title });
    inner.appendChild(hd);
    if (n.intro) inner.appendChild(h('p', { class: 'intro', text: n.intro }));
    sh.hidden = false; sheetOpen = true;
    $('main').inert = true;
    $('app').classList.add('has-sheet');
    document.querySelector('.skip').href = '#sheet';
    sh.scrollTop = 0;
    focusEl(hd);
    return inner;
  }
  function closeSheet() {
    $('sheet').hidden = true; sheetOpen = false;
    $('main').inert = false;
    $('app').classList.remove('has-sheet');
    document.querySelector('.skip').href = '#panel';
  }
  function doWork(n, token) {
    logList = null;
    showScene(n.scene);
    callBadge(null);
    var p = panel();
    p.appendChild(stepNote(n));
    p.appendChild(h('h2', { text: n.title }));
    var inner = openSheet(n);
    var draft = S.work && S.work.id === n.id ? S.work : null;
    S.work = { id: n.id, fields: {}, order: [] };
    restoring = !!draft;
    ({ redlines: workRedlines, table: workTable, refer: workRefer, close: workChecks, notes: workChecks })[n.kind](n, inner, token);
    inner.addEventListener('change', saveFields);
    if (!draft) return;
    try {
      Array.prototype.forEach.call(inner.querySelectorAll('select,input'), function (el) {
        var key = el.id || el.value;
        if (typeof draft.fields[key] === 'string' && el.id) el.value = draft.fields[key];
        else if (!el.id) el.checked = draft.fields[key] === true;
      });
      draft.order.forEach(function (id) {
        var el = $(id);
        if (el && inner.contains(el) && el.matches('button.redline,button.mini')) el.click();
      });
      inner.dispatchEvent(new Event('restored'));
      if (draft.checked) inner.querySelector('.btn').click();
      if (draft.honest) Array.prototype.forEach.call(inner.querySelectorAll('.opt'), function (b) {
        if (b.getAttribute('data-k') === draft.honest) b.click();
      });
      if (!draft.checked) { $('sheet').scrollTop = 0; focusEl($('sheetH')); }
    } finally { restoring = false; }
    saveFields();
  }
  function saveFields() {
    Array.prototype.forEach.call($('sheet').querySelectorAll('select,input'), function (el) {
      S.work.fields[el.id || el.value] = el.id ? el.value : el.checked;
    });
    save();
  }
  function checkWork(n, g, v, key, answers) {
    S.work.checked = true;
    record(n.id, g, v, key, n.caps, n.title, answers);
    saveFields();
  }
  function actions(inner) { var r = h('div', { class: 'row' }); inner.appendChild(r); return r; }
  function workContinue(inner, onContinue) {
    var r = actions(inner);
    var go = h('button', { class: 'btn', type: 'button', text: 'Continue', on: { click: function () { go.disabled = true; closeSheet(); clear($('panel')); onContinue(); } } });
    r.appendChild(go);
    r.appendChild(cardButton(FLOW[S.idx]));
    return r;
  }
  function workDone(inner, n, g, extra, onContinue) {
    var fbx = fbBox(g, (extra ? extra + ' ' : '') + n.fb);
    inner.appendChild(fbx);
    var r = workContinue(inner, onContinue);
    if (g === 'best' && !restoring) sfx('good', 0.4);
    var errors = inner.querySelectorAll('.wrong');
    if (errors.length) {
      var show = function (i) {
        var el = errors[i];
        focusEl(el); el.scrollIntoView({ block: 'center' });
      };
      Array.prototype.forEach.call(errors, function (el, i) {
        var link = h('button', { class: 'linkbtn review-error', type: 'button',
          text: i + 1 < errors.length ? 'Next correction' : 'Back to feedback',
          on: { click: function () { if (i + 1 < errors.length) show(i + 1); else focusFeedback(fbx); } } });
        if (el.tagName === 'LI') el.appendChild(link);
        else el.parentNode.insertBefore(link, el.nextSibling);
      });
      r.appendChild(h('button', { class: 'linkbtn', type: 'button', text: 'Review corrections', on: { click: function () { show(0); } } }));
    }
    focusFeedback(fbx);
    return r;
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
      S.work.order = seq.map(function (k) { return 'red_' + k; });
      save();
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
      Array.prototype.forEach.call(left.querySelectorAll('.why'), function (e) { e.remove(); });
      n.lines.forEach(function (l) {
        if (l.done) return;
        var want = n.key.indexOf(l.k) >= 0, got = seq.indexOf(l.k) >= 0;
        var msg = want === got ? (want ? 'Yes, this one fits.' : 'Right to leave it out.') : (want ? 'This one fits Walter: say it.' : (n.why[l.k] || 'Leave this one out.'));
        btns[l.k].appendChild(h('span', { class: 'why' }, [h('span', { class: 'mark ' + (want === got ? 'y' : 'n'), text: want === got ? 'Right. ' : 'Not this time. ' }), msg]));
      });
      clear(r);
      Object.keys(btns).forEach(function (k) { btns[k].disabled = true; });
      if (v < 1) {
        var extra = (seq.indexOf(5) >= 0 && seq.indexOf(2) > seq.indexOf(5)) ? n.why.order : '';
        var model = h('div', { class: 'seq' }, n.key.map(function (k, i) { return h('span', { class: 'chip', text: (i + 1) + '. Line ' + k }); }));
        right.appendChild(h('h3', { text: "The card's order" }));
        right.appendChild(model);
        var fbx = fbBox(g, (extra ? extra + ' ' : '') + 'The lines that fit: line 2, then line 5.');
        inner.appendChild(fbx);
        r.appendChild(h('button', { class: 'btn', type: 'button', text: 'Say them in order', on: { click: function () {
          r.remove();
          workContinue(inner, say);
          focusEl(model.previousElementSibling);
        } } }));
        r.appendChild(cardButton(n));
        inner.appendChild(r);
        focusEl(fbx);
      } else workDone(inner, n, g, '', say);
    }
    function say() {
      var t = run; talkPanelAppend();
      playLines(n.say, n, t).then(function () {
        applyMeters(n.afterMeters);
        $('panel').appendChild(meterNote(n));
        return sleep(FAST ? 30 : 2400, t);
      }).then(function () { next(); }, swallow);
    }
  }

  /* Walter's notepad: mechanisms, the card, what was exposed */
  function workTable(n, inner, token) {
    var grid = h('div', { class: 'grid2' });
    var top = h('div', { class: 'tabletop', style: "background-image:url('assets/img/table.jpg')" });
    var pad = h('div', { class: 'pad', role: 'group', 'aria-label': "Walter's notepad" });
    var sels = {};
    n.pad.forEach(function (p) {
      var id = 'sel_' + p.k;
      var sel = h('select', { id: id, required: true }, [h('option', { value: '', text: 'Choose a pressure' })]
        .concat(n.mechs.map(function (m) { return h('option', { value: m.k, text: m.short }); }))
        .concat([h('option', { value: 'none', text: 'None of these' })]));
      sels[p.k] = sel;
      pad.appendChild(h('div', { class: 'padline', id: 'pl_' + p.k }, [h('label', { for: id, text: p.text }), sel]));
    });
    top.appendChild(pad);
    var left = h('div', {}, [h('div', { class: 'box' }, [h('h3', { text: '1. Read the pad with him' }),
      h('p', { class: 'sub', text: 'Which pressure did Bennett use? Choose one for each line. If the line only records what happened, choose "None of these".' })]), top]);
    var cardBox = h('div', { class: 'box' }, [h('h3', { text: '2. Which Playbook card?' })]);
    var radios = h('div', { class: 'radios', role: 'radiogroup', 'aria-label': 'Playbook card' });
    n.cards.forEach(function (c) {
      radios.appendChild(h('label', { id: 'cl_' + c.k }, [h('input', { type: 'radio', name: 'card', value: c.k }), h('span', { text: c.name })]));
    });
    cardBox.appendChild(radios);
    var expBox = h('div', { class: 'box' }, [h('h3', { text: '3. What was exposed?' }), h('p', { class: 'sub', text: 'Tick everything that applies, from the pad and his story.' })]);
    var checks = h('div', { class: 'checks' });
    n.exposures.forEach(function (x) {
      checks.appendChild(h('label', { id: 'xl_' + x.k }, [h('input', { type: 'checkbox', value: x.k }), h('span', { text: x.name })]));
    });
    expBox.appendChild(checks);
    var right = h('div', { style: 'display:grid;gap:14px' }, [cardBox, expBox]);
    grid.appendChild(left); grid.appendChild(right); inner.appendChild(grid);
    var r = actions(inner);
    var msg = h('p', { class: 'note', 'aria-live': 'polite' });
    var check = h('button', { class: 'btn', type: 'button', text: 'Check', on: { click: function () {
      var cardSel = radios.querySelector('input:checked');
      var missing = n.pad.filter(function (p) { return !sels[p.k].value; }).length;
      if (!cardSel || missing) {
        msg.textContent = (missing ? 'Choose a pressure or "None of these" for each line. ' : '') + (!cardSel ? 'Pick a card.' : '');
        var field = inner.querySelector('select:invalid') || radios.querySelector('input');
        field.focus(); field.scrollIntoView({ block: 'center' });
        field.parentNode.appendChild(msg);
        return;
      }
      msg.textContent = '';
      var mOk = 0;
      n.pad.forEach(function (p) {
        var want = p.mech || 'none', got = sels[p.k].value, ok = want === got;
        if (ok) mOk++;
        var line = $('pl_' + p.k);
        line.classList.add(ok ? 'right' : 'wrong');
        sels[p.k].disabled = true;
        if (!ok) { var nm = 'None of these'; n.mechs.forEach(function (m) { if (m.k === want) nm = m.short; }); line.appendChild(h('span', { class: 'why', style: 'grid-column:1/-1;font-family:inherit', text: 'Answer: ' + nm })); }
      });
      var card = null; n.cards.forEach(function (c) { if (c.k === cardSel.value) card = c; });
      n.cards.forEach(function (c) {
        var l = $('cl_' + c.k); l.querySelector('input').disabled = true;
        if (c.g === 'best') {
          l.classList.add('right');
          if (card !== c) l.appendChild(h('b', { class: 'fbx', text: 'Main card' }));
        }
      });
      var cl = $('cl_' + card.k); if (card.g !== 'best') cl.classList.add('wrong');
      cl.appendChild(h('span', { class: 'fbx', text: card.fb }));
      var xOk = 0, cardTicked = false;
      n.exposures.forEach(function (x) {
        var l = $('xl_' + x.k), inp = l.querySelector('input'), got = inp.checked;
        inp.disabled = true;
        if (x.k === 'card') cardTicked = got;
        if (got === x.yes) xOk++;
        l.classList.add(got === x.yes ? 'right' : 'wrong');
        if (got || x.yes) l.appendChild(h('span', { class: 'fbx', text: (got === x.yes ? '' : got ? 'Leave out. ' : 'Include. ') + x.fb }));
      });
      var v = (mOk / n.pad.length + vOf(card.g) + xOk / n.exposures.length) / 3;
      v = Math.round(v * 100) / 100;
      var g = gOf(v);
      var answers = n.pad.map(function (p) { return p.text + ' · ' + sels[p.k].selectedOptions[0].text; });
      answers.push(card.name);
      answers.push('Exposure: ' + (n.exposures.filter(function (x) { return $('xl_' + x.k).querySelector('input').checked; }).map(function (x) { return x.name; }).join(', ') || 'None selected'));
      checkWork(n, g, v, card.k, answers);
      clear(r);
      var summary = 'Mechanisms ' + mOk + ' of ' + n.pad.length + ', card ' + (card.g === 'best' ? 'right' : 'not quite') + ', exposures ' + xOk + ' of ' + n.exposures.length + '. ' + n.mechFb;
      workDone(inner, n, g, summary, function () {
        var t = run;
        if (!S.flags.card) {
          if (cardTicked) {
            S.flags.card = 'table'; derive(); talkPanelAppend();
            playLine(n.cardCatch, n, t).then(function () {
              var line = { id: 'n_table_card', who: 'narr', text: 'Walter calls the number on the back of his card and cancels it, with you sitting beside him.' };
              logLine(line);
              return sleep(FAST ? 30 : readMs(line.text), t, true);
            }).then(function () { next(); }, swallow);
            return;
          }
          S.flags.card = 'missed'; derive();
        }
        save(); next();
      });
    } } });
    r.appendChild(check); r.appendChild(msg);
  }

  /* Referral list: up to three, in order */
  function workRefer(n, inner, token) {
    var slots = [null, null, null], later = null;
    var grid = h('div', { class: 'grid2' });
    var left = h('div', { class: 'box' }, [h('h3', { text: 'Places you could suggest' }), h('p', { class: 'sub', text: 'Choose a number for each place you want on the list. Use Later for a follow-up. Choose the same button again to remove a place.' })]);
    var pool = h('div', { class: 'pool' });
    left.appendChild(pool);
    var right = h('div', { class: 'box' }, [h('h3', { text: n.title })]);
    var doneItems = (n.done || []).slice();
    if (n.doneIfCard && (S.flags.card === 'now')) doneItems.push(n.doneIfCard);
    if (n.doneIfCard && (S.flags.card === 'table')) doneItems.push('Credit card cancelled: done together at the table.');
    if (doneItems.length) right.appendChild(h('ul', { class: 'done-list', 'aria-label': 'Already done' }, doneItems.map(function (d) { return h('li', { text: d }); })));
    var slotList = h('ol', { class: 'slots', 'aria-live': 'polite' });
    right.appendChild(slotList);
    grid.appendChild(left); grid.appendChild(right); inner.appendChild(grid);
    function nameOf(k) { var x = null; n.pool.forEach(function (p) { if (p.k === k) x = p; }); return x; }
    function place(k, where) {
      if ((where === 'L' ? later : slots[where]) === k) { remove(where); return; }
      var old = where === 'L' ? later : slots[where];
      slots = slots.map(function (s) { return s === k ? null : s; }); if (later === k) later = null;
      if (where === 'L') later = k; else slots[where] = k;
      paint('place_' + k + '_' + where);
      if (old) announce(nameOf(k).name + ' replaced ' + nameOf(old).name + '.');
    }
    function remove(where) {
      var k = where === 'L' ? later : slots[where];
      if (where === 'L') later = null; else slots[where] = null;
      paint('place_' + k + '_' + where);
    }
    var checked = false;
    function paint(focusId) {
      clear(pool);
      n.pool.forEach(function (p) {
        var used = slots.indexOf(p.k) >= 0 || later === p.k;
        var btns = h('div', { class: 'addbtns', role: 'group', 'aria-label': 'Place ' + p.name });
        [0, 1, 2].concat(n.later ? ['L'] : []).forEach(function (i) {
          btns.appendChild(h('button', { class: 'mini', id: 'place_' + p.k + '_' + i, type: 'button', disabled: checked,
            'aria-pressed': String((i === 'L' ? later : slots[i]) === p.k),
            'aria-label': 'Put ' + p.name + (i === 'L' ? ' under for later' : ' in slot ' + (i + 1)),
            text: i === 'L' ? 'Later' : String(i + 1), on: { click: function () { place(p.k, i); } } }));
        });
        pool.appendChild(h('div', { class: 'poolitem' + (used ? ' used' : ''), id: 'pi_' + p.k }, [h('div', {}, [h('span', { class: 'nm', text: p.name }), used ? h('span', { class: 'added', text: 'Added' }) : null, p.note ? h('span', { class: 'nt', text: p.note }) : null]), btns]));
      });
      clear(slotList);
      slots.concat(n.later ? [later] : []).forEach(function (k, i) {
        var isL = i === 3, p = k ? nameOf(k) : null;
        slotList.appendChild(h('li', { class: 'slot' + (k ? ' full' : '') + (isL ? ' later' : ''), id: 'sl_' + i }, [
          h('span', { class: 'n', text: isL ? 'Later' : String(i + 1) }),
          p ? h('span', {}, [h('b', { text: p.name }), p.note ? h('span', { class: 'nt', text: ' · ' + p.note }) : null]) : h('span', { class: 'em', text: isL ? 'Something for later (optional)' : 'Empty' }),
          p && !checked ? h('button', { class: 'mini', type: 'button', 'aria-label': 'Remove ' + p.name, text: 'Remove', on: { click: function () { remove(isL ? 'L' : i); } } }) : h('span')]));
      });
      if (!checked) check.disabled = !slots.some(Boolean);
      if (focusId) {
        $(focusId).focus();
        S.work.order = slots.map(function (k, i) { return k && 'place_' + k + '_' + i; }).filter(Boolean);
        if (later) S.work.order.push('place_' + later + '_L');
        save();
      }
    }
    var r = actions(inner);
    var check = h('button', { class: 'btn', type: 'button', text: 'Check the list', on: { click: doCheck } });
    r.appendChild(check);
    paint();
    function grade(placed) {
      var all = placed.concat(later ? [later] : []);
      if (n.key.best) {                     // Walter's list
        var bad = all.some(function (k) { return ['police', 'cafc'].indexOf(k) < 0; });
        if (bad) return 0;
        if (placed.join() === n.key.best[0].join()) return 1;
        if (placed.indexOf('police') >= 0 && placed.indexOf('cafc') >= 0) return 0.5;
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
      var placed = slots.filter(Boolean);
      slots = placed.concat([null, null, null]).slice(0, 3);
      var v = grade(placed), g = gOf(v);
      var answers = placed.map(function (k, i) { return (i + 1) + '. ' + nameOf(k).name; });
      if (later) answers.push('Later: ' + nameOf(later).name);
      checkWork(n, g, v, slots.join('-') + (later ? '+' + later : ''), answers);
      paint();
      slots.concat([later]).forEach(function (k, i) {
        if (!k) return;
        var want = rightSpot(k), at = i === 3 ? 'L' : i, li = $('sl_' + i);
        var ok = want === at;
        li.classList.add(ok ? 'right' : 'wrong');
        var position = ok ? 'Right place. ' : want === undefined ? 'Leave out. ' : want === 'L' ? 'Move to Later. ' : 'Move to ' + (want + 1) + '. ';
        li.appendChild(h('span', { class: 'why', style: 'grid-column:2/-1', text: position + (n.why[k] || '') }));
      });
      var missing = n.pool.filter(function (p) { var w = rightSpot(p.k); return w !== undefined && w !== 'L' && slots.indexOf(p.k) < 0; });
      var extra = missing.map(function (p) { return 'Missing: ' + p.name + '. ' + (n.why[p.k] || ''); }).join(' ');
      if (v < 1 && n.why.order) extra += (extra ? ' ' : '') + n.why.order;
      clear(r);
      if (n.honest) honestStep(extra, g);
      else workDone(inner, n, g, extra, function () { next(); });
    }
    function honestStep(extra, g) {
      var fbx = fbBox(g, extra || 'The list is in order.');
      inner.appendChild(fbx);
      inner.appendChild(cardButton(n));
      var hq = n.honest, hid = n.id + '_honest';
      var box = h('div', { class: 'box', style: 'margin-top:14px' }, [h('h3', { id: 'honH', text: hq.ask })]);
      var ol = h('ol', { class: 'opts', 'aria-labelledby': 'honH' });
      hq.opts.forEach(function (o, i) {
        ol.appendChild(h('li', {}, [h('button', { class: 'opt', type: 'button', 'data-k': o.k, on: { click: function () {
          S.work.honest = o.k;
          record(hid, o.g, null, o.k, ['C6'], hq.ask);
          Array.prototype.forEach.call(ol.querySelectorAll('.opt'), function (b) { b.disabled = true; if (b.getAttribute('data-k') === o.k) b.classList.add('picked', 'g-' + o.g); });
          var best = null; hq.opts.forEach(function (x) { if (x.g === 'best') best = x; });
          var txt = o.fb + (o.g !== 'best' ? ' A better answer: ' + best.text : '');
          workDone(inner, n, o.g, txt, function () { next(); });
        } } }, [h('span', { class: 'k', 'aria-hidden': 'true', text: String(i + 1) }), h('span', { class: 't', text: o.text })])]));
      });
      box.appendChild(ol);
      inner.appendChild(box);
      focusEl(fbx);
    }
  }

  /* Close checklist and visit notes: pick what belongs */
  function workChecks(n, inner, token) {
    var items = n.kind === 'close' ? n.items : n.lines;
    var cardKnown = S.flags.card === 'now' || S.flags.card === 'table' || S.flags.card === 'late';
    var cardCalled = S.flags.card === 'now' || S.flags.card === 'table';
    function textOf(x) {
      if (x.k === 'exp' && cardKnown && x.textCard) return x.textCard;
      if (x.k === 'act' && cardCalled && x.textCard) return x.textCard;
      if (x.k === 'ref' && S.flags.recovery === 'yes' && x.textWarn) return x.textWarn;
      return x.text;
    }
    var box = h('div', { class: 'box' });
    if (n.kind === 'notes') box.appendChild(h('p', { class: 'notehead', text: 'Northgate visit notes · Walter K.' }));
    var count = h('p', { class: 'count', role: 'status' });
    box.appendChild(count);
    var checks = h('div', { class: 'checks', role: 'group', 'aria-label': n.title });
    var order = items.slice();
    if (!QA) order.sort(function (a, b) { return (a.k.charCodeAt(0) * 7 + a.k.length) % 11 - (b.k.charCodeAt(0) * 7 + b.k.length) % 11; });
    order.forEach(function (x) {
      checks.appendChild(h('label', { id: 'ck_' + x.k }, [h('input', { type: 'checkbox', value: x.k }), h('span', { text: textOf(x) })]));
    });
    box.appendChild(checks);
    function updateCount() {
      count.textContent = 'Selected: ' + checks.querySelectorAll('input:checked').length + ' of ' + items.length;
    }
    checks.addEventListener('change', updateCount);
    inner.addEventListener('restored', updateCount);
    updateCount();
    inner.appendChild(box);
    var r = actions(inner);
    var check = h('button', { class: 'btn', type: 'button', text: 'Check', on: { click: function () {
      var miss = 0, wrong = 0, recover = false;
      items.forEach(function (x) {
        var l = $('ck_' + x.k), inp = l.querySelector('input'), got = inp.checked;
        inp.disabled = true;
        if (x.k === n.flagKey) recover = got;
        if (got !== x.yes) { if (x.yes) miss++; else wrong++; }
        l.classList.add(got === x.yes ? 'right' : 'wrong');
        if (!x.yes && got) l.appendChild(h('span', { class: 'fbx', text: 'Leave out. ' + x.fb }));
        else if (x.yes && !got) l.appendChild(h('span', { class: 'fbx', text: n.kind === 'notes' ? 'This belongs in your notes.' : 'You\'d want this one too.' }));
        else if (!x.yes && !got && x.fb) l.appendChild(h('span', { class: 'fbx', text: 'Good, that one stays out. ' + x.fb }));
      });
      var m = miss + wrong, v = m === 0 ? 1 : m <= 2 ? 0.5 : 0, g = gOf(v);
      checkWork(n, g, v, 'miss' + miss + '/wrong' + wrong,
        order.filter(function (x) { return $('ck_' + x.k).querySelector('input').checked; }).map(textOf));
      if (n.flag) { S.flags[n.flag] = recover ? 'yes' : 'no'; save(); }
      clear(r);
      var extra = m === 0 ? '' : (miss ? 'Missing: ' + miss + '. ' : '') + (wrong ? 'To leave out: ' + wrong + '. ' : '');
      if (n.kind === 'close' && !recover) extra += 'The recovery-scam warning was left out. ';
      workDone(inner, n, g, extra, function () {
        var t = run;
        if (n.readback) {
          talkPanelAppend();
          playLine(recover ? n.readback.warned : n.readback.not, n, t).then(function () { return sleep(FAST ? 30 : 400, t); }).then(function () { next(); }, swallow);
        } else next();
      });
    } } });
    r.appendChild(check);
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
      if (!S.tourSeen && window.CapTour && C.TOUR) showTour(next);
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
          h('td', {}, [h('span', { class: 'moment', text: CTX[i].ch.title + (m.time ? ' · ' + m.time : '') }), h('b', { text: question }), attempt]),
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
      b = h('div', { class: 'replaybar', id: 'replayBar', role: 'region', 'aria-label': 'Practice replay' }, [reviewReturn ? 'Chapter review. Your answers here won\'t count.' : 'Practice replay. Your score is already set.',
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
    lastLine = logList = null;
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
    d.hidden = false; $('scrim').hidden = false; openId = id;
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
    $(openId).hidden = true; $('scrim').hidden = true; openId = null;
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
    d.appendChild(h('h3', { text: 'Chapters' }));
    if (!S.done) d.appendChild(h('p', { class: 'note', text: 'You can review earlier scenes without changing your answers.' }));
    var ul = h('ul', { class: 'menu-list' });
    FLOW.forEach(function (n, i) {
      if (n.t !== 'chapter') return;
      var origin = reviewReturn || S.final || S;
      var can = QA || (origin.done && n.id === 'ch10') || (origin.snaps[n.id] && i < origin.idx);
      var curCh = CTX[S.idx] && CTX[S.idx].ch === n;
      ul.appendChild(h('li', {}, [h('button', { type: 'button', class: curCh ? 'cur' : '', disabled: can ? null : true, 'aria-current': curCh ? 'true' : null,
        text: (n.n === 0 ? 'Start' : n.n === 10 ? 'Debrief' : n.n + '.') + ' ' + n.title + (can || curCh || origin.visited[n.id] ? '' : ' (not reached yet)'),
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
    var waiting = $('panel').querySelector('.waiting');
    if (waiting) waiting.textContent = SET.keys ? 'Press N to skip a line. You can also use the player controls.' : 'Use the player controls to pause or skip a line.';
  }
  function setSetting(k, v) {
    SET[k] = v;
    if (k === 'cc') { var b = $('pCC'); b.setAttribute('aria-pressed', v); b.classList.toggle('on', v); if (!v) hideCap(); else if (inLine && lastLine) showCap(lastLine.line); }
    if (k === 'sound') { var s = $('pSound'); s.setAttribute('aria-pressed', v); s.classList.toggle('on', v); $('pSoundIco').innerHTML = v ? '&#128264;' : '&#128263;';
      if (!v) { VOA.muted = true; AMBA.pause(); sounds.forEach(function (a) { a.pause(); }); sounds = []; }
      else { VOA.muted = false; if (!paused && ambNow) AMBA.play().catch(function () {}); } }
    if (k === 'rm') { document.body.classList.toggle('rm', v); if (v) { SET.video = false; hideVid(); } }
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
      VOA.pause(); vid.pause(); AMBA.pause();
      sounds.forEach(function (a) { a.pause(); });
    }
    else {
      // A muted voice still supplies the line's end time.
      if (VOA.onended && !VOA.ended) VOA.play().catch(function () {});
      if (vidMode && !vid.ended && (inLine || vidMode === 'film')) vid.play().catch(function () {});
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
    vid = $('vid'); stillA = $('still'); stillB = $('still2');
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
      if (!$('startScreen').hidden) return;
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

  /* ---------- Start screen ---------- */
  function buildStart() {
    var s = clear($('startScreen'));
    var saved = load();
    var hero = h('div', { class: 'hero', style: "background-image:url('assets/img/street.jpg')" }, [h('div', { class: 'hero-in' }, [
      h('span', { class: 'kicker', text: C.kicker }),
      h('h1', { id: 'startH', text: C.title }),
      h('p', { text: "One week as a Northgate volunteer. A Tuesday home visit with Walter, a Thursday afternoon on the fraud line, and what comes back the next Tuesday. Everything from Modules 1 to 8, in the order you'd meet it. About 35 minutes." })])]);
    s.appendChild(hero);
    var body = h('div', { class: 'start-body' });
    var leftCol = h('div', {}, [h('h2', { text: 'How it works' }), h('ol', { class: 'how' }, [
      ['1', 'Watch and listen. Every scene has captions, and you can pause any time.'],
      ['2', 'Choose what you say or do. Your first choice is the one that counts.'],
      ['3', "If a choice would hurt someone, you'll see what happens, then get another go. Some choices catch up with you a week later."],
      ['4', 'You can ask for hints on Tuesday. By Thursday you\'re on your own, but your cards are always in the toolkit.']
    ].map(function (x) { return h('li', {}, [h('span', { 'aria-hidden': 'true', text: x[0] }), h('p', { style: 'margin:0', text: x[1] })]); })),
    h('p', { class: 'warn' }, ['Content note: this scenario includes a conversation about suicide, handled the way the course teaches. If you need support yourself, ',
      h('span', { class: 'number', text: '9-8-8' }), ': call or text, any time.'])]);
    var cast = h('div', { class: 'cast' });
    [['walter', 'Walter Kowalczyk', '82, retired millwright'], ['gary', 'Gary', "Walter's son"], ['tyler', 'Tyler', "Walter's grandson"], ['marisol', 'Marisol Dizon', 'calls the fraud line'], ['joanne', 'Joanne', 'your supervisor']].forEach(function (c) {
      cast.appendChild(h('figure', {}, [h('img', { src: 'assets/img/ref_' + c[0] + '.jpg', alt: '' }), h('figcaption', {}, [h('b', { text: c[1] }), c[2]])]));
    });
    var setBox = h('details', { class: 'preferences' }, [h('summary', { text: 'Playback and keyboard settings' }), settings()]);
    var startBtn = h('button', { class: 'btn', type: 'button', id: 'btnStart', text: saved && !saved.done ? 'Start again from the beginning' : 'Start the week', on: { click: function () {
      if (saved && saved.idx > 0) {
        startBtn.hidden = true;
        var yes = h('button', { class: 'btn', type: 'button', text: 'Yes, start again', on: { click: function () { begin(false); } } });
        var cancel = h('button', { class: 'btn quiet', type: 'button', text: 'Cancel', on: { click: function () {
          yes.remove(); cancel.remove(); startBtn.hidden = false; startBtn.focus();
        } } });
        row.appendChild(yes); row.appendChild(cancel); cancel.focus();
      } else begin(false);
    } } });
    var row = h('div', { class: 'row' }, [startBtn]);
    if (saved && saved.idx > 0) {
      var res = h('button', { class: 'btn', type: 'button', text: saved.done ? 'Return to the debrief' : 'Pick up where you left off', on: { click: function () { begin(true); } } });
      startBtn.className = 'btn quiet';
      row.insertBefore(res, startBtn);
    }
    var rightCol = h('div', { class: 'start-controls' }, [h('h2', { text: 'Before you start' }), leftCol.querySelector('.warn'),
      storageIssue ? h('p', { class: 'warn', text: storageIssue }) : null, setBox, row,
      h('p', { class: 'note', text: 'Practice scenario. All people and Northgate Community Support are fictional. The host is an AI-generated presenter.' })]);
    body.appendChild(rightCol); body.appendChild(leftCol);
    body.appendChild(h('div', { class: 'people' }, [h('h2', { text: "Who you'll meet" }), cast]));
    s.appendChild(body);
    $('main').inert = document.querySelector('.top').inert = document.querySelector('.skip').inert = true;
  }
  function begin(resume) {
    var saved = load();
    S = resume && saved ? saved : fresh();
    if (!S.effects) S.effects = {};
    if (!resume) { try { localStorage.removeItem(KEY); } catch (e) { } }
    $('startScreen').hidden = true;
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
