// Quello che la cornice fa in tutte le pagine (nome che si chiude, cursore)

// La voce aperta resta segnata; il nome riporta all'inizio
const segna = () => document.querySelectorAll('.sopra .voce:not(.nome)').forEach(a =>
  a.hash && a.hash === location.hash ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
addEventListener('hashchange', segna);
segna();

// Scorrendo, il nome si chiude in AS/D; tornando in cima si riapre.
// Ogni pezzo ha la larghezza misurata, così la chiusura è fluida anche se cambiano carattere, maiuscole o slash
const pezzi = [...document.querySelectorAll('.nome > span > span')];
const misura = () => pezzi.forEach(pezzo =>
  pezzo.parentElement.style.setProperty('--piena', pezzo.getBoundingClientRect().width / parseFloat(getComputedStyle(pezzo).fontSize) + 'em'));
// Le larghezze si animano solo in quel momento (classe "muove"), non quando cambia la finestra
let fermo;
const scorri = () => {
  const chiuso = document.body.classList.contains('chiuso'), chiudi = scrollY > (chiuso ? 8 : 40);
  if (chiudi === chiuso) return;
  document.body.classList.toggle('chiuso', chiudi);
  document.body.classList.add('muove');
  clearTimeout(fermo);
  fermo = setTimeout(() => document.body.classList.remove('muove'), 1100);
};
addEventListener('scroll', scorri, { passive: true });
scorri();
// Si misura solo quando il font è arrivato: prima il nome sta alla sua larghezza naturale
document.fonts.load("500 16px 'FK Grotesk'").then(() => {
  const guarda = new ResizeObserver(misura);
  misura();
  document.body.classList.add('pronto');
  pezzi.forEach(pezzo => guarda.observe(pezzo));
});

// Il cursore è un puntino e basta
const cursore = document.querySelector('.cursore');
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const punta = { x: 0, y: 0, presente: false };

addEventListener('pointermove', e => {
  Object.assign(punta, { x: e.clientX, y: e.clientY, presente: true });
  cursore.style.opacity = 1;
  cursore.style.translate = `${punta.x}px ${punta.y}px`;
});
const esce = () => { punta.presente = false; cursore.style.opacity = 0; };
document.documentElement.addEventListener('mouseleave', esce);
addEventListener('pointerover', e => { if (e.target.matches?.('iframe')) esce(); });   // sopra un video con i comandi c'è il cursore normale
