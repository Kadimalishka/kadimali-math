/*
 * Общая логика: переключатель светлой/тёмной темы, мобильное меню,
 * плавное появление секций, кнопка «Наверх» и автоскрытие нижнего дока у подвала.
 */
(function () {
  'use strict';

  document.documentElement.classList.add('js-ready');
  const THEME_KEY = 'km_theme_v2';

  function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      const tip = isDark ? 'Включить светлую тему' : 'Включить тёмную тему';
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      btn.setAttribute('aria-label', tip);
      btn.setAttribute('title', tip);
      const lbl = btn.querySelector('.theme-toggle__text');
      if (lbl) lbl.textContent = isDark ? 'Светлая тема' : 'Тёмная тема';
    });
  }

  function initThemeToggle() {
    let saved = 'dark';
    try {
      const stored = localStorage.getItem(THEME_KEY);
      if (stored === 'dark' || stored === 'light') {
        saved = stored;
      }
    } catch (e) { /* ignore */ }

    applyTheme(saved);

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
      });
    });
  }

  function initMobileMenu() {
    const burger = document.querySelector('[data-burger]');
    const drawer = document.getElementById('mobile-drawer');
    if (!burger || !drawer) return;

    const closeBtn = drawer.querySelector('[data-drawer-close]');
    let lastFocus = null;

    function open() {
      lastFocus = document.activeElement;
      drawer.hidden = false;
      burger.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      drawer.hidden = true;
      burger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }

    burger.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
    drawer.addEventListener('click', function (e) { if (e.target === drawer) close(); });
    drawer.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', close); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !drawer.hidden) close();
    });
  }

  function initReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -20px 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  function initDockAndBackToTop() {
    const dock = document.getElementById('contact-dock');
    const topBtn = document.getElementById('back-to-top');

    if (topBtn) {
      function syncTopBtn() {
        topBtn.hidden = window.scrollY < 360;
      }
      topBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      });
      window.addEventListener('scroll', syncTopBtn, { passive: true });
      syncTopBtn();
    }

    if (dock && 'IntersectionObserver' in window) {
      const footerTarget = document.querySelector('.footer-bottom, .binc-made-row, footer');
      if (footerTarget) {
        const io = new IntersectionObserver(function (entries) {
          const vis = entries.some(function (en) { return en.isIntersecting; });
          dock.classList.toggle('is-hidden-by-footer', vis);
        }, { threshold: 0.05 });
        io.observe(footerTarget);
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initThemeToggle();
    initMobileMenu();
    initReveal();
    initDockAndBackToTop();
  });
})();
