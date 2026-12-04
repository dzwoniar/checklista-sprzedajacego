/* =========================================================
   Zgoda na cookies + Meta Pixel + zapis UTM
   Ładowany w <head> (bez defer) na index.html i dziekujemy.html.
   Pixel startuje WYŁĄCZNIE po kliknięciu "Akceptuję" (RODO / Prawo telekomunikacyjne).
   ========================================================= */
var TRACKING = {
  pixelId: '',            // np. '123456789012345'. Pusty = brak Pixela i brak banera.
  consentKey: 'lm_consent',
  consentDays: 180
};

(function () {
  /* ---------- 1. Zapis UTM i fbclid przy pierwszym wejściu w sesji ---------- */
  try {
    var q = new URLSearchParams(location.search);
    var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
    var found = {};
    keys.forEach(function (k) { if (q.get(k)) found[k] = q.get(k); });
    if (Object.keys(found).length && !sessionStorage.getItem('lm_utm')) {
      sessionStorage.setItem('lm_utm', JSON.stringify(found));
    }
    if (found.fbclid) {
      // format _fbc zgodny z Meta: fb.1.<timestamp>.<fbclid> (do dopasowania w Conversions API)
      sessionStorage.setItem('lm_fbc', 'fb.1.' + Date.now() + '.' + found.fbclid);
    }
  } catch (e) {}

  if (!TRACKING.pixelId) return;

  /* ---------- 2. Stan zgody ---------- */
  function getConsent() {
    try {
      var raw = JSON.parse(localStorage.getItem(TRACKING.consentKey) || 'null');
      if (raw && raw.until > Date.now()) return raw.value;
    } catch (e) {}
    return null;
  }
  function setConsent(value) {
    try {
      localStorage.setItem(TRACKING.consentKey, JSON.stringify({ value: value, at: new Date().toISOString(), until: Date.now() + TRACKING.consentDays * 864e5 }));
    } catch (e) {}
  }

  /* ---------- 3. Meta Pixel (standardowy kod Meta, uruchamiany dopiero po zgodzie) ---------- */
  function loadPixel() {
    if (window.fbq) return;
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', TRACKING.pixelId);
    window.fbq('track', 'PageView');
  }

  var state = getConsent();
  if (state === 'all') { loadPixel(); }

  /* ---------- 4. Baner (dwa równorzędne przyciski) ---------- */
  function showBanner() {
    if (document.getElementById('cookie-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'cookie-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Zgoda na pliki cookie');
    bar.innerHTML =
      '<p>Używamy plików cookie Meta, żeby sprawdzać, które reklamy naprawdę pomagają. ' +
      'Możesz się zgodzić albo zostać przy niezbędnych. <a href="polityka-prywatnosci.html">Szczegóły</a></p>' +
      '<div class="cookie-actions">' +
      '<button type="button" data-c="necessary">Tylko niezbędne</button>' +
      '<button type="button" data-c="all">Akceptuję</button></div>';
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) {
      var v = e.target.getAttribute && e.target.getAttribute('data-c');
      if (!v) return;
      setConsent(v);
      if (v === 'all') loadPixel();
      bar.remove();
    });
  }
  window.openCookieSettings = function () { showBanner(); };

  function onReady(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  onReady(function () {
    var foot = document.querySelector('footer .wrap');
    if (foot) {
      var a = document.createElement('a'); a.href = '#'; a.textContent = 'Ustawienia cookies';
      a.addEventListener('click', function (e) { e.preventDefault(); showBanner(); });
      var span = document.createElement('span'); span.appendChild(a); foot.appendChild(span);
    }
    if (!state) showBanner();
  });
})();
