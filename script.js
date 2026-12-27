const siteRoot = new URL('.', document.currentScript.src);
const selectedLanguage = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'es';
const languageNav = document.querySelector('.site-header');
if (languageNav) {
  const selector = document.createElement('div');
  selector.className = 'language-switch';
  selector.setAttribute('aria-label', 'Idioma / Language');
  for (const language of ['es', 'en']) {
    const link = document.createElement('a');
    const url = new URL(location.href);
    if (language === 'en') url.searchParams.set('lang', 'en');
    else url.searchParams.delete('lang');
    link.href = url.href;
    link.textContent = language.toUpperCase();
    link.lang = language;
    link.setAttribute('aria-current', language === selectedLanguage ? 'true' : 'false');
    selector.append(link);
  }
  languageNav.append(selector);
}
if (selectedLanguage === 'en') {
  document.documentElement.lang = 'en';
  const translation = document.createElement('script');
  translation.src = new URL('english.js', siteRoot).href;
  document.head.append(translation);
  document.querySelectorAll('a[href], iframe[src]').forEach(element => {
    const attribute = element.tagName === 'IFRAME' ? 'src' : 'href';
    const url = new URL(element.getAttribute(attribute), location.href);
    if (url.origin === location.origin && !url.pathname.match(/\.(pdf|png|jpg|jpeg|svg|webp)$/i) && !element.closest('.language-switch')) {
      url.searchParams.set('lang', 'en');
      element.setAttribute(attribute, url.href);
    }
  });
}

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.site-nav');

menuButton?.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  navigation?.classList.toggle('open', !isOpen);
});

navigation?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navigation.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
  });
});

const observer = new IntersectionObserver(
  (entries) => entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }),
  { threshold: 0.12 }
);

document.querySelectorAll('.reveal').forEach((element) => observer.observe(element));
