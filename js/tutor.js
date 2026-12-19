/*
 * Логика личного сайта репетитора по математике:
 * - интерактивный конструктор маршрута подготовки по 6 классам (включая 10 класс)
 * - галерея авторских рабочих листов ОГЭ с просмотром в lightbox
 * - карточка пройденных курсов квалификации
 * - предзаполнение формы по клику на тариф или маршрут
 * - эксклюзивный FAQ-аккордеон
 * - полная валидация формы с двумя отдельными согласиями и кнопкой отправки в Telegram
 */
(function () {
  'use strict';

  let siteData = null;
  let activeRouteId = 'g9-oge';
  let activeSheetIndex = 0;

  function formatTutorPrice(price, prefix) {
    const base = window.KM.formatPrice(price);
    return prefix ? prefix + ' ' + base : base;
  }

  function prefillAndScrollToLead(gradeVal, goalVal) {
    const gradeSel = document.getElementById('lead-grade');
    const goalSel = document.getElementById('lead-goal');
    if (gradeSel && gradeVal) gradeSel.value = gradeVal;
    if (goalSel && goalVal) goalSel.value = goalVal;
    const leadSec = document.getElementById('lead');
    if (leadSec) {
      leadSec.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    const nameInput = document.getElementById('lead-name');
    if (nameInput) {
      setTimeout(function () { nameInput.focus(); }, 350);
    }
  }

  function renderRouteBuilder() {
    const tabsRoot = document.getElementById('route-tabs');
    const panelRoot = document.getElementById('route-panel');
    if (!tabsRoot || !panelRoot || !siteData) return;

    const esc = window.KM.esc;
    const routes = siteData.routes || [];
    const current = routes.find(function (r) { return r.id === activeRouteId; }) || routes[0];
    if (!current) return;

    tabsRoot.innerHTML = routes.map(function (r) {
      const sel = r.id === current.id;
      return '<button type="button" class="route-tab" role="tab" aria-selected="' + (sel ? 'true' : 'false') + '" data-route-id="' + esc(r.id) + '">' + esc(r.tab) + '</button>';
    }).join('');

    panelRoot.innerHTML =
      '<div>' +
        '<h3 class="route-panel__title">' + esc(current.title) + '</h3>' +
        '<p class="route-panel__summary">' + esc(current.summary) + '</p>' +
        '<ul class="check-list">' +
          current.plan.map(function (item) {
            return '<li><svg class="icon" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-check"></use></svg><span>' + esc(item) + '</span></li>';
          }).join('') +
        '</ul>' +
      '</div>' +
      '<aside class="route-sidebar">' +
        '<div>' +
          '<span class="section-kicker section-kicker--blue" style="margin-bottom:6px;display:block">Стоимость · ' + esc(current.tab) + '</span>' +
          '<div class="route-price">' + esc(formatTutorPrice(current.price, current.price_prefix)) + ' <small>/ ' + current.duration + ' мин</small></div>' +
        '</div>' +
        '<div class="route-diag-box"><strong>Бесплатное пробное · 60 мин:</strong><br>' + esc(current.diagnostic) + '</div>' +
        '<button type="button" class="btn btn-primary" data-prefill-grade="' + esc(current.grade_value) + '" data-prefill-goal="' + esc(current.goal_value) + '">Записаться на диагностику</button>' +
      '</aside>';

    tabsRoot.querySelectorAll('[data-route-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeRouteId = btn.dataset.routeId;
        renderRouteBuilder();
      });
    });
  }

  function renderSteps() {
    const root = document.getElementById('steps-grid');
    if (!root || !siteData) return;
    const esc = window.KM.esc;
    root.innerHTML = (siteData.steps || []).map(function (s) {
      return (
        '<li class="step-node">' +
          '<span class="step-node__badge" aria-hidden="true">' + esc(s.num) + '</span>' +
          '<div class="step-node__body">' +
            '<h3 class="step-node__title">' + esc(s.title) + '</h3>' +
            '<p class="step-node__text">' + esc(s.text) + '</p>' +
          '</div>' +
        '</li>'
      );
    }).join('');
  }

  function renderWorksheets() {
    const root = document.getElementById('worksheets-grid');
    const dialog = document.getElementById('sheet-lightbox');
    if (!root || !siteData) return;

    const esc = window.KM.esc;
    const sheets = siteData.worksheets || [];
    root.innerHTML = sheets.map(function (sheet, idx) {
      const safeSrc = window.KM.safeImgUrl(sheet.image);
      return (
        '<article class="worksheet-card">' +
          '<button type="button" class="worksheet-thumb" data-sheet-index="' + idx + '" aria-label="Открыть ' + esc(sheet.page) + ' крупнее">' +
            '<img src="' + esc(safeSrc) + '" alt="' + esc(sheet.alt) + '" loading="lazy">' +
            '<span class="worksheet-thumb__zoom"><svg class="icon" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-zoom"></use></svg>Увеличить</span>' +
          '</button>' +
          '<div class="worksheet-body">' +
            '<span class="worksheet-page">' + esc(sheet.page) + '</span>' +
            '<h3 class="worksheet-title">' + esc(sheet.title) + '</h3>' +
            '<p class="worksheet-desc">' + esc(sheet.desc) + '</p>' +
          '</div>' +
        '</article>'
      );
    }).join('');

    if (!dialog || !sheets.length) return;

    const lbPage = document.getElementById('lb-page');
    const lbTitle = document.getElementById('lb-title');
    const lbImg = document.getElementById('lb-img');
    const lbPrev = document.getElementById('lb-prev');
    const lbNext = document.getElementById('lb-next');
    const lbClose = document.getElementById('lb-close');

    function syncLightbox(idx) {
      activeSheetIndex = (idx + sheets.length) % sheets.length;
      const item = sheets[activeSheetIndex];
      if (lbPage) lbPage.textContent = item.page;
      if (lbTitle) lbTitle.textContent = item.title;
      if (lbImg) {
        lbImg.src = window.KM.safeImgUrl(item.image);
        lbImg.alt = item.alt;
      }
    }

    root.querySelectorAll('[data-sheet-index]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        syncLightbox(Number(btn.dataset.sheetIndex) || 0);
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
      });
    });

    if (lbPrev) lbPrev.addEventListener('click', function () { syncLightbox(activeSheetIndex - 1); });
    if (lbNext) lbNext.addEventListener('click', function () { syncLightbox(activeSheetIndex + 1); });
    if (lbClose) lbClose.addEventListener('click', function () { dialog.close(); });
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) dialog.close();
    });
  }

  function renderCredentials() {
    const root = document.getElementById('about-credentials');
    if (!root || !siteData) return;
    const esc = window.KM.esc;
    root.innerHTML = (siteData.credentials || []).map(function (line) {
      return (
        '<li>' +
          '<span class="about-list__dot" aria-hidden="true"><svg class="icon"><use href="assets/icons/sprite.svg#icon-check"></use></svg></span>' +
          '<span>' + esc(line) + '</span>' +
        '</li>'
      );
    }).join('');
  }

  function renderCourses() {
    const root = document.getElementById('courses-list');
    if (!root || !siteData) return;
    const esc = window.KM.esc;
    root.innerHTML = (siteData.courses || []).map(function (c) {
      return (
        '<li class="course-row">' +
          '<div class="course-row__org">' +
            '<strong>' + esc(c.org) + '</strong>' +
            '<span>' + esc(c.meta) + '</span>' +
          '</div>' +
          '<div class="course-row__title">' + esc(c.title) + '</div>' +
        '</li>'
      );
    }).join('');
  }

  function renderPricing() {
    const root = document.getElementById('pricing-grid');
    if (!root || !siteData) return;
    const esc = window.KM.esc;

    root.innerHTML = (siteData.pricing || []).map(function (plan) {
      return (
        '<article class="price-card' + (plan.featured ? ' price-card--featured' : '') + '">' +
          '<span class="price-card__badge">' + esc(plan.badge) + '</span>' +
          '<h3 class="price-card__title">' + esc(plan.title) + '</h3>' +
          '<div class="price-card__amount">' +
            '<span class="price-card__num">' + esc(formatTutorPrice(plan.price, plan.price_prefix)) + '</span>' +
            '<span class="price-card__unit">/ ' + esc(plan.unit) + '</span>' +
          '</div>' +
          '<ul class="check-list">' +
            plan.features.map(function (f) {
              return '<li><svg class="icon" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-check"></use></svg><span>' + esc(f) + '</span></li>';
            }).join('') +
          '</ul>' +
          '<div class="price-card__cta">' +
            '<button type="button" class="btn ' + (plan.featured ? 'btn-orange' : 'btn-primary') + '" style="width:100%" data-prefill-grade="' + esc(plan.prefill_grade) + '" data-prefill-goal="' + esc(plan.prefill_goal) + '">Записаться на пробный урок</button>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function renderReviews() {
    const root = document.getElementById('reviews-list');
    if (!root || !siteData) return;
    const esc = window.KM.esc;
    const stars = Array(5).fill('<svg class="icon" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-star"></use></svg>').join('');

    root.innerHTML = (siteData.reviews || []).map(function (r) {
      return (
        '<article class="review-card">' +
          '<div class="stars-row" aria-label="Оценка ' + r.rating + ' из 5">' + stars + '</div>' +
          '<blockquote class="review-card__quote">«' + esc(r.text) + '»</blockquote>' +
          '<div class="review-card__foot">' +
            '<div>' +
              '<strong>' + esc(r.author) + '</strong>' +
              '<div style="font-size:13px;color:var(--text-muted)">' + esc(r.meta) + '</div>' +
            '</div>' +
            '<span class="verified-pill"><svg class="icon" style="width:15px;height:15px" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-shield"></use></svg>' + esc(r.source) + '</span>' +
          '</div>' +
        '</article>'
      );
    }).join('');
  }

  function renderFaq() {
    const root = document.getElementById('faq-list');
    if (!root || !siteData) return;
    const esc = window.KM.esc;
    root.innerHTML = (siteData.faq || []).map(function (item, idx) {
      const open = idx === 0;
      const num = String(idx + 1).padStart(2, '0');
      return (
        '<div class="faq-item">' +
          '<button type="button" class="faq-btn" aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="faq-ans-' + idx + '" data-faq-toggle="' + idx + '">' +
            '<span class="faq-btn__left"><span class="faq-btn__num">' + num + '</span><span>' + esc(item.q) + '</span></span>' +
            '<svg class="icon" aria-hidden="true"><use href="assets/icons/sprite.svg#icon-plus"></use></svg>' +
          '</button>' +
          '<div class="faq-answer" id="faq-ans-' + idx + '"' + (open ? '' : ' hidden') + '>' + esc(item.a) + '</div>' +
        '</div>'
      );
    }).join('');

    root.querySelectorAll('[data-faq-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const isOpen = btn.getAttribute('aria-expanded') === 'true';
        root.querySelectorAll('[data-faq-toggle]').forEach(function (other) {
          other.setAttribute('aria-expanded', 'false');
          const panel = document.getElementById(other.getAttribute('aria-controls'));
          if (panel) panel.hidden = true;
        });
        if (!isOpen) {
          btn.setAttribute('aria-expanded', 'true');
          const target = document.getElementById(btn.getAttribute('aria-controls'));
          if (target) target.hidden = false;
        }
      });
    });
  }

  function applyPortraits() {
    if (!siteData || !siteData.tutor) return;
    const heroPhoto = window.KM.safeImgUrl(siteData.tutor.hero_photo || siteData.tutor.avatar_url);
    const aboutPhoto = window.KM.safeImgUrl(siteData.tutor.about_photo || siteData.tutor.avatar_url);
    const heroImg = document.getElementById('hero-visual-img');
    const aboutImg = document.getElementById('about-visual-img');
    if (heroImg && heroPhoto) {
      heroImg.src = heroPhoto;
      heroImg.alt = 'Кадимали Ширинбеков — репетитор по математике';
    }
    if (aboutImg && aboutPhoto) {
      aboutImg.src = aboutPhoto;
      aboutImg.alt = 'Кадимали Ширинбеков — частный преподаватель математики';
    }
  }

  function initLeadForm() {
    const form = document.getElementById('lead-form');
    const card = document.getElementById('lead-card');
    if (!form || !card) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      form.querySelectorAll('.field-error').forEach(function (el) { el.textContent = ''; });
      form.querySelectorAll('.is-invalid').forEach(function (el) { el.classList.remove('is-invalid'); });

      const errors = [];
      function fail(id, msg) {
        const err = form.querySelector('[data-error-for="' + id + '"]');
        if (err) err.textContent = msg;
        const inp = form.querySelector('#' + id);
        if (inp) inp.classList.add('is-invalid');
        errors.push({ el: inp, msg: msg });
      }

      const name = form.querySelector('#lead-name').value.trim();
      const contact = form.querySelector('#lead-contact').value.trim();
      const grade = form.querySelector('#lead-grade').value;
      const goal = form.querySelector('#lead-goal').value;
      const comment = form.querySelector('#lead-comment').value.trim();
      const consentOk = form.querySelector('#lead-consent').checked;
      const offerOk = form.querySelector('#lead-offer').checked;

      if (name.length < 2) fail('lead-name', 'Введите имя (минимум 2 символа).');
      const digits = contact.replace(/\D/g, '').length;
      const isTg = /^@?[a-zA-Z0-9_]{4,}$/.test(contact);
      if (digits < 10 && !isTg) {
        fail('lead-contact', 'Укажите телефон (от 10 цифр) или ник в Telegram (например @username).');
      }
      if (!consentOk) fail('lead-consent', 'Нужно согласие на обработку персональных данных.');
      if (!offerOk) fail('lead-offer', 'Нужно подтвердить ознакомление с условиями занятий.');

      const live = form.querySelector('#lead-live');
      if (errors.length) {
        if (live) live.textContent = 'Проверьте форму: ' + errors[0].msg;
        if (errors[0].el) errors[0].el.focus();
        return;
      }

      const legalVer = form.getAttribute('data-legal-version') || 'draft';
      try {
        const res = await window.KM.api('/api/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name,
            contact: contact,
            grade: grade,
            goal: goal,
            comment: comment,
            data_consent: true,
            offer_accepted: true,
            consent_version: legalVer,
            privacy_version: legalVer,
            offer_version: legalVer
          })
        });

        const esc = window.KM.esc;
        card.innerHTML =
          '<div class="lead-success" role="status" aria-live="polite">' +
            '<span class="verified-pill"><svg class="icon" style="width:15px;height:15px"><use href="assets/icons/sprite.svg#icon-check"></use></svg>Заявка готова · ' + esc(res.lead_id) + '</span>' +
            '<h3 style="font-family:var(--font-serif);font-size:32px;margin:0">Спасибо, ' + esc(name) + '!</h3>' +
            '<p style="margin:0;color:var(--text-muted)">Текст заявки уже собран — нажмите кнопку ниже, чтобы отправить её в Telegram <strong>@Kadimalishka</strong> и сразу согласовать время бесплатного пробного урока (' + esc(grade) + ', ' + esc(goal) + ').</p>' +
            '<div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:6px">' +
              '<a class="btn btn-primary" href="' + esc(res.telegram_url) + '" target="_blank" rel="noopener"><svg class="icon"><use href="assets/icons/sprite.svg#icon-telegram"></use></svg><span>Отправить в Telegram @Kadimalishka</span></a>' +
              '<button type="button" class="btn btn-secondary" id="lead-again">Заполнить ещё раз</button>' +
            '</div>' +
          '</div>';

        const again = document.getElementById('lead-again');
        if (again) again.addEventListener('click', function () { window.location.reload(); });
      } catch (err) {
        if (live) live.textContent = err.message || 'Не удалось обработать заявку.';
      }
    });
  }

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-prefill-grade]');
    if (!btn) return;
    e.preventDefault();
    prefillAndScrollToLead(btn.dataset.prefillGrade, btn.dataset.prefillGoal);
  });

  document.addEventListener('DOMContentLoaded', async function () {
    if (!document.getElementById('tutor-home')) return;
    try {
      siteData = await window.KM.api('/api/tutor');
      applyPortraits();
      renderRouteBuilder();
      renderSteps();
      renderWorksheets();
      renderCredentials();
      renderCourses();
      renderPricing();
      renderReviews();
      renderFaq();
    } catch (err) {
      console.error(err);
    }
    initLeadForm();
  });
})();
