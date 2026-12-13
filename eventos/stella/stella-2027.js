function setStellaLanguage(lang) {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-en][data-pt]').forEach(node => {node.textContent = node.dataset[lang];});
  document.querySelectorAll('[data-language]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === lang)));
  const poster = document.querySelector('#stella-poster');
  if (poster) poster.src = '/public/stella/2027/poster-' + lang + '.jpg';
  const form = document.querySelector('#application');
  if (form) form.elements.language.value = lang;
  try { localStorage.setItem('stella-programme-lang', lang); } catch {}
}
let preferredLanguage;
try { preferredLanguage = localStorage.getItem('stella-programme-lang'); } catch {}
setStellaLanguage(preferredLanguage === 'pt' ? 'pt' : 'en');
document.querySelectorAll('[data-language]').forEach(button => button.addEventListener('click', () => setStellaLanguage(button.dataset.language)));
