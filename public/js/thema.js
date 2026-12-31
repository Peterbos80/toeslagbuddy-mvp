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
    const o = new IntersectionObserver((l) => l.forEach((x) => {
      if (!x.isIntersecting) return;
      o.unobserve(x.target);
      x.target.classList.add('nabij');
      x.target.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
    }), { rootMargin: '400px 0px' });
    document.querySelectorAll('.samen, .foto-rij').forEach((b) => o.observe(b));
  });
}
