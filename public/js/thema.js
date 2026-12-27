// Vóór het tekenen van de pagina: onthouden keuzes toepassen, zodat er niets
// verspringt of flitst. Licht is de standaard, ook als het apparaat donker staat;
// de knop onderaan de pagina (site.js) zet donker aan. Bewust geen module.
// Er is JavaScript: de check bovenaan de startpagina krijgt dan meteen zijn plek (ontwerp.css)
document.documentElement.classList.add('js');
try {
  if (localStorage.getItem('tb-thema') === 'donker') document.documentElement.dataset.thema = 'donker';
  if (localStorage.getItem('tb-groot') === '1') document.documentElement.classList.add('groot');
} catch (e) {
  /* opslag uit: licht en gewone letters */
}
// Startpagina: de foto's laden pas als je er bijna bent, want de check gaat voor op een trage telefoon.
// Eenmaal dichtbij laadt de hele rij: Safari laadt anders elke foto pas als je hem in beeld veegt, en dan zie je even niets.
// Hetzelfde kleine script zet het wachten aan én uit. Komt het niet aan de beurt, dan staan de foto's er gewoon.
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('foto-wacht');
  addEventListener('DOMContentLoaded', () => {
    const rij = document.querySelector('.foto-rij'), toon = () => document.documentElement.classList.remove('foto-wacht');
    if (!rij) return toon();
    new IntersectionObserver((l, o) => { if (l.some((x) => x.isIntersecting)) { o.disconnect(); toon(); rij.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); } }, { rootMargin: '400px 0px' }).observe(rij);
  });
}
