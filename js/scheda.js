// Aprire la scheda di un progetto dalla home e tornare indietro, senza ricaricare.
// La scheda è una pagina vera, con il suo indirizzo (reseira.html): si può aprire anche da sola.
// Il movimento è quello di davidebaratta.com, un po' più svelto. La scheda sale dal basso sopra alla home, che si scurisce:
// prima rallenta quando si vede tutta l'apertura, poi fa il resto della strada; intanto nella cornice compaiono numero e nome.
// Da una scheda si passa alla successiva nello stesso modo, una sopra all'altra.
// Chiudendola succede il contrario: scende verso il basso, numero e nome spariscono e la home sotto si schiarisce

const HOME = 'index.html';
const TEMPI = { prima: 600, pausa: 80, seconda: 650, velo: 450, nome: 400, scarto: 80, attesa: 120, discesa: 750 };   // in millesimi di secondo
const LENTA = 'cubic-bezier(.333, 1, .667, 1)';       // rallenta molto alla fine (power2.out)
const MORBIDA = 'cubic-bezier(.333, .667, .667, 1)';   // rallenta poco (power1.out)
const DISCESA = 'cubic-bezier(.55, 0, .3, 1)';         // parte piano e si posa piano

document.documentElement.classList.add('animata');
const file = indirizzo => { const nome = new URL(indirizzo, location.href).pathname.split('/').pop() || HOME; return nome.includes('.') ? nome : nome + '.html'; };   // online l'indirizzo può arrivare senza .html
const pagine = new Map();
const leggi = indirizzo => {
  if (!pagine.has(indirizzo)) pagine.set(indirizzo, fetch(indirizzo).then(r => { if (!r.ok) throw r.status; return r.text(); }).then(t => new DOMParser().parseFromString(t, 'text/html')));
  pagine.get(indirizzo).catch(() => pagine.delete(indirizzo));
  return pagine.get(indirizzo);
};

// ---------------------------------------------------------------- I contenuti: la comparsa del primo, i video

const entra = new IntersectionObserver(voci => voci.forEach(v => {
  if (!v.isIntersecting) return;
  v.target.classList.add('entrata');
  entra.unobserve(v.target);
}), { rootMargin: '0px 0px -100px 0px' });
const vicino = new IntersectionObserver(voci => voci.forEach(v => {   // i video si caricano poco prima di arrivarci
  if (!v.isIntersecting) return;
  if (v.target.matches('iframe')) v.target.addEventListener('load', () => arrivato(v.target), { once: true });
  v.target.src = v.target.dataset.src;
  vicino.unobserve(v.target);
}), { rootMargin: '200% 0px' });
const fila = v => { if (v.davanti && v.currentSrc && !v.closest('.sale')) v.play().catch(() => {}); };   // girano solo quando si vedono, e mai mentre la pagina sale
const inVista = new IntersectionObserver(voci => voci.forEach(v => {
  v.target.davanti = v.isIntersecting;
  if (v.target.matches('iframe')) di(v.target, v.isIntersecting ? 'play' : 'pause');
  else if (v.isIntersecting) fila(v.target); else v.target.pause();
}));

// I video di Vimeo: quelli che girano da soli compaiono quando sono partiti e si fermano fuori vista, quelli con i comandi e l'audio appena caricati
const VIMEO = 'https://player.vimeo.com';
const daSolo = f => f.dataset.src.includes('background=1');
const di = (f, method, value) => { if (f.src.startsWith(VIMEO)) f.contentWindow?.postMessage(JSON.stringify({ method, value }), VIMEO); };
const mostra = f => { f.classList.add('visibile'); f.closest('.primo')?.classList.add('pronta'); };
const arrivato = f => { if (daSolo(f)) setTimeout(mostra, 4000, f); else mostra(f); };   // se Vimeo non avvisa compare lo stesso
addEventListener('message', e => {
  if (e.origin !== VIMEO) return;
  const f = [...document.querySelectorAll('.scheda iframe')].find(f => f.contentWindow === e.source && daSolo(f));
  if (!f) return;
  let dati;
  try { dati = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
  if (dati.event === 'ready') di(f, 'addEventListener', 'timeupdate');
  if ((dati.event === 'timeupdate' || dati.event === 'playProgress') && dati.data.seconds > .05) {
    mostra(f);
    if (!f.davanti) di(f, 'pause');
  }
});

const prontoQuando = scheda => {
  const figura = scheda.querySelector('.primo'), el = figura.querySelector('img, video');
  if (!el) return;   // un video di Vimeo: si carica a scheda ferma
  const pronta = () => figura.classList.add('pronta');
  if (el.complete || el.readyState >= 2) pronta(); else el.addEventListener(el.matches('video') ? 'loadeddata' : 'load', pronta, { once: true });
};
const osserva = scheda => {
  entra.observe(scheda.querySelector('.primo'));
  scheda.querySelectorAll('video').forEach(v => { v.muted = true; v.addEventListener('loadeddata', () => fila(v)); if (v.dataset.src) vicino.observe(v); inVista.observe(v); });
};
const smetti = scheda => {
  entra.unobserve(scheda.querySelector('.primo'));
  scheda.querySelectorAll('video').forEach(v => { vicino.unobserve(v); inVista.unobserve(v); v.pause(); });
  scheda.querySelectorAll('iframe').forEach(f => { vicino.unobserve(f); inVista.unobserve(f); di(f, 'pause'); });
};

// Appena la scheda è ferma si caricano le immagini, tutte: scorrendo sono già al loro posto. Da qui in poi anche i video di Vimeo, uno alla volta
const carica = scheda => {
  scheda.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
  scheda.querySelectorAll('iframe').forEach(f => { vicino.observe(f); if (daSolo(f)) inVista.observe(f); });
};

// ---------------------------------------------------------------- Il passaggio da una pagina all'altra

const velo = Object.assign(document.createElement('div'), { className: 'velo', hidden: true });
document.querySelector('.cursore').before(velo);
let scheda = document.querySelector('.scheda'), titoletto = document.querySelector('.titoletto');
let aperta = scheda ? file(location.href) : HOME, inMoto = false;
const laCasa = () => document.querySelector('.casa');

// Le informazioni dell'apertura partono dallo stesso punto dell'etichetta in alto al centro, quanto è larga si sa solo misurandola
const inLinea = () => { const larghezza = titoletto?.getBoundingClientRect().width; if (larghezza) scheda.style.setProperty('--mezzo', larghezza / 2 + 'px'); };
const larga = new ResizeObserver(inLinea);

const anima = (el, fotogrammi, opzioni) => el.animate(fotogrammi, { fill: 'both', ...opzioni, ...(calmo.matches && { duration: 0, delay: 0 }) });
const scopri = (elementi, dopo, direction = 'normal') => elementi.map((el, i) => anima(el, [
  { clipPath: 'inset(-10% -10% 110% -10%)', transform: 'translateY(80%)' },
  { clipPath: 'inset(-10% -10% -10% -10%)', transform: 'none' }
], { duration: TEMPI.nome, delay: dopo + i * TEMPI.scarto, easing: MORBIDA, direction }));
const scurisci = (duration, direction = 'normal') => { velo.hidden = false; return anima(velo, [{ opacity: 0 }, { opacity: 1 }], { duration, direction, easing: MORBIDA }); };

// La scheda si costruisce prima del clic, passando sul titolo: così quando si apre il primo contenuto è già pronto
const preparate = new Map();
const prepara = async indirizzo => {
  const nome = file(indirizzo);
  if (!preparate.has(nome)) {
    const pagina = await leggi(nome);
    if (!preparate.has(nome)) {
      const nuova = document.importNode(pagina.querySelector('.scheda'), true);
      nuova.querySelectorAll('.risalto').forEach(liquida);
      prontoQuando(nuova);
      preparate.set(nome, { nuova, etichetta: document.importNode(pagina.querySelector('.titoletto'), true), titolo: pagina.title });
    }
  }
  return preparate.get(nome);
};

const apri = async nome => {
  const casa = laCasa(), vecchia = scheda, prima = titoletto, ombra = scurisci(TEMPI.velo);
  (vecchia || casa).inert = true;   // quello che sta sotto: la home, o la scheda da cui si passa alla successiva
  const { nuova, etichetta, titolo } = await prepara(nome);
  preparate.delete(nome);
  if (vecchia) smetti(vecchia);
  scheda = nuova;
  titoletto = etichetta;
  scheda.classList.add('sale');
  (vecchia || casa).after(scheda);
  document.querySelector('.sopra.destra').after(titoletto);
  document.title = titolo;
  inLinea();
  larga.observe(titoletto);

  // Quanto manca alla cima quando i testi dell'apertura si vedono tutti, appena sopra alle voci in basso della cornice
  const righe = document.querySelector('.sotto.sinistra').getBoundingClientRect(), testi = scheda.querySelector('.apertura');
  const resto = righe.top - 20 - (testi.offsetTop + testi.offsetHeight - parseFloat(getComputedStyle(testi).paddingBottom));
  const { prima: uno, pausa, seconda, attesa } = TEMPI, intera = uno + pausa + seconda;
  const sale = resto > 0
    ? anima(scheda, [
        { transform: 'translateY(100dvh)', easing: LENTA },
        { transform: `translateY(${resto}px)`, offset: uno / intera },
        { transform: `translateY(${resto}px)`, offset: (uno + pausa) / intera, easing: LENTA },
        { transform: 'translateY(0)' }
      ], { duration: intera })
    : anima(scheda, [{ transform: 'translateY(100dvh)' }, { transform: 'translateY(0)' }], { duration: uno, easing: LENTA });
  const nomi = scopri([...titoletto.children], attesa + (prima ? TEMPI.nome : 0));   // il nome di prima esce, poi entra il nuovo
  if (prima) nomi.push(...scopri([...prima.children].reverse(), 0, 'reverse'));
  osserva(scheda);
  await Promise.all([sale, ...nomi].map(a => a.finished));

  // Arrivata in cima diventa la pagina, e quello che c'era sotto si spegne
  if (vecchia) {
    vecchia.remove();
    larga.unobserve(prima);
    prima.remove();
  }
  scheda.classList.remove('sale');
  scheda.querySelectorAll('video').forEach(fila);
  carica(scheda);
  if (casa && !casa.hidden) {
    casa.hidden = true;
    casa.dispatchEvent(new Event('coperta'));
  }
  velo.hidden = true;
  [sale, ombra, ...nomi].forEach(a => a.cancel());
  scrollTo(0, 0);
  scheda.querySelector('h1').focus({ preventScroll: true });
};

const torna = async () => {
  let casa = laCasa();
  const nuova = casa ? null : document.importNode((await leggi(HOME)).querySelector('.casa'), true);   // la scheda era stata aperta da sola: la home si va a prendere adesso
  const vecchia = scheda, etichetta = titoletto, punto = scrollY, tastiera = !!document.activeElement?.matches('a:focus-visible');

  // La scheda torna un foglio, fermo al punto in cui si era arrivati scorrendo, e sotto si riaccende la home
  velo.hidden = false;
  smetti(vecchia);   // i suoi video si fermano: mentre scende gira solo quello della home
  vecchia.classList.add('sale');
  if (casa) casa.hidden = casa.inert = false; else vecchia.before(casa = nuova);
  vecchia.scrollTop = punto;
  scrollTo(0, 0);
  if (nuova) {
    await new Promise((ok, no) => document.body.append(Object.assign(document.createElement('script'), { src: 'js/casa.js', onload: ok, onerror: no })));
    await import('./progetti.js');
  }
  adatta();
  casa.dispatchEvent(new Event('scoperta'));
  document.title = 'Andrea Scorrano';

  const { discesa, attesa } = TEMPI;
  const scende = anima(vecchia, [{ transform: 'translateY(0)' }, { transform: 'translateY(100dvh)' }], { duration: discesa, easing: DISCESA });
  const luce = scurisci(discesa, 'reverse');
  const nomi = scopri([...etichetta.children].reverse(), attesa, 'reverse');
  await Promise.all([scende, luce, ...nomi].map(a => a.finished));

  vecchia.remove();
  larga.unobserve(etichetta);
  etichetta.remove();
  velo.hidden = true;
  luce.cancel();
  scheda = titoletto = null;
  // Chi usa la tastiera si ritrova sul progetto appena chiuso; con il mouse niente resta selezionato
  if (tastiera) document.querySelector(`.elenco a[href="${aperta}"]`)?.focus(); else document.activeElement?.blur();
};

const vai = async nome => {
  if (inMoto || nome === aperta) return;
  inMoto = true;
  history.scrollRestoration = 'manual';
  try {
    await (nome === HOME ? torna() : apri(nome));
    aperta = nome;
  } catch (errore) {   // se qualcosa non si carica si va alla pagina nel modo normale
    console.error(errore);
    location.href = nome;
    return;
  }
  inMoto = false;
  vai(file(location.href));   // nel frattempo si può essere premuto Indietro
};

addEventListener('click', e => {
  const a = e.target.closest?.('a');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const nome = a.matches('.nome, .lavori, .chiudi') ? HOME : a.matches('.elenco a, .prossimo') ? file(a.href) : '';
  if (!nome) return;
  e.preventDefault();
  if (inMoto || nome === aperta) return;
  history.pushState(null, '', nome === 'index.html' ? './' : nome);
  vai(nome);
});
addEventListener('popstate', () => vai(file(location.href)));

// Passando su un titolo, o sul prossimo progetto, la sua scheda comincia a caricarsi
['pointerover', 'focusin'].forEach(tipo => addEventListener(tipo, e => {
  const a = e.target.closest?.('.elenco a, .prossimo');
  if (a && !inMoto) prepara(a.href).catch(() => {});
}));
if (scheda) {
  larga.observe(titoletto);
  scheda.querySelectorAll('.risalto').forEach(liquida);
  prontoQuando(scheda);
  osserva(scheda);
  carica(scheda);
  scopri([...titoletto.children], 0).forEach(a => a.finished.then(() => a.cancel()));
}
