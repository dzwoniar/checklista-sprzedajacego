/* =========================================================
   Landing lead magnet: formularze + popup exit-intent
   ========================================================= */
var CONFIG = {
  // Adres, pod który formularz wysyła JSON (POST). Pusty = tryb demo (bez wysyłki).
  // Np. webhook Make/Zapier/n8n albo endpoint narzędzia mailingowego (MailerLite, GetResponse...).
  endpoint: '',
  thankYou: 'dziekujemy.html',      // na serwerze z czystymi URL-ami: '/dziekujemy'
  contactEmail: '[kontakt@twojadomena.pl]',
  popup: {
    armAfterMs: 8000,               // popup nigdy przy wejściu: najwcześniej po 8 s
    mobileFallbackMs: 45000,        // telefon: awaryjnie po 45 s
    cookieDays: 14                  // po zamknięciu nie pokazuj przez 14 dni
  },
  consentText: 'Akceptuję politykę prywatności i chcę otrzymać checklistę na podany e-mail.',
  marketingText: 'Chcę też dostawać e-mailem porady o sprzedaży mieszkania (maks. 2 w miesiącu).'
};

window.dataLayer = window.dataLayer || [];
function track(event, params) {
  var data = { event: event };
  for (var k in params) data[k] = params[k];
  window.dataLayer.push(data);
}

/* ---------- Walidacja e-maila ---------- */
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var TYPOS = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.pl': 'gmail.com',
  'gmal.com': 'gmail.com', 'gnail.com': 'gmail.com', 'wp.com': 'wp.pl', 'o2.com': 'o2.pl',
  'onet.com': 'onet.pl', 'interia.com': 'interia.pl', 'intreia.pl': 'interia.pl', 'otlook.com': 'outlook.com',
  'hotmial.com': 'hotmail.com'
};
function checkEmail(value) {
  var v = value.trim();
  if (!v) return { ok: false, msg: 'Wpisz adres e-mail, na który wyślemy checklistę.' };
  if (v.indexOf('@') === -1) return { ok: false, msg: 'W adresie brakuje znaku @.' };
  if (!EMAIL_RE.test(v)) return { ok: false, msg: 'Sprawdź adres, np. anna.kowalska@gmail.com' };
  var domain = v.split('@')[1].toLowerCase();
  if (TYPOS[domain]) return { ok: true, hint: 'Czy chodziło o ' + v.split('@')[0] + '@' + TYPOS[domain] + '?' };
  return { ok: true };
}

function showEmailState(input, force) {
  var msg = document.getElementById(input.getAttribute('aria-describedby'));
  var touched = input.dataset.touched === '1';
  var r = checkEmail(input.value);
  if (!touched && !force) return r;
  if (r.ok) {
    input.removeAttribute('aria-invalid');
    input.classList.add('valid');
    msg.textContent = r.hint || '';
    msg.className = 'msg' + (r.hint ? '' : ' ok');
  } else {
    input.setAttribute('aria-invalid', 'true');
    input.classList.remove('valid');
    msg.textContent = r.msg;
    msg.className = 'msg';
  }
  return r;
}

/* ---------- Formularze ---------- */
function initForm(form) {
  var input = form.querySelector('input[type=email]');
  var privacy = form.querySelector('input[name=privacy]');
  var btn = form.querySelector('button[type=submit]');
  var errBox = form.querySelector('.form-error');
  var started = false;

  input.addEventListener('input', function () {
    if (!started) { started = true; track('lead_form_start', { form_source: form.dataset.source }); }
    showEmailState(input);
  });
  input.addEventListener('blur', function () {
    if (input.value.trim()) { input.dataset.touched = '1'; showEmailState(input); }
  });
  privacy.addEventListener('change', function () {
    privacy.closest('.check').classList.toggle('invalid', !privacy.checked);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errBox.style.display = 'none';
    input.dataset.touched = '1';
    var r = showEmailState(input, true);
    var privacyOk = privacy.checked;
    privacy.closest('.check').classList.toggle('invalid', !privacyOk);

    if (!r.ok) { input.focus(); return; }
    if (!privacyOk) {
      errBox.textContent = 'Zaznacz zgodę na politykę prywatności, żebyśmy mogli wysłać checklistę.';
      errBox.style.display = 'block';
      privacy.focus();
      return;
    }

    // Pułapka na boty: wypełnione ukryte pole = udajemy sukces, nic nie wysyłamy
    if (form.querySelector('input[name=website]').value) { goThankYou(); return; }

    var marketing = form.querySelector('input[name=marketing]');
    var payload = {
      email: input.value.trim(),
      privacy_accepted: true,
      privacy_text: CONFIG.consentText,
      marketing_consent: !!(marketing && marketing.checked),
      marketing_text: marketing && marketing.checked ? CONFIG.marketingText : '',
      source: form.dataset.source,
      page: location.href.split('?')[0],
      utm: readJSON('lm_utm'),              // utm_source, utm_campaign, utm_content... z pierwszego wejścia
      event_id: eventId(),                  // ten sam ID trafia do Pixela (deduplikacja z Conversions API)
      fbp: cookie('_fbp'),                  // identyfikatory Meta do dopasowania w Conversions API
      fbc: cookie('_fbc') || readRaw('lm_fbc'),
      user_agent: navigator.userAgent,
      submitted_at: new Date().toISOString()
    };

    btn.disabled = true;
    var label = btn.textContent;
    btn.textContent = 'Wysyłam…';

    send(payload).then(function () {
      track('lead_form_submit', { form_source: payload.source, marketing_consent: payload.marketing_consent });
      try {
        sessionStorage.setItem('lm_ok', '1');
        localStorage.setItem('lm_signed', String(Date.now()));
      } catch (err) {}
      goThankYou();
    }).catch(function () {
      btn.disabled = false;
      btn.textContent = label;
      errBox.textContent = 'Nie udało się wysłać formularza. Spróbuj ponownie za chwilę albo napisz do nas: ' + CONFIG.contactEmail;
      errBox.style.display = 'block';
    });
  });
}

function readRaw(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
function readJSON(k) { try { return JSON.parse(sessionStorage.getItem(k) || '{}'); } catch (e) { return {}; } }
function cookie(name) { var m = document.cookie.match('(?:^|; )' + name + '=([^;]*)'); return m ? decodeURIComponent(m[1]) : ''; }
function eventId() {
  var id = readRaw('lm_eid');
  if (!id) { id = 'lead_' + Date.now() + '_' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('lm_eid', id); } catch (e) {} }
  return id;
}

function send(payload) {
  if (!CONFIG.endpoint) {
    console.warn('[lead magnet] Tryb demo: brak CONFIG.endpoint, dane nie zostały wysłane.', payload);
    return Promise.resolve();
  }
  return fetch(CONFIG.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }).then(function (res) { if (!res.ok) throw new Error('HTTP ' + res.status); });
}

function goThankYou() { location.href = CONFIG.thankYou; }

/* ---------- Popup exit-intent ---------- */
function getCookie(name) {
  return document.cookie.split('; ').some(function (c) { return c.indexOf(name + '=') === 0; });
}
function setCookie(name, days) {
  var d = new Date(); d.setTime(d.getTime() + days * 864e5);
  document.cookie = name + '=1; expires=' + d.toUTCString() + '; path=/; SameSite=Lax';
}

function initPopup() {
  var overlay = document.getElementById('exit-popup');
  if (!overlay) return;
  var blocked = false;
  try {
    blocked = !!localStorage.getItem('lm_signed') || sessionStorage.getItem('lm_popup_shown') === '1';
  } catch (e) {}
  if (blocked || getCookie('lm_popup')) return;

  var armed = false, shown = false, lastFocus = null;
  var isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  setTimeout(function () { armed = true; }, CONFIG.popup.armAfterMs);

  function userIsTyping() {
    var a = document.activeElement;
    return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.value;
  }

  function open(trigger) {
    if (!armed || shown || userIsTyping()) return;
    shown = true;
    try { sessionStorage.setItem('lm_popup_shown', '1'); } catch (e) {}
    setCookie('lm_popup', CONFIG.popup.cookieDays);
    lastFocus = document.activeElement;
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { overlay.classList.add('show'); });
    setTimeout(function () { overlay.querySelector('input[type=email]').focus(); }, 50);
    track('exit_popup_view', { trigger: trigger });
  }

  function close(how) {
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    setTimeout(function () { overlay.classList.remove('open'); }, 200);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    track('exit_popup_close', { method: how });
  }

  // Zamknięcie: X, "Nie, dziękuję", klik w tło, Esc
  overlay.querySelectorAll('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { close(b.classList.contains('close') ? 'x' : 'no_thanks'); });
  });
  overlay.addEventListener('click', function (e) { if (e.target === overlay) close('overlay'); });
  document.addEventListener('keydown', function (e) {
    if (!overlay.classList.contains('open')) return;
    if (e.key === 'Escape') close('esc');
    if (e.key === 'Tab') { // pułapka fokusu w oknie
      var f = overlay.querySelectorAll('button, input, a[href]');
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  if (!isTouch) {
    // Komputer: kursor wyjeżdża górną krawędzią okna (w stronę kart / paska adresu)
    document.addEventListener('mouseout', function (e) {
      if (!e.relatedTarget && e.clientY <= 0) open('exit_intent');
    });
  } else {
    // Telefon: przewinął ponad połowę strony i zaczyna szybko wracać w górę, albo 45 s
    var maxDepth = 0, peakY = window.scrollY;
    window.addEventListener('scroll', function () {
      var y = window.scrollY;
      var depth = (y + window.innerHeight) / document.documentElement.scrollHeight;
      if (depth > maxDepth) maxDepth = depth;
      if (y > peakY) peakY = y;
      if (maxDepth >= 0.5 && peakY - y > 400) open('scroll_up');
    }, { passive: true });
    setTimeout(function () { open('timer'); }, CONFIG.popup.mobileFallbackMs);
  }
}

/* ---------- Start ---------- */
document.querySelectorAll('.lm-form').forEach(initForm);
initPopup();

// Autofocus tylko na komputerze: na telefonie klawiatura zasłoniłaby nagłówek
(function () {
  var el = document.querySelector('[data-autofocus]');
  if (el && window.matchMedia('(min-width: 900px) and (pointer: fine)').matches) {
    el.focus({ preventScroll: true });
  }
})();

// Spokojne pojawianie się sekcji poniżej hero (pomijane przy prefers-reduced-motion)
(function () {
  var items = document.querySelectorAll('[data-reveal]');
  if (!items.length || !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('js');
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.08 });
  items.forEach(function (el) { io.observe(el); });
})();
