/* Homepage entrance. Loaded in <head> so the curtain exists before first paint.
 * The website stays usable without this script, storage or animation support. */
(function () {
  'use strict';
  var root = document.documentElement;
  var motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var key = 'kv-intro-seen-v1';
  var active = false;
  var curtain, replay, timer, frame;
  var locked = [];
  var seen = false;
  try { seen = sessionStorage.getItem(key) === '1'; } catch (e) {}
  var force = new URLSearchParams(location.search).get('intro') === '1';
  var internal = document.referrer.indexOf(location.origin + '/') === 0;
  var eligible = !motion.matches && !location.hash && (force || (!seen && !internal));

  function finish() {
    if (!active) return;
    active = false;
    var restoreFocus = curtain && curtain.contains(document.activeElement);
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    root.classList.remove('kv-intro-active');
    if (curtain) {
      curtain.classList.remove('is-playing');
      curtain.hidden = true;
      curtain.setAttribute('aria-hidden', 'true');
    }
    locked.forEach(function (el) { el.inert = false; });
    locked = [];
    if (restoreFocus) {
      var target = document.getElementById('main');
      if (target) target.focus({ preventScroll: true });
    }
    window.dispatchEvent(new CustomEvent('kelvantis:intro-end'));
  }

  // Independent failsafe: even an interrupted initialization releases the page.
  if (eligible) {
    active = true;
    root.classList.add('kv-intro-active');
    timer = setTimeout(finish, 4000);
  }

  function play(manual) {
    if (!curtain || motion.matches || document.hidden) { finish(); return; }
    // Do not trap visitors if the entrance stylesheet could not load.
    if (getComputedStyle(curtain).getPropertyValue('--intro-ready').trim() !== '1') {
      finish(); return;
    }
    active = true;
    root.classList.add('kv-intro-active');
    if (manual) window.scrollTo({ top: 0, behavior: 'instant' });
    curtain.hidden = false;
    curtain.setAttribute('aria-hidden', 'false');
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el !== curtain && el.tagName !== 'SCRIPT' && !el.inert) {
        el.inert = true;
        locked.push(el);
      }
    });
    // Announce the intro without adding a visible control. Keyboard navigation
    // can immediately return to the website with Escape or Tab.
    curtain.focus({ preventScroll: true });
    clearTimeout(timer);
    timer = setTimeout(finish, 3000);
    try { sessionStorage.setItem(key, '1'); } catch (e) {}
    frame = requestAnimationFrame(function () {
      curtain.classList.add('is-playing');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    curtain = document.getElementById('kv-intro');
    replay = document.querySelector('[data-intro-replay]');
    if (!curtain) { finish(); return; }
    if (replay) {
      replay.hidden = motion.matches;
      replay.addEventListener('click', function () { if (!active) play(true); });
    }
    curtain.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' || event.key === 'Tab') {
        event.preventDefault();
        finish();
      }
    });
    curtain.addEventListener('animationend', function (event) {
      if (event.animationName === 'kv-intro-open-right') finish();
    });
    if (active) play(false);
  });

  motion.addEventListener('change', function () {
    if (motion.matches) finish();
    if (replay) replay.hidden = motion.matches;
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden) finish(); });
  window.addEventListener('pagehide', finish);
  window.addEventListener('pageshow', function (event) { if (event.persisted) finish(); });
})();
