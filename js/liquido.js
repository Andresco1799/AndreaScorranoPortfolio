// Le lettere liquide delle frasi grandi, in home e nelle schede. Si carica dopo cornice.js.
// Attorno al cursore l'inchiostro si scioglie e le lettere vicine si fondono.
// Nella macchia (un alone attorno al cursore) il testo nitido lascia il posto a quello sfocato, e una soglia ne ricava di nuovo un bordo netto.
// Per restare leggero il filtro non lavora su tutta la frase ma solo in una lente, un quadratino che segue il cursore:
// dentro ha una copia delle stesse parole nello stesso punto, e lì sotto le parole vere sono ritagliate via.
// Le misure sono in corpi del testo; quanto si scioglie dipende dal peso, dal Thin al Bold
const LIQUIDO = { alone: .7, sfoca: [.03, .075], colla: [.3, .22], ritardo: .16 };
const lenti = new Set();
// La frase viene divisa in parole, se non lo è già, e riceve la sua lente
const liquida = frase => {
  if (!frase.querySelector('.scritta')) frase.innerHTML = `<span class="scritta">${frase.textContent.trim().split(/\s+/).map(parola => `<span>${parola}</span>`).join(' ')}</span>`;
  const scritta = frase.querySelector('.scritta'), nome = 'liquido-' + ++liquida.quante;
  frase.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <filter id="${nome}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse">
      <feFlood class="macchia" result="macchia"/>
      <feGaussianBlur class="sfuma tutto" in="macchia" result="alone"/>
      <feGaussianBlur class="sfoca tutto" in="SourceAlpha" result="sfocato"/>
      <feComposite class="tutto" in="SourceAlpha" in2="alone" operator="arithmetic" k1="-1" k2="1" result="nitido"/>
      <feComposite class="colla tutto" in="sfocato" in2="alone" operator="arithmetic" k1="1" result="sciolto"/>
      <feComposite class="tutto" in="nitido" in2="sciolto" operator="arithmetic" k2="1" k3="1"/>
      <feComponentTransfer class="tutto" result="forma"><feFuncA type="linear" slope="10" intercept="-4.5"/></feComponentTransfer>
      <feFlood class="tinta tutto"/>
      <feComposite class="tutto" in2="forma" operator="in" result="inchiostro"/>
      <feComponentTransfer class="tutto" in="alone" result="zona"><feFuncA type="linear" slope="4"/></feComponentTransfer>
      <feComposite class="tutto" in="inchiostro" in2="zona" operator="in" result="dentro"/>
      <feComposite class="tutto" in="SourceGraphic" in2="zona" operator="out" result="fuori"/>
      <feComposite class="tutto" in="dentro" in2="fuori" operator="arithmetic" k2="1" k3="1"/>
    </filter></svg>`);
  const el = document.createElement('span'), copia = scritta.cloneNode(true);
  el.className = 'lente';
  el.setAttribute('aria-hidden', 'true');
  el.append(copia);
  frase.append(el);
  lenti.add({ frase, scritta, el, copia, nome, filtro: frase.querySelector('filter'), x: 0, y: 0, forza: 0, lato: 0, misure: '' });
};
liquida.quante = 0;
// Il filtro si regola solo quando cambiano corpo, peso o larghezza: muovendosi, si sposta la lente e basta
const regola = (l, corpo, peso, larga, colore) => {
  const misure = [corpo, peso, larga, colore].join();
  if (misure === l.misure) return;
  l.misure = misure;
  const metti = (chi, valori) => chi.forEach(e => Object.entries(valori).forEach(([nome, v]) => e.setAttribute(nome, v)));
  const pezzo = nome => l.filtro.querySelectorAll('.' + nome), fra = ([a, b]) => a + (b - a) * Math.min(1, Math.max(0, (peso - 100) / 600));
  const r = corpo * LIQUIDO.alone, lato = l.lato = 2 * Math.ceil(r * 2);   // al bordo l'alone è ormai svanito
  metti([l.filtro, ...pezzo('tutto')], { x: 0, y: 0, width: lato, height: lato });
  metti(pezzo('macchia'), { x: lato / 2 - r, y: lato / 2 - r, width: 2 * r, height: 2 * r });
  metti(pezzo('sfuma'), { stdDeviation: r * .42 });
  metti(pezzo('sfoca'), { stdDeviation: corpo * fra(LIQUIDO.sfoca) });
  metti(pezzo('colla'), { k3: fra(LIQUIDO.colla) });
  metti(pezzo('tinta'), { 'flood-color': colore });
  Object.assign(l.el.style, { width: lato + 'px', height: lato + 'px', filter: `url(#${l.nome})` });
  l.copia.style.width = larga + 'px';
  // Di quanto spostare la copia perché cada esattamente sulle parole vere
  Object.assign(l.el.style, { display: 'block', translate: '0px 0px' });
  l.copia.style.translate = '0px 0px';
  const vera = l.scritta.lastElementChild.getBoundingClientRect(), doppia = l.copia.lastElementChild.getBoundingClientRect();
  l.dx = vera.left - doppia.left;
  l.dy = vera.top - doppia.top;
};
const sciogli = (l, dt) => {
  const { frase, scritta } = l;
  if (!frase.isConnected) { lenti.delete(l); return false; }   // la sua scheda è stata chiusa
  const area = frase.getBoundingClientRect(), x = punta.x - area.left, y = punta.y - area.top, bordo = 20;
  const sopra = punta.presente && area.width && !frase.closest('[inert], .sale') && x > -bordo && x < area.width + bordo && y > -bordo && y < area.height + bordo;
  if (!sopra && !l.forza) return false;
  if (!l.forza) { l.x = x; l.y = y; }   // entrando nasce sotto al cursore
  const segui = 1 - (1 - LIQUIDO.ritardo) ** dt;
  l.x += (x - l.x) * segui;
  l.y += (y - l.y) * segui;
  l.forza += ((sopra ? 1 : 0) - l.forza) * (1 - .88 ** dt);
  if (!sopra && l.forza < .02 || frase.parentElement.classList.contains('in-scena')) {   // con un progetto aperto le lettere restano ferme
    l.forza = 0;
    l.el.style.display = scritta.style.clipPath = '';
    return false;
  }
  const stile = getComputedStyle(frase);
  if (stile.visibility === 'hidden') { l.forza = 0; return false; }   // frase spenta
  regola(l, parseFloat(stile.fontSize), +stile.fontWeight, area.width, stile.color);
  // La lente cade sempre su pixel interi: così fra copia e parole vere non si vede la giunta
  const a = Math.round(area.left + l.x - l.lato / 2) - area.left, b = Math.round(area.top + l.y - l.lato / 2) - area.top, c = a + l.lato, d = b + l.lato;
  l.filtro.firstElementChild.setAttribute('flood-opacity', l.forza.toFixed(2));
  l.el.style.display = 'block';
  l.el.style.translate = `${a}px ${b}px`;
  l.copia.style.translate = `${l.dx - a}px ${l.dy - b}px`;
  scritta.style.clipPath = `path(evenodd, "M-99 -99H${area.width + 99}V${area.height + 99}H-99ZM${a} ${b}H${c}V${d}H${a}Z")`;
  return Math.abs(x - l.x) + Math.abs(y - l.y) > .2 || Math.abs((sopra ? 1 : 0) - l.forza) > .004;
};

// Il giro di fotogrammi si ferma quando le lettere sono ferme
let giro = 0, prima = 0;
const sciolgono = ora => {
  const dt = Math.min(4, Math.max(0, ora - prima) / 16.7);   // 1 = un fotogramma a 60 al secondo
  prima = ora;
  let ancora = false;
  lenti.forEach(l => { if (sciogli(l, dt)) ancora = true; });
  giro = ancora ? requestAnimationFrame(sciolgono) : 0;
};
const sveglia = () => { if (lenti.size && !giro && !calmo.matches) { prima = performance.now(); giro = requestAnimationFrame(sciolgono); } };
addEventListener('pointermove', sveglia);
addEventListener('scroll', sveglia, { passive: true });   // scorrendo, sotto al cursore fermo passa altro testo
document.documentElement.addEventListener('mouseleave', sveglia);
