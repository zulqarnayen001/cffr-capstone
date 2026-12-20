(function () {
  'use strict';

  var current;

  function open(options) {
    if (current) current.close();
    var previous = document.activeElement;
    var labels = options.labels;
    var rows = [];
    var tries = 0;
    var locked = false;
    var closed = false;
    var drag = null;
    var frame;
    var siblings = [];

    function add(parent, tag, name, text) {
      var el = document.createElement(tag);
      el.className = name;
      if (text != null) el.textContent = text;
      parent.appendChild(el);
      return el;
    }

    function button(parent, name, text, action) {
      var el = add(parent, 'button', 'btn ' + name, text);
      el.type = 'button';
      el.addEventListener('click', action);
      return el;
    }

    Array.prototype.forEach.call(document.body.children, function (el) {
      if (!el.inert) {
        siblings.push(el);
        el.inert = true;
      }
    });
    var overlay = add(document.body, 'div', 'cs-overlay');
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'cs-title');
    var column = add(overlay, 'div', 'cs-column');
    if (options.note) add(column, 'p', 'cs-note', options.note);
    var heading = add(column, 'h2', 'cs-heading', options.title);
    heading.id = 'cs-title';
    heading.tabIndex = -1;
    add(column, 'p', 'cs-intro', options.intro);
    var list = add(column, 'ol', 'cs-list');
    list.setAttribute('role', 'list');
    var live = add(column, 'div', 'cs-live');
    live.setAttribute('aria-live', 'polite');
    live.setAttribute('aria-atomic', 'true');

    options.items.forEach(function (item) {
      var card = add(list, 'li', 'cs-card');
      var grip = add(card, 'span', 'cs-grip');
      grip.setAttribute('aria-hidden', 'true');
      var number = add(card, 'span', 'cs-number');
      var copy = add(card, 'div', 'cs-copy');
      add(copy, 'span', 'cs-label', item.label);
      var tag = add(copy, 'span', 'cs-tag', 'In the right place');
      tag.hidden = true;
      var controls = add(card, 'div', 'cs-controls');
      var up = button(controls, 'quiet cs-move', labels.up, function () { move(row, -1); });
      var down = button(controls, 'quiet cs-move', labels.down, function () { move(row, 1); });
      up.setAttribute('aria-label', labels.up + ', ' + item.label);
      down.setAttribute('aria-label', labels.down + ', ' + item.label);
      var row = { item: item, card: card, number: number, tag: tag, up: up, down: down };
      rows.push(row);
      card.addEventListener('pointerdown', function (event) { begin(event, row); });
    });
    update();

    var feedback = add(column, 'div', 'cs-feedback');
    feedback.tabIndex = -1;
    feedback.hidden = true;
    var actions = add(column, 'div', 'cs-actions');
    var checkButton = button(actions, 'cs-check', labels.check, check);
    var cont = button(actions, 'cs-continue', labels.cont, function () {
      if (!locked || closed) return;
      close();
      options.onDone({ firstTryCorrect: tries === 1, tries: tries });
    });
    cont.hidden = true;
    var skip = button(actions, 'quiet cs-skip', labels.skip, function () {
      if (closed) return;
      close();
      options.onSkip();
    });

    function update() {
      rows.forEach(function (row, i) {
        row.number.textContent = i + 1;
        row.up.disabled = i === 0 || locked;
        row.down.disabled = i === rows.length - 1 || locked;
        row.tag.hidden = true;
      });
    }

    function place(row, index) {
      var from = rows.indexOf(row);
      if (from === index) return;
      rows.splice(from, 1);
      rows.splice(index, 0, row);
      list.insertBefore(row.card, rows[index + 1] ? rows[index + 1].card : null);
      feedback.hidden = true;
      update();
      live.textContent = row.item.label + ', now ' + (index + 1) + ' of ' + rows.length + '.';
    }

    function move(row, delta) {
      if (drag || locked) return;
      var index = rows.indexOf(row) + delta;
      if (index < 0 || index >= rows.length) return;
      place(row, index);
      var next = delta < 0 ? row.up : row.down;
      if (next.disabled) next = delta < 0 ? row.down : row.up;
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
    }

    function correct(row, i) {
      return row.item.id === options.answer[i];
    }

    function check() {
      if (drag || locked) return;
      tries++;
      locked = rows.every(correct);
      if (locked) {
        update();
        list.classList.add('cs-locked');
        checkButton.hidden = true;
        skip.hidden = true;
        cont.hidden = false;
        feedback.classList.add('cs-success');
        feedback.textContent = "That's right. " + options.doneText;
      } else {
        rows.forEach(function (row, i) { row.tag.hidden = !correct(row, i); });
        feedback.textContent = options.retryText;
      }
      feedback.hidden = false;
      feedback.focus({ preventScroll: true });
      feedback.scrollIntoView({ block: 'nearest' });
    }

    function begin(event, row) {
      if (locked || drag || event.button !== 0 || event.target.closest('.cs-controls')) return;
      event.preventDefault();
      var rect = row.card.getBoundingClientRect();
      drag = {
        row: row, id: event.pointerId, x: event.clientX, y: event.clientY,
        dx: event.clientX - rect.left, dy: event.clientY - rect.top,
        width: rect.width, height: rect.height, index: rows.indexOf(row)
      };
      // Keep capture on a node that stays in place during reordering.
      if (event.isTrusted) list.setPointerCapture(event.pointerId);
    }

    function track(event) {
      if (!drag || event.pointerId !== drag.id) return;
      if (!drag.gap) {
        if (Math.abs(event.clientY - drag.y) + Math.abs(event.clientX - drag.x) < 4) return;
        var card = drag.row.card;
        drag.gap = document.createElement('li');
        drag.gap.className = 'cs-gap';
        drag.gap.setAttribute('aria-hidden', 'true');
        drag.gap.style.height = drag.height + 'px';
        list.insertBefore(drag.gap, card);
        card.classList.remove('cs-settle');
        card.classList.add('cs-lift');
        card.style.width = drag.width + 'px';
        frame = window.requestAnimationFrame(scroll);
      }
      drag.x = event.clientX;
      drag.y = event.clientY;
      position();
    }

    function position() {
      var card = drag.row.card;
      card.style.left = (drag.x - drag.dx) + 'px';
      card.style.top = (drag.y - drag.dy) + 'px';
      var centre = drag.y - drag.dy + drag.height / 2;
      var index = 0;
      var before = null;
      for (var i = 0; i < rows.length; i++) {
        if (rows[i] === drag.row) continue;
        var rect = rows[i].card.getBoundingClientRect();
        // Leave a margin either side of the midpoint so the gap stays put on a centre drop.
        var offset = Math.min(rect.height, drag.height) / 4;
        var boundary = rect.top + rect.height / 2 + (index < drag.index ? offset : -offset);
        if (centre < boundary) {
          before = rows[i].card;
          break;
        }
        index++;
      }
      if (index !== drag.index) {
        drag.index = index;
        list.insertBefore(drag.gap, before);
      }
    }

    function scroll() {
      var edge = Math.min(72, overlay.clientHeight / 4);
      var speed = Math.max(0, drag.y + edge - overlay.clientHeight) - Math.max(0, edge - drag.y);
      if (speed) {
        overlay.scrollTop += Math.max(-18, Math.min(18, speed / 4));
        position();
      }
      frame = window.requestAnimationFrame(scroll);
    }

    function finish(event) {
      if (!drag || (event && event.pointerId !== drag.id)) return;
      var state = drag;
      drag = null;
      window.cancelAnimationFrame(frame);
      if (list.hasPointerCapture(state.id)) list.releasePointerCapture(state.id);
      if (!state.gap) return;
      var card = state.row.card;
      var start = card.getBoundingClientRect();
      state.gap.remove();
      card.classList.remove('cs-lift');
      card.style.width = card.style.left = card.style.top = '';
      if (!event || event.type !== 'pointerup') return;
      place(state.row, state.index);
      var end = card.getBoundingClientRect();
      card.style.transform = 'translate(' + (start.left - end.left) + 'px,' + (start.top - end.top) + 'px)';
      card.getBoundingClientRect();
      card.classList.add('cs-settle');
      card.style.transform = '';
    }

    function cancel() { finish(null); }

    function keydown(event) {
      if (overlay.inert) return;
      if (event.key === 'Escape' && drag) { cancel(); event.preventDefault(); return; }
      if (event.key === 'Escape' || event.key === 'Tab') {
        event.preventDefault();
        event.stopPropagation();
      }
      if (event.key !== 'Tab' || drag) return;
      var buttons = overlay.querySelectorAll('button:not([disabled]):not([hidden])');
      var i = Array.prototype.indexOf.call(buttons, document.activeElement);
      if (i < 0 && document.activeElement === feedback) {
        i = Array.prototype.indexOf.call(buttons, locked ? cont : checkButton);
        if (!event.shiftKey) i--;
      } else if (i < 0 && event.shiftKey) i = 0;
      buttons[(i + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
    }

    function close() {
      if (closed) return;
      closed = true;
      cancel();
      window.removeEventListener('keydown', keydown, true);
      window.removeEventListener('pointermove', track);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      window.removeEventListener('blur', cancel);
      overlay.remove();
      siblings.forEach(function (el) { el.inert = false; });
      current = null;
      if (previous && previous.isConnected) previous.focus({ preventScroll: true });
    }

    list.addEventListener('lostpointercapture', finish);
    list.addEventListener('touchmove', function (event) {
      if (drag && event.cancelable) event.preventDefault();
    }, { passive: false });
    window.addEventListener('pointermove', track);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    window.addEventListener('blur', cancel);
    window.addEventListener('keydown', keydown, true);
    current = { close: close };
    heading.focus({ preventScroll: true });
    return current;
  }

  window.CapSort = { open: open };
}());
