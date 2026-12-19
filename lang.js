(() => {
  const KEY = 'site-lang';
  const get = () => (localStorage.getItem(KEY) === 'en' ? 'en' : 'id');

  function apply(lang) {
    document.documentElement.lang = lang;

    document.querySelectorAll('[data-id]').forEach((el) => {
      const val = el.getAttribute('data-' + lang);
      if (val == null) return;
      const attr = el.getAttribute('data-lang-attr');
      if (attr) {
        attr.split(',').forEach((a) => {
          const name = a.trim();
          if (name) el.setAttribute(name, val);
        });
      } else {
        el.textContent = val;
      }
    });

    document.querySelectorAll('[data-id-html]').forEach((el) => {
      const val = el.getAttribute('data-' + lang + '-html');
      if (val != null) el.innerHTML = val;
    });

    document.querySelectorAll('[data-id-placeholder]').forEach((el) => {
      const val = el.getAttribute('data-' + lang + '-placeholder');
      if (val != null) el.setAttribute('placeholder', val);
    });

    document.querySelectorAll('[data-id-aria-label]').forEach((el) => {
      const val = el.getAttribute('data-' + lang + '-aria-label');
      if (val != null) el.setAttribute('aria-label', val);
    });

    document.querySelectorAll('[data-id-title]').forEach((el) => {
      const val = el.getAttribute('data-' + lang + '-title');
      if (val != null) el.setAttribute('title', val);
    });

    const btn = document.getElementById('langToggle');
    if (btn) {
      btn.classList.toggle('is-en', lang === 'en');
      btn.setAttribute('aria-label', lang === 'en' ? 'Ganti ke Bahasa Indonesia' : 'Switch to English');
      btn.title = lang === 'en' ? 'Bahasa Indonesia' : 'English';
      btn.setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false');
    }

    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang } }));
  }

  function set(lang) {
    localStorage.setItem(KEY, lang);
    apply(lang);
  }

  window.siteLang = { get, set, apply: () => apply(get()) };

  function init() {
    const btn = document.getElementById('langToggle');
    if (btn && !btn.__langBound) {
      btn.__langBound = true;
      btn.addEventListener('click', () => set(get() === 'en' ? 'id' : 'en'));
    }
    apply(get());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
