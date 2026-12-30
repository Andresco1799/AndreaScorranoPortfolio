// La home, cioè la frase e le misure delle due versioni. Si carica dopo cornice.js e liquido.js

const casa = document.querySelector('.casa');

// La frase riempie la larghezza della cornice. L'elenco resta a metà altezza: nello spazio sopra si prova con più righe possibili,
// e per quel numero di righe si prende il corpo più grande che ci sta, senza superare il tetto. Così funziona con ogni peso, finestra e maiuscolo o minuscolo
const frase = document.querySelector('.frase');
const inPiu = frase.querySelector('.in-piu').textContent.split(' ').length;
frase.innerHTML = `<span class="scritta">${frase.textContent.trim().split(/\s+/).map((parola, i) => `<span${i < inPiu ? ' class="in-piu"' : ''}>${parola}</span>`).join(' ')}</span>`;
const scritta = frase.firstElementChild, parole = [...scritta.children];
const adatta = () => {
  if (casa.hidden || document.body.dataset.vista !== 'list') return;   // coperta da una scheda non si misura
  const stile = getComputedStyle(frase), corpo = parseFloat(stile.fontSize);
  frase.style.whiteSpace = 'nowrap';   // su una riga sola, per misurare parole e spazi (in corpi)
  const misure = parole.filter(p => p.offsetWidth).map(p => p.getBoundingClientRect());
  frase.style.whiteSpace = '';
  const larghe = misure.map(p => p.width / corpo), spazio = (misure[1].left - misure[0].right) / corpo;
  const righeCon = limite => {   // quante righe servono se ognuna è lunga al massimo "limite"
    let righe = 1, x = -spazio;
    for (const l of larghe) { if (x + spazio + l > limite) { righe++; x = -spazio; } x += spazio + l; }
    return righe;
  };
  const elenco = document.querySelector('.elenco'), menu = document.querySelector('.sopra').getBoundingClientRect();
  const alternativa = document.body.classList.contains('alternativa');
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  let posto, tetto, video, spazioVideo, sotto;
  const stretta = innerWidth <= 760, stacco = 1.25 * rem;   // finestra stretta: l'elenco va sotto ai progetti
  if (alternativa) {   // la frase ha la precedenza, ma ai progetti lascia almeno un terzo della finestra (un quarto in quella stretta)
    const largo = innerWidth - 2 * menu.left, libero = document.querySelector('.sotto').getBoundingClientRect().top - menu.bottom;
    sotto = stretta ? stacco + elenco.offsetHeight : 0;
    spazioVideo = libero - sotto - 3 * menu.top;   // tre margini: sopra la frase, sotto la frase, sopra i contatti
    video = Math.min((stretta ? .34 : .5) * innerHeight, (stretta ? largo : largo - stacco - elenco.offsetWidth) * 9 / 16);
    posto = spazioVideo - Math.min(video, (stretta ? .25 : .36) * innerHeight);
    tetto = Math.max(Math.min(.028 * innerWidth, .05 * innerHeight), 1.95 * rem);
  } else {
    const aria = parseFloat(stile.marginBottom);   // sopra l'elenco; sotto il menu ne bastano tre quarti
    posto = (innerHeight - elenco.offsetHeight) / 2 - menu.bottom - 1.75 * aria;
    tetto = 2.6 * rem;
  }
  const larghezza = frase.clientWidth, interlinea = parseFloat(stile.lineHeight) / corpo;
  let scelto = 0;
  for (let n = 1; n <= 12; n++) {
    let minimo = Math.max(...larghe), massimo = 400;
    while (massimo - minimo > .001) { const m = (minimo + massimo) / 2; righeCon(m) <= n ? massimo = m : minimo = m; }
    const prova = larghezza / massimo * .999;
    if (scelto && (prova > tetto || prova * (interlinea * (n - 1) + .73) > posto)) break;   // .73 = altezza delle maiuscole
    scelto = prova;
  }
  frase.style.setProperty('--corpo', scelto.toFixed(2) + 'px');
  // Dove comincia il riquadro dei progetti: nell'attuale in riga con le maiuscole del primo titolo,
  // nell'alternativa progetti ed elenco, insieme, stanno al centro: in orizzontale della finestra, in verticale dello spazio fra frase e contatti
  const metti = (nome, px) => document.body.style.setProperty(nome, px.toFixed(1) + 'px');
  if (alternativa) {
    video = Math.min(video, spazioVideo - frase.offsetHeight);
    const largo = video * 16 / 9;
    metti('--largo', largo);
    metti('--lato', (innerWidth - (stretta ? Math.max(largo, elenco.offsetWidth) : largo + stacco + elenco.offsetWidth)) / 2);
    metti('--sopra', menu.bottom + menu.top);   // fra menu e frase la stessa distanza che ha il menu dal bordo
    metti('--cima', menu.bottom + 2 * menu.top + frase.offsetHeight + (spazioVideo - frase.offsetHeight - video) / 2);
  } else {
    const primo = elenco.querySelector('a'), testo = getComputedStyle(primo);
    metti('--cima', primo.getBoundingClientRect().top + parseFloat(testo.paddingTop) + .096 * parseFloat(testo.fontSize));
  }
};
addEventListener('resize', adatta);
// Cambiando peso si ricalcola subito, e di nuovo quando quel peso è arrivato (Safari non sempre avvisa da solo)
const conFont = () => {
  adatta();
  const { fontWeight } = getComputedStyle(frase);
  document.fonts.load(fontWeight + " 16px 'FK Grotesk'").then(adatta);
};
document.fonts.addEventListener('loadingdone', adatta);
new MutationObserver(conFont).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });   // i pesi dal pannello
new MutationObserver(adatta).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-vista'] });
conFont();

liquida(frase);   // liquido.js
