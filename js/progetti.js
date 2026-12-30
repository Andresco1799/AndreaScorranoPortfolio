// I contenuti dei progetti e l'effetto di sovrapposizione passando sui titoli.
// Nomi, ordine e contenuti sono quelli del sito. I video "clip/" sono ricavati dagli originali di Andrea,
// quelli "vimeo" si caricano da Vimeo perché in locale non ci sono.

const IMG = 'img/';
const foto = (...nomi) => nomi.map(n => ({ foto: IMG + n + '.webp' }));
const clip = (...nomi) => nomi.map(n => ({ clip: 'clip/' + n + '.mp4' }));
const vimeo = (id, da = 0, tinta = 255) => ({ vimeo: id, da, tinta });   // da = secondo da cui parte; tinta = quella dell'elenco sopra il video

// Versione alternativa: i progetti che girano da soli, con il numero che hanno nell'elenco.
const ROTAZIONE = [1, 2, 3, 4, 5, 6, 7, 8];

export const PROGETTI = [
  { copertina: IMG + 'reseira1.webp', pezzi: [...clip('reseira-stampa', 'reseira-web'), ...foto('reseira1', 'reseira2', 'reseira4', 'reseira5', 'reseira7')] },
  { copertina: IMG + 'microbioma5.webp', pezzi: [vimeo(1111753071, 0, 222), vimeo(1111736363, 20), ...foto('microbioma5', 'microbioma3', 'microbioma1', 'microbioma2', 'microbioma4', 'microbioma6', 'microbioma7')] },
  { copertina: IMG + 'urbidentity1.webp', pezzi: [...clip('urb-logo', 'urb-sito'), ...foto('urbidentity1', 'urbidentity2', 'urbidentity3')] },
  { copertina: 'img/humuscene_cover.webp', pezzi: [...clip('humuscene-visore'), vimeo(1111675748), vimeo(1111675866), vimeo(1111659084, 20), ...foto('humuscene1', 'cloud_compare')] },
  { copertina: IMG + 'strategyx2.webp', pezzi: [...clip('strategyx-sito', 'strategyx-app', 'strategyx-logo'), ...foto('strategyx2', 'strategyx', 'strategyx4')] },
  { copertina: IMG + 'Grafo1.webp', pezzi: [...clip('farfalle-grafo'), ...foto('Grafo1', 'grafo2')] },
  { copertina: 'img/pulper_cover.webp', pezzi: foto('pulper1', 'pulper2', 'pulper3', 'regia3', 'pulper4') },
  { copertina: IMG + 'regia1.webp', pezzi: [vimeo(1111801413), vimeo(1111800970), vimeo(1111801240), ...foto('regia1', 'regia2')] }
];
const righeElenco = [...document.querySelectorAll('.elenco a')];
PROGETTI.forEach((p, i) => Object.assign(p, { nome: righeElenco[i].firstElementChild.textContent, link: righeElenco[i].getAttribute('href'), numero: String(i + 1).padStart(2, '0') }));


// ---------------------------------------------------------------- I contenuti a ruota
// Taglio netto da un contenuto all'altro. I video vengono prima, durano di più e tornano ogni due immagini.
// Si mostra solo quello che è già pronto: finché un video si carica girano le immagini, mai un riquadro vuoto

const TEMPI = { video: 5000, foto: 1300, progetto: 5000 };   // progetto = quanto resta ognuno nella rotazione
const VIMEO = 'https://player.vimeo.com';
const daVimeo = new Map();   // finestra dell'iframe -> pezzo

addEventListener('message', e => {
  const pezzo = e.origin === VIMEO && daVimeo.get(e.source);
  if (!pezzo) return;
  let dati;
  try { dati = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
  if (dati.event === 'ready') pezzo.di('addEventListener', 'timeupdate');
  if ((dati.event === 'timeupdate' || dati.event === 'playProgress') && dati.data.seconds > (pezzo.da || 0) + .05 && !pezzo.pronto) {
    pezzo.pronto = true;
    if (!pezzo.vivo) pezzo.di('pause');
  }
});

// Di ogni contenuto si tiene una miniatura di 160 x 90: serve a scegliere la tinta delle scritte senza rileggere l'originale,
// che bloccherebbe la pagina proprio mentre si passa sui titoli
const tela = Object.assign(document.createElement('canvas'), { width: 160, height: 90 });
const pennello = tela.getContext('2d', { willReadFrequently: true });
const campiona = async (pezzo, origine) => {
  try {
    const mini = await createImageBitmap(origine, { resizeWidth: 200, resizeQuality: 'low' });
    const k = Math.max(tela.width / mini.width, tela.height / mini.height), w = mini.width * k, h = mini.height * k;
    pennello.drawImage(mini, (tela.width - w) / 2, (tela.height - h) / 2, w, h);
    mini.close();
    pezzo.punti = pennello.getImageData(0, 0, tela.width, tela.height).data;
  } catch { /* senza miniatura le scritte tengono la tinta normale */ }
};

const creaPezzo = (dati, scatola) => {
  const pezzo = { ...dati, video: !dati.foto, pronto: false, vivo: false, visto: 0 };
  if (dati.foto) {
    pezzo.el = new Image();
    pezzo.el.alt = '';
    pezzo.el.src = dati.foto;
    Promise.all([pezzo.el.decode(), fetch(dati.foto).then(r => r.blob()).then(file => campiona(pezzo, file))]).then(() => { pezzo.pronto = true; }, () => {});
  } else if (dati.clip) {
    pezzo.el = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', src: dati.clip });
    pezzo.el.addEventListener('canplay', () => campiona(pezzo, pezzo.el).then(() => { pezzo.pronto = true; }), { once: true });
  } else {
    pezzo.el = Object.assign(document.createElement('iframe'), { allow: 'autoplay', tabIndex: -1, title: '' });
    pezzo.el.src = `${VIMEO}/video/${dati.vimeo}?background=1&autoplay=1&muted=1&loop=1&dnt=1#t=${dati.da}s`;
    pezzo.di = (method, value) => pezzo.el.contentWindow?.postMessage(JSON.stringify({ method, value }), VIMEO);
  }
  scatola.append(pezzo.el);
  if (dati.vimeo) daVimeo.set(pezzo.el.contentWindow, pezzo);
  return pezzo;
};

export const ruota = (scatola, progetto, cambio = () => {}) => {
  const pezzi = [];
  const primi = [progetto.pezzi.find(p => !p.foto), progetto.pezzi.find(p => p.foto)].filter(Boolean);   // caricati in anticipo
  let timer, vivo, attese = [], fotoDiFila = 0, vistoVideo = false, turno = 0, attiva = false;

  const crea = quali => {
    quali.forEach(dati => {
      if (!pezzi.some(p => p.dati === dati)) pezzi.push(Object.assign(creaPezzo(dati, scatola), { dati }));
    });
    pezzi.sort((a, b) => progetto.pezzi.indexOf(a.dati) - progetto.pezzi.indexOf(b.dati));
  };
  const spegni = () => {
    if (!vivo) return;
    vivo.vivo = false;
    vivo.el.classList.remove('viva');
    if (vivo.clip) vivo.el.pause();
    if (vivo.vimeo) vivo.di('pause');
    vivo = null;
  };
  const accendi = pezzo => {
    if (pezzo === vivo) return;
    spegni();
    vivo = pezzo;
    pezzo.vivo = true;
    pezzo.visto = ++turno;
    if (pezzo.clip) { pezzo.el.currentTime = 0; pezzo.el.play().catch(() => {}); }
    if (pezzo.vimeo) pezzo.di('play');
    pezzo.el.classList.add('viva');
    cambio(pezzo);
  };
  const prossimo = tipo => pezzi.filter(p => p.pronto && p.video === (tipo === 'video')).sort((a, b) => a.visto - b.visto || pezzi.indexOf(a) - pezzi.indexOf(b))[0];
  const avanza = () => {
    clearTimeout(timer);
    if (!attiva) return;
    const video = prossimo('video'), immagine = prossimo('foto');
    const scelto = video && (!vistoVideo || fotoDiFila >= 2 || !immagine) ? video : immagine;
    if (!scelto) { timer = setTimeout(avanza, 50); return; }
    accendi(scelto);
    scatola.classList.add('piena');
    if (scelto.video) { vistoVideo = true; fotoDiFila = 0; } else fotoDiFila++;
    const lunga = scelto.clip && scelto.el.duration ? Math.min(TEMPI.video, scelto.el.duration * 1000 - 60) : TEMPI.video;
    timer = setTimeout(avanza, scelto.video ? lunga : TEMPI.foto);
  };

  // Il resto si carica solo se ci si ferma sul titolo, un pezzo alla volta
  const completa = () => {
    attese.forEach(clearTimeout);
    attese = progetto.pezzi.filter(p => !primi.includes(p)).map((p, i) => setTimeout(() => crea([p]), 250 + i * 150));
  };

  return {
    prepara: () => crea(primi),
    pronta: () => pezzi.some(p => p.pronto),
    completa,
    parti: (breve = false) => {   // breve = di passaggio nella rotazione: bastano i primi contenuti, o tutti se sono solo immagini
      if (attiva) return;
      attiva = true;
      vistoVideo = false;
      fotoDiFila = 0;
      crea(primi);
      avanza();
      if (!breve || primi.length < 2) completa();
      if (calmo.matches) clearTimeout(timer);   // chi ha chiesto meno movimento vede un contenuto solo
    },
    ferma: () => {
      attiva = false;
      clearTimeout(timer);
      attese.forEach(clearTimeout);
      spegni();
      scatola.classList.remove('piena');
    }
  };
};


// ---------------------------------------------------------------- L'elenco e la sovrapposizione
// Come sui numeri di Carlotta Bacchini: passando su un titolo il progetto compare di colpo a tutta grandezza,
// sotto la frase e sotto l'elenco, che si invertono

const scena = document.querySelector('.scena');

const scritte = [...righeElenco, ...parole];

// Sui grigi medi l'inversione da sola non si legge: per ogni titolo e ogni riga della frase si prova qualche tinta e si tiene quella
// che stacca di più da ciò che ha sotto. I video di Vimeo non si possono leggere: la loro tinta è scritta in cima
const TINTE = [222, 255, 176, 144, 112, 80];
const curva = Float32Array.from({ length: 256 }, (_, v) => (v / 255) ** 2.2);
const luce = (r, g, b) => .2126 * curva[r] + .7152 * curva[g] + .0722 * curva[b] + .05;
let letto, rileggi;
const tingi = () => {
  const punti = letto?.punti;
  if (!punti) return;
  const q = scena.getBoundingClientRect(), z = tela.width / q.width;
  const gruppi = new Map();   // un titolo, o le parole che stanno sulla stessa riga
  scritte.forEach(a => {
    if (!a.offsetWidth) return;   // le parole in più, spente nella versione attuale
    const b = a.getBoundingClientRect(), riga = a.parentElement === scritta ? Math.round(b.top) : a;
    if (!gruppi.has(riga)) gruppi.set(riga, []);
    gruppi.get(riga).push({ a, b });
  });
  gruppi.forEach(pezzi => {
    const voti = TINTE.map(() => 0);
    let quanti = 0;
    pezzi.forEach(({ b }) => {
      for (let y = Math.floor((b.top - q.top) * z); y < (b.bottom - q.top) * z; y++) {
        for (let x = Math.floor((b.left - q.left) * z); x < (b.right - q.left) * z; x++) {
          const fuori = x < 0 || y < 0 || x >= tela.width || y >= tela.height, i = (y * tela.width + x) * 4;
          const [r, g, u] = fuori ? [252, 252, 252] : [punti[i], punti[i + 1], punti[i + 2]];   // fuori dal progetto c'è il fondo
          const sotto = luce(r, g, u);
          TINTE.forEach((t, j) => {
            const sopra = luce(Math.abs(t - r), Math.abs(t - g), Math.abs(t - u));
            voti[j] += Math.log(Math.min(7, Math.max(sotto, sopra) / Math.min(sotto, sopra)));   // oltre 7 si legge comunque
          });
          quanti++;
        }
      }
    });
    const massimo = Math.max(...voti), migliore = voti.findIndex(v => v >= massimo - .1 * quanti);   // a parità, la tinta normale
    const ora = TINTE.indexOf(pezzi[0].a.tinta);
    if (ora >= 0 && voti[migliore] - voti[ora] < .18 * quanti) return;   // cambia solo se conviene davvero, così non sfarfalla
    const t = TINTE[migliore];
    pezzi.forEach(({ a }) => { a.tinta = t; a.style.color = `rgb(${t} ${t} ${t})`; });
  });
};
const schiarisci = pezzo => {
  clearInterval(rileggi);
  letto = pezzo;
  scritte.forEach(a => { a.tinta = 0; if (!pezzo) a.style.color = ''; else if (pezzo.vimeo) a.style.color = `rgb(${pezzo.tinta} ${pezzo.tinta} ${pezzo.tinta})`; });
  if (!pezzo || pezzo.vimeo) return;
  tingi();
  if (pezzo.clip) rileggi = setInterval(() => campiona(pezzo, pezzo.el).then(() => { if (letto === pezzo) tingi(); }), 700);
};

const ruote = PROGETTI.map(p => {
  const scatola = document.createElement('div');
  scena.append(scatola);
  return ruota(scatola, p, pezzo => { if (!alternativa) schiarisci(pezzo); });   // nell'alternativa niente passa sopra i progetti
});
let aperto = -1, alternativa = false;
righeElenco[0].classList.add('acceso');
export const apriProgetto = (i, breve = false) => {
  if (i === aperto) return;
  if (aperto >= 0) ruote[aperto].ferma();
  schiarisci(null);
  aperto = i;
  document.querySelector('main').classList.toggle('in-scena', i >= 0 && !alternativa);
  if (i < 0) return;
  righeElenco.forEach((a, n) => a.classList.toggle('acceso', n === i));   // uscendo resta acceso l'ultimo indicato
  ruote[i].parti(breve);
};
righeElenco.forEach((a, i) => {
  a.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') indica(i); });
  a.addEventListener('focus', () => { if (a.matches(':focus-visible')) indica(i); });
  a.addEventListener('blur', lascia);
});
document.querySelector('.elenco').addEventListener('pointerleave', lascia);

// ---------------------------------------------------------------- La versione alternativa: i progetti scelti girano da soli
// Passando su un titolo la rotazione si ferma su quel progetto e ne mostra tutti i contenuti; uscendo riprende da lì

let orologio, scelti = ROTAZIONE;
const gira = (fra = TEMPI.progetto) => {
  clearTimeout(orologio);
  if (alternativa && !casa.hidden && !calmo.matches) orologio = setTimeout(() => {
    const dopo = scelti.find(n => n - 1 > aperto) ?? scelti[0];
    if (dopo - 1 === aperto) return gira();
    ruote[dopo - 1].prepara();
    if (!ruote[dopo - 1].pronta()) return gira(200);   // finché il prossimo non è pronto resta quello di adesso
    apriProgetto(dopo - 1, true);
    gira();
  }, fra);
};
function indica(i) {
  clearTimeout(orologio);
  if (alternativa && i === aperto) ruote[i].completa();
  apriProgetto(i);
}
function lascia() {
  if (casa.inert) return;   // si sta aprendo una scheda
  if (alternativa) gira(TEMPI.progetto / 2); else apriProgetto(-1);
}
const cambiaVersione = () => {
  const accesa = document.body.classList.contains('alternativa');
  if (accesa === alternativa) return;
  apriProgetto(-1);
  alternativa = accesa;
  clearTimeout(orologio);
  if (accesa && !casa.hidden) { apriProgetto(scelti[0] - 1, true); gira(); }
};
new MutationObserver(cambiaVersione).observe(document.body, { attributes: true, attributeFilter: ['class'] });

// Quando una scheda copre la home si ferma tutto; tornando si riparte dallo stesso progetto
let ripresa = 0;
casa.addEventListener('coperta', () => { ripresa = Math.max(0, aperto); clearTimeout(orologio); apriProgetto(-1); });
casa.addEventListener('scoperta', () => { if (alternativa) { apriProgetto(ripresa, true); gira(); } });

cambiaVersione();

// A pagina ferma si caricano in anticipo il primo video e la prima immagine di ogni progetto, così al primo passaggio sono già lì
const anticipa = () => ruote.forEach((r, i) => setTimeout(r.prepara, i * 250));
if (document.readyState === 'complete') setTimeout(anticipa, 600); else addEventListener('load', () => setTimeout(anticipa, 600));

