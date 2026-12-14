(function () {
  'use strict';

  var running = null;

  function start(options) {
    if (running) running.close();
    var steps = options.steps;
    var labels = options.labels;
    var previous = document.activeElement;
    var pageTop = window.pageYOffset;
    var siblings = [];
    var target;
    var hidden;
    var index = 0;

    function add(parent, tag, name, text) {
      var el = document.createElement(tag);
      el.className = name;
      if (text != null) el.textContent = text;
      parent.appendChild(el);
      return el;
    }

    function button(name, text, action) {
      var el = add(controls, 'button', 'btn ' + name, text);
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
    var overlay = add(document.body, 'div', 'ct-overlay');
    var spacer = add(document.body, 'div', 'ct-spacer');
    spacer.inert = true;
    var spot = add(overlay, 'div', 'ct-spot');
    spot.setAttribute('aria-hidden', 'true');
    var card = add(overlay, 'div', 'ct-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'ct-title');
    card.setAttribute('aria-describedby', 'ct-text');
    var count = add(card, 'p', 'ct-count');
    var heading = add(card, 'h2', 'ct-heading');
    heading.id = 'ct-title';
    heading.tabIndex = -1;
    var body = add(card, 'p', 'ct-text');
    body.id = 'ct-text';
    var controls = add(card, 'div', 'ct-controls');
    var back = button('quiet ct-back', labels.back, goBack);
    var next = button('ct-next', labels.next, goNext);
    var skip = button('quiet ct-skip', labels.skip, function () { finish(false); });

    function bounds() {
      var rect = target && target.getBoundingClientRect();
      return rect && rect.width && rect.height ? rect : null;
    }

    function position() {
      var rect = bounds();
      var w = overlay.clientWidth;
      var h = overlay.clientHeight;
      var width = card.offsetWidth;
      var height = card.offsetHeight;
      var x = (w - width) / 2;
      var y = (h - height) / 2;
      overlay.classList.toggle('ct-empty', !rect);
      spot.hidden = !rect;
      if (rect) {
        spot.style.left = (rect.left - 8) + 'px';
        spot.style.top = (rect.top - 8) + 'px';
        spot.style.width = (rect.width + 16) + 'px';
        spot.style.height = (rect.height + 16) + 'px';
        if (w < 600) {
          y = h - height - 12;
        } else {
          x = rect.left + (rect.width - width) / 2;
          y = rect.bottom + 24;
          if (y + height > h - 12) y = rect.top - height - 24;
        }
      }
      card.style.left = Math.max(12, Math.min(x, w - width - 12)) + 'px';
      card.style.top = Math.max(12, Math.min(y, h - height - 12)) + 'px';
    }

    function restoreTarget() {
      if (target && hidden !== null) target.setAttribute('hidden', hidden);
    }

    function reveal() {
      spacer.style.top = '';
      if (bounds()) {
        target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        if (overlay.clientWidth < 600) {
          var bottom = target.getBoundingClientRect().bottom + card.offsetHeight + 36;
          if (bottom > overlay.clientHeight) {
            // Even the last control on a short page needs room above the card.
            spacer.style.top = (window.pageYOffset + bottom) + 'px';
            window.scrollBy(0, bottom - overlay.clientHeight);
          }
        }
      }
      position();
    }

    function show(i) {
      restoreTarget();
      index = i;
      var step = steps[index];
      target = document.querySelector(step.target);
      hidden = target && target.getAttribute('hidden');
      if (hidden !== null) target.removeAttribute('hidden');
      count.textContent = (index + 1) + ' of ' + steps.length;
      heading.textContent = step.title;
      body.textContent = step.text;
      back.hidden = index === 0;
      next.textContent = index === steps.length - 1 ? labels.done : labels.next;
      card.scrollTop = 0;
      reveal();
      if (document.activeElement === heading) heading.blur();
      heading.focus({ preventScroll: true });
    }

    function goBack() {
      if (index > 0) show(index - 1);
    }

    function goNext() {
      if (index === steps.length - 1) finish(true);
      else show(index + 1);
    }

    function keydown(event) {
      if (overlay.inert) return;
      var key = event.key;
      var arrow = key === 'ArrowLeft' || key === 'ArrowRight';
      if (arrow && (event.target.isContentEditable ||
          /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))) return;
      if (!arrow && key !== 'Tab' && key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      if (key === 'Escape') finish(false);
      else if (key === 'ArrowLeft') goBack();
      else if (key === 'ArrowRight') goNext();
      else {
        var buttons = back.hidden ? [next, skip] : [back, next, skip];
        var i = buttons.indexOf(document.activeElement);
        if (i < 0 && event.shiftKey) i = 0;
        buttons[(i + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
      }
    }

    function close() {
      if (!running || running.close !== close) return;
      running = null;
      window.removeEventListener('keydown', keydown, true);
      window.removeEventListener('resize', reveal);
      window.removeEventListener('scroll', position, true);
      restoreTarget();
      spacer.remove();
      overlay.remove();
      siblings.forEach(function (el) { el.inert = false; });
      window.scrollTo(0, pageTop);
      if (previous && previous.isConnected) previous.focus({ preventScroll: true });
    }

    function finish(finished) {
      close();
      options.onDone(finished);
    }

    running = { close: close };
    window.addEventListener('keydown', keydown, true);
    window.addEventListener('resize', reveal);
    window.addEventListener('scroll', position, true);
    if (steps.length) show(0);
    else finish(true);
  }

  window.CapTour = {
    start: start,
    active: function () { return !!running; }
  };
}());
