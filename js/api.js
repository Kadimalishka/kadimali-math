/*
 * Единый модуль доступа к данным сайта репетитора.
 * На этапе 1: const MOCK = true — данные берутся из /mock/tutor.json,
 * заявка сохраняется локально в sessionStorage и формирует готовую кнопку отправки в Telegram.
 * На этапе 2 меняется одна константа: const MOCK = false.
 */
(function () {
  'use strict';

  const MOCK = true;
  const LEADS_SESSION_KEY = 'km_mock_leads_v1';
  let cachedTutor = null;

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeImgUrl(url) {
    const s = String(url || '').trim();
    if (s.startsWith('assets/') || s.startsWith('assets/') || s.startsWith('./assets/') || s.startsWith('/uploads/')) {
      return s;
    }
    return '';
  }

  function formatPrice(num) {
    const n = Math.round(Number(num) || 0);
    return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') + '\u00A0₽';
  }

  function buildTelegramPrefillUrl(handleUrl, lead) {
    const base = handleUrl || 'https://t.me/Kadimalishka';
    const lines = [
      'Здравствуйте! Хочу записаться на бесплатное пробное занятие по математике.',
      'Имя: ' + lead.name,
      'Контакт: ' + lead.contact,
      'Класс: ' + lead.grade,
      'Цель: ' + lead.goal
    ];
    if (lead.comment) lines.push('Комментарий: ' + lead.comment);
    return base + '?text=' + encodeURIComponent(lines.join('\n'));
  }

  async function api(path, options) {
    const opts = options || {};
    const method = (opts.method || 'GET').toUpperCase();
    const cleanPath = path.split('?')[0];

    if (!MOCK) {
      const res = await fetch(path, opts);
      const data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data.error || ('Ошибка запроса ' + res.status));
      return data;
    }

    if (cleanPath === '/api/tutor' && method === 'GET') {
      if (!cachedTutor) {
        const res = await fetch('mock/tutor.json?v=7');
        if (!res.ok) throw new Error('Не удалось загрузить данные сайта');
        cachedTutor = await res.json();
      }
      return JSON.parse(JSON.stringify(cachedTutor));
    }

    if (cleanPath === '/api/leads' && method === 'POST') {
      const body = typeof opts.body === 'string' ? JSON.parse(opts.body) : (opts.body || {});
      const leadId = 'KM-2026-' + String(Math.floor(1000 + Math.random() * 9000));
      const record = {
        lead_id: leadId,
        created_at: new Date().toISOString(),
        name: String(body.name || '').trim(),
        contact: String(body.contact || '').trim(),
        grade: String(body.grade || '').trim(),
        goal: String(body.goal || '').trim(),
        comment: String(body.comment || '').trim(),
        data_consent: Boolean(body.data_consent),
        offer_accepted: Boolean(body.offer_accepted),
        consent_version: body.consent_version || 'draft',
        privacy_version: body.privacy_version || 'draft',
        offer_version: body.offer_version || 'draft'
      };
      try {
        const prev = JSON.parse(sessionStorage.getItem(LEADS_SESSION_KEY) || '[]');
        prev.unshift(record);
        sessionStorage.setItem(LEADS_SESSION_KEY, JSON.stringify(prev.slice(0, 20)));
      } catch (e) { /* ignore */ }

      const tutorData = cachedTutor || await api('/api/tutor');
      return {
        success: true,
        lead_id: leadId,
        mock: true,
        telegram_url: buildTelegramPrefillUrl(tutorData.tutor && tutorData.tutor.telegram_url, record)
      };
    }

    throw new Error('Неизвестный маршрут: ' + method + ' ' + path);
  }

  window.KM = {
    MOCK: MOCK,
    api: api,
    esc: esc,
    safeImgUrl: safeImgUrl,
    formatPrice: formatPrice
  };
})();
