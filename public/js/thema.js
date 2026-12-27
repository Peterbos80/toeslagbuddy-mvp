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
