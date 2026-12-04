import './style.css';

// ---------- data ----------

type Option = { id: string; label: string; note: string; swatch: string };

const fillings: (Option & { dots: string[]; sweet?: boolean })[] = [
  { id: 'ruskie', label: 'Ruskie', note: 'potato & twaróg', swatch: '#f1e2b3', dots: ['#e8d49a', '#fff6dc', '#c9b37a'] },
  { id: 'kapusta', label: 'Kapusta z grzybami', note: 'sauerkraut & mushroom', swatch: '#c8b06b', dots: ['#7a5a32', '#e0d08a', '#5a4024'] },
  { id: 'mieso', label: 'Z mięsem', note: 'meat', swatch: '#8a5a44', dots: ['#6b3f2c', '#a8705a', '#4d2a1d'] },
  { id: 'jagody', label: 'Z jagodami', note: 'blueberry, sweet', swatch: '#3c3a7a', dots: ['#2a2860', '#5a58a8', '#7e3a7a'], sweet: true },
  { id: 'czekolada', label: 'Advent calendar chocolate', note: 'all 24 at once', swatch: '#5a3420', dots: ['#3e2214', '#7a4a2c', '#c9a24a'], sweet: true },
];

const doughs: Option[] = [
  { id: 'classic', label: 'Classic', note: 'flour, water, babcia', swatch: '#f6e9cf' },
  { id: 'beet', label: 'Beetroot pink', note: 'barszcz-adjacent', swatch: '#e98aa6' },
  { id: 'spinach', label: 'Spinach green', note: 'technically a vegetable', swatch: '#9cc97a' },
  { id: 'turmeric', label: 'Turmeric gold', note: 'wellness pieróg', swatch: '#f2c94c' },
  { id: 'ink', label: 'Squid-ink black', note: 'for goth Wigilia', swatch: '#2b2b33' },
];

const pleats: Option[] = [
  { id: 'pinch', label: 'Classic pinch', note: 'neat, flat rim', swatch: '' },
  { id: 'fork', label: 'Fork crimp', note: 'the shortcut', swatch: '' },
  { id: 'rope', label: 'Rope twist', note: 'falbanka, show-off', swatch: '' },
  { id: 'squish', label: 'Lazy squish', note: 'it will hold. probably', swatch: '' },
];

const cooks: Option[] = [
  { id: 'boil', label: 'Boil', note: 'until they float', swatch: '' },
  { id: 'fry', label: 'Fry', note: 'golden, in butter', swatch: '' },
];

const toppings: Option[] = [
  { id: 'cream', label: 'Sour cream', note: 'śmietana', swatch: '#fbfaf4' },
  { id: 'onion', label: 'Fried onions', note: 'cebulka', swatch: '#b5732e' },
  { id: 'bacon', label: 'Bacon bits', note: 'skwarki', swatch: '#c0605a' },
];

type State = {
  step: number;
  filling: string;
  dough: string;
  pleat: string;
  cook: string;
  toppings: Set<string>;
  cooking: boolean;
  served: boolean;
};

const fresh = (): State => ({
  step: 0,
  filling: '',
  dough: '',
  pleat: '',
  cook: '',
  toppings: new Set(),
  cooking: false,
  served: false,
});

let state = fresh();
const plate: { dough: string; cook: string }[] = [];

const steps = ['Filling', 'Dough', 'Pleat', 'Cook', 'Toppings'];

// ---------- helpers ----------

const find = <T extends Option>(list: T[], id: string): T | undefined => list.find((o) => o.id === id);

// Small seeded random, so a pieróg looks the same on every redraw.
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const shade = (hex: string, amount: number): string => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amount * 255)));
  const r = c((n >> 16) & 255);
  const g = c((n >> 8) & 255);
  const b = c(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
};

// The folded pieróg: a half-moon, rounded edge on top.
const CX = 200;
const CY = 200;
const RX = 125;
const RY = 112;
const arcPoint = (t: number, inset = 0): [number, number] => [
  CX + (RX - inset) * Math.cos(t),
  CY - (RY - inset) * Math.sin(t),
];
const BODY = `M${CX - RX} ${CY} A${RX} ${RY} 0 0 1 ${CX + RX} ${CY} Q${CX} ${CY + 26} ${CX - RX} ${CY} Z`;

// ---------- drawing ----------

function drawFillingBlob(fillId: string, cx: number, cy: number, r: number): string {
  const f = find(fillings, fillId);
  if (!f) return '';
  const rand = rng(fillId.length * 977 + 13);
  let pts = '';
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.82 + rand() * 0.28);
    pts += `${i === 0 ? 'M' : 'L'}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * 0.8 * Math.sin(a)).toFixed(1)} `;
  }
  let dots = '';
  for (let i = 0; i < 26; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * r * 0.75;
    const col = f.dots[i % f.dots.length];
    const size = fillId === 'jagody' ? 6 + rand() * 4 : 2 + rand() * 3.5;
    dots += `<circle cx="${(cx + d * Math.cos(a)).toFixed(1)}" cy="${(cy + d * 0.8 * Math.sin(a)).toFixed(1)}" r="${size.toFixed(1)}" fill="${col}" opacity=".9"/>`;
  }
  return `<path d="${pts}Z" fill="${f.swatch}" stroke="${shade(f.swatch, -0.15)}" stroke-width="2"/>${dots}`;
}

function drawOpen(): string {
  const dough = find(doughs, state.dough)?.swatch ?? '#efe4cc';
  const flourOnly = !state.dough;
  return `
    <g class="pop">
      <ellipse cx="200" cy="175" rx="140" ry="122" fill="${flourOnly ? 'none' : dough}"
        stroke="${flourOnly ? '#bfae8a' : shade(dough, -0.12)}" stroke-width="3" ${flourOnly ? 'stroke-dasharray="8 8"' : ''}/>
      ${flourOnly ? '<text x="200" y="70" text-anchor="middle" class="hint">dough goes here (next step)</text>' : ''}
      ${drawFillingBlob(state.filling, 200, 175, 62)}
    </g>`;
}

function drawPleat(dough: string): string {
  const edge = shade(dough, -0.14);
  const light = shade(dough, 0.06);
  let out = '';
  const steps = 22;
  if (state.pleat === 'pinch') {
    out += `<path d="M${CX - RX + 4} ${CY} A${RX - 4} ${RY - 4} 0 0 1 ${CX + RX - 4} ${CY}" fill="none" stroke="${light}" stroke-width="16" stroke-linecap="round"/>`;
    out += `<path d="M${CX - RX + 14} ${CY} A${RX - 14} ${RY - 14} 0 0 1 ${CX + RX - 14} ${CY}" fill="none" stroke="${edge}" stroke-width="2"/>`;
  } else if (state.pleat === 'fork') {
    for (let i = 1; i < steps * 1.6; i++) {
      const t = (i / (steps * 1.6)) * Math.PI;
      const [x1, y1] = arcPoint(t, 2);
      const [x2, y2] = arcPoint(t, 18);
      out += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${edge}" stroke-width="2.4" stroke-linecap="round"/>`;
    }
  } else if (state.pleat === 'rope') {
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI;
      const [x, y] = arcPoint(t, 6);
      const rot = (-t * 180) / Math.PI + 90 + 35;
      out += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="12" ry="7" transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${light}" stroke="${edge}" stroke-width="2"/>`;
    }
  } else if (state.pleat === 'squish') {
    const rand = rng(42);
    let d = '';
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * Math.PI;
      const [x, y] = arcPoint(t, 10 + (rand() - 0.5) * 16);
      d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    out += `<path d="${d}" fill="none" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/>`;
    // filling escaping
    const f = find(fillings, state.filling);
    if (f) {
      out += `<path d="M${CX + 70} ${CY - 88} q 10 -16 22 -4 q 6 10 -6 16 q -10 4 -16 -12Z" fill="${f.swatch}" stroke="${shade(f.swatch, -0.2)}" stroke-width="1.5"/>`;
    }
  }
  return out;
}

function drawCookFinish(): string {
  if (state.cook === 'boil') {
    return `
      <path d="${BODY}" fill="url(#gloss)" />
      <ellipse cx="${CX - 40}" cy="${CY - 60}" rx="38" ry="12" fill="#fff" opacity=".45" transform="rotate(-24 ${CX - 40} ${CY - 60})"/>`;
  }
  if (state.cook === 'fry') {
    const rand = rng(7);
    let spots = '';
    for (let i = 0; i < 18; i++) {
      const x = CX - 90 + rand() * 180;
      const y = CY - 70 + rand() * 75;
      spots += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(8 + rand() * 18).toFixed(1)}" ry="${(5 + rand() * 9).toFixed(1)}" fill="${i % 3 ? '#c27a1e' : '#8f4f10'}" opacity="${(0.25 + rand() * 0.25).toFixed(2)}"/>`;
    }
    return `<g clip-path="url(#bodyClip)">${spots}<path d="${BODY}" fill="url(#fryEdge)"/></g>`;
  }
  return '';
}

function drawToppings(): string {
  let out = '';
  if (state.toppings.has('cream')) {
    out += `
      <g class="pop">
        <path d="M150 128 c -10 -26 30 -40 52 -30 c 20 -16 58 -2 52 22 c 14 10 4 32 -16 30 c -14 14 -50 12 -60 0 c -22 6 -40 -8 -28 -22Z"
          fill="#fbfaf4" stroke="#ddd8c8" stroke-width="2"/>
        <path d="M172 112 c 10 -8 26 -8 34 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/>
      </g>`;
  }
  if (state.toppings.has('onion')) {
    const rand = rng(99);
    let s = '';
    for (let i = 0; i < 26; i++) {
      const x = 110 + rand() * 180;
      const y = 95 + rand() * 75;
      const a = rand() * 360;
      s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)} q 8 -7 16 0" transform="rotate(${a.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})" stroke="${i % 3 ? '#a8641f' : '#d39a48'}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    }
    out += `<g class="pop">${s}</g>`;
  }
  if (state.toppings.has('bacon')) {
    const rand = rng(1234);
    let s = '';
    for (let i = 0; i < 14; i++) {
      const x = 115 + rand() * 170;
      const y = 92 + rand() * 78;
      const a = rand() * 60 - 30;
      s += `<g transform="rotate(${a.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"><rect x="${(x - 6).toFixed(1)}" y="${(y - 5).toFixed(1)}" width="12" height="10" rx="3" fill="#b4524a"/><rect x="${(x - 6).toFixed(1)}" y="${(y - 1).toFixed(1)}" width="12" height="3" fill="#f2d2b8"/></g>`;
    }
    out += `<g class="pop">${s}</g>`;
  }
  return out;
}

function drawFolded(): string {
  const dough = find(doughs, state.dough)?.swatch ?? '#f6e9cf';
  return `
    <g class="fold">
      <path d="${BODY}" fill="${dough}" stroke="${shade(dough, -0.18)}" stroke-width="3"/>
      <path d="M${CX - RX + 18} ${CY + 4} Q${CX} ${CY + 24} ${CX + RX - 18} ${CY + 4}" fill="none" stroke="${shade(dough, -0.08)}" stroke-width="3"/>
      ${drawPleat(dough)}
      ${drawCookFinish()}
    </g>
    ${drawToppings()}`;
}

function drawPot(): string {
  let bubbles = '';
  for (let i = 0; i < 10; i++) {
    bubbles += `<circle class="bubble" style="animation-delay:${(i * 0.17).toFixed(2)}s" cx="${70 + i * 28}" cy="250" r="${4 + (i % 3) * 2}" fill="none" stroke="#bfe2f2" stroke-width="2"/>`;
  }
  return `
    <rect x="30" y="90" width="340" height="190" rx="24" fill="#6f7d8a"/>
    <rect x="40" y="100" width="320" height="170" rx="18" fill="#8fc9e6"/>
    <rect x="10" y="110" width="30" height="14" rx="7" fill="#55606b"/><rect x="360" y="110" width="30" height="14" rx="7" fill="#55606b"/>
    <g class="bob" transform="translate(0 30) scale(.8) translate(50 20)">${drawFolded()}</g>
    ${bubbles}
    <rect x="40" y="100" width="320" height="170" rx="18" fill="#8fc9e6" opacity=".35"/>`;
}

function drawPan(): string {
  let sizzle = '';
  for (let i = 0; i < 12; i++) {
    sizzle += `<path class="sizzle" style="animation-delay:${(i * 0.13).toFixed(2)}s" d="M${70 + i * 24} 170 q 5 -10 0 -20 q -5 -10 0 -20" stroke="#fff" stroke-width="2" fill="none" opacity=".7"/>`;
  }
  return `
    <rect x="320" y="200" width="80" height="18" rx="9" fill="#333"/>
    <ellipse cx="190" cy="215" rx="160" ry="60" fill="#2c2c30"/>
    <ellipse cx="190" cy="208" rx="145" ry="50" fill="#45454c"/>
    <ellipse cx="190" cy="210" rx="120" ry="36" fill="#e9c46a" opacity=".55"/>
    <g class="sizzle-wobble" transform="translate(-10 30) scale(.8) translate(50 10)">${drawFolded()}</g>
    ${sizzle}`;
}

function drawScene(): string {
  const defs = `
    <defs>
      <clipPath id="bodyClip"><path d="${BODY}"/></clipPath>
      <radialGradient id="gloss" cx="40%" cy="30%" r="70%">
        <stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".6" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".06"/>
      </radialGradient>
      <radialGradient id="fryEdge" cx="50%" cy="80%" r="75%">
        <stop offset=".55" stop-color="#c77b25" stop-opacity="0"/><stop offset="1" stop-color="#7a3d0a" stop-opacity=".55"/>
      </radialGradient>
    </defs>`;
  let body = '';
  if (state.cooking) {
    body = state.cook === 'boil' ? drawPot() : drawPan();
  } else {
    const board = state.step < 3 && !state.served;
    body = board
      ? `<rect x="20" y="40" width="360" height="270" rx="26" fill="#d9a86a"/><rect x="20" y="40" width="360" height="270" rx="26" fill="url(#grain)" opacity=".25"/>`
      : `<ellipse cx="200" cy="200" rx="185" ry="95" fill="#fff" stroke="#d8dbe3" stroke-width="4"/><ellipse cx="200" cy="200" rx="150" ry="72" fill="none" stroke="#2f5fa8" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>`;
    body += state.step < 2 ? drawOpen() : drawFolded();
  }
  return `<svg viewBox="0 0 400 330" role="img" aria-label="Your pieróg">${defs}
    <defs><pattern id="grain" width="40" height="12" patternUnits="userSpaceOnUse"><path d="M0 6 q 10 -4 20 0 t 20 0" stroke="#7a4a1e" fill="none"/></pattern></defs>
    ${body}</svg>`;
}

// ---------- verdict ----------

function verdict(): { name: string; quote: string; stars: number } {
  const f = find(fillings, state.filling)!;
  const d = find(doughs, state.dough)!;
  const p = find(pleats, state.pleat)!;
  const tops = [...state.toppings];
  const name = `${d.id === 'classic' ? '' : d.label + ' '}${f.label}, ${p.label.toLowerCase()}, ${state.cook === 'boil' ? 'boiled' : 'fried'}${tops.length ? ', with ' + tops.map((t) => find(toppings, t)!.label.toLowerCase()).join(' & ') : ', naked'}`;

  let stars = 4;
  const notes: string[] = [];
  if (f.sweet && (state.toppings.has('bacon') || state.toppings.has('onion'))) {
    stars -= 2;
    notes.push(`${f.id === 'czekolada' ? 'Chocolate' : 'Blueberries'} with ${state.toppings.has('bacon') ? 'skwarki' : 'onions'}? Babcia has gone to lie down.`);
  }
  if (f.sweet && state.toppings.has('cream') && !state.toppings.has('bacon') && !state.toppings.has('onion')) {
    stars += 1;
    notes.push('Śmietana and sugar on sweet pierogi. Correct. Babcia nods.');
  }
  if (!f.sweet && state.toppings.has('onion') && state.toppings.has('bacon')) {
    stars += 1;
    notes.push('Cebulka AND skwarki. This is how wars are won.');
  }
  if (f.id === 'czekolada') notes.push('You ate the whole Advent calendar on 4 December. Bold.');
  if (d.id === 'ink') notes.push('"Is it burnt?" asks every uncle at the table.');
  if (d.id === 'beet') notes.push('Pink pierogi: Instagram loves it, Babcia is suspicious.');
  if (p.id === 'squish') {
    stars -= 1;
    notes.push('It leaked in the pot. The water is now filling soup.');
  }
  if (p.id === 'rope') {
    stars += 1;
    notes.push('Rope pleat! Babcia is telling the neighbours about you.');
  }
  if (p.id === 'fork') notes.push('Fork crimp. Babcia saw. Babcia said nothing. Loudly.');
  if (state.cook === 'fry' && f.id === 'ruskie') notes.push('Fried ruskie, the morning-after-Wigilia classic.');
  if (state.cook === 'boil' && tops.length === 0) {
    stars -= 1;
    notes.push('Boiled and naked. Like a hospital pieróg.');
  }
  if (tops.length === 3) notes.push('All three toppings. A cardiologist somewhere felt a chill.');
  if (notes.length === 0) notes.push('Solid. Respectable. Babcia asks if you are eating enough.');
  stars = Math.max(1, Math.min(5, stars));
  return { name, quote: notes.slice(0, 3).join(' '), stars };
}

// ---------- UI ----------

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

function optionButtons(list: Option[], selected: (id: string) => boolean, kind: string, extra = ''): string {
  return `<div class="options ${extra}">${list
    .map(
      (o) => `<button class="opt ${selected(o.id) ? 'on' : ''}" data-kind="${kind}" data-id="${o.id}" aria-pressed="${selected(o.id)}">
        ${o.swatch ? `<span class="sw" style="background:${o.swatch}"></span>` : `<span class="sw icon">${icon(kind, o.id)}</span>`}
        <span class="txt"><b>${o.label}</b><small>${o.note}</small></span>
      </button>`,
    )
    .join('')}</div>`;
}

function icon(kind: string, id: string): string {
  if (kind === 'cook') return id === 'boil' ? '♨' : '🍳';
  const m: Record<string, string> = { pinch: '◠', fork: '⋔', rope: '∿', squish: '〰' };
  return m[id] ?? '';
}

function panel(): string {
  if (state.served) {
    const v = verdict();
    return `
      <h2>Babcia's verdict</h2>
      <p class="name">${v.name}</p>
      <p class="stars" aria-label="${v.stars} of 5">${'★'.repeat(v.stars)}<span>${'★'.repeat(5 - v.stars)}</span></p>
      <p class="quote">${v.quote}</p>
      <div class="nav"><button class="primary" data-act="again">Make another pieróg</button></div>
      ${plate.length > 1 ? `<p class="count">On your plate: ${plate.length} pierogi. ${plate.length >= 12 ? 'That is a Wigilia portion.' : ''}</p>` : ''}`;
  }
  if (state.cooking) {
    return `<h2>${state.cook === 'boil' ? 'Boiling…' : 'Frying…'}</h2><p class="quote">${state.cook === 'boil' ? 'Wait until it floats. Do not walk away. Babcia is watching.' : 'Tssssss. Butter everywhere.'}</p>`;
  }
  const s = state.step;
  let body = '';
  let ready = false;
  if (s === 0) {
    body = optionButtons(fillings, (id) => state.filling === id, 'filling');
    ready = !!state.filling;
  } else if (s === 1) {
    body = optionButtons(doughs, (id) => state.dough === id, 'dough');
    ready = !!state.dough;
  } else if (s === 2) {
    body = optionButtons(pleats, (id) => state.pleat === id, 'pleat');
    ready = !!state.pleat;
  } else if (s === 3) {
    body = optionButtons(cooks, (id) => state.cook === id, 'cook', 'two');
    ready = !!state.cook;
  } else {
    body = `<p class="sub">Pick as many as you dare.</p>` + optionButtons(toppings, (id) => state.toppings.has(id), 'topping');
    ready = true;
  }
  const titles = ['Choose a filling', 'Pick the dough', 'Pleat the top', 'Boil or fry?', 'Toppings'];
  return `
    <ol class="progress">${steps.map((t, i) => `<li class="${i < s ? 'done' : i === s ? 'now' : ''}">${t}</li>`).join('')}</ol>
    <h2>${titles[s]}</h2>
    ${body}
    <div class="nav">
      ${s > 0 ? '<button data-act="back">Back</button>' : '<span></span>'}
      <button class="primary" data-act="next" ${ready ? '' : 'disabled'}>${s === 3 ? (state.cook === 'fry' ? 'Into the pan' : state.cook === 'boil' ? 'Into the pot' : 'Cook it') : s === 4 ? 'Serve to Babcia' : 'Next'}</button>
    </div>`;
}

function render(): void {
  app!.innerHTML = `
    <header>
      <h1>Pierogi Workshop</h1>
      <p>Make your own pieróg. Babcia will judge it.</p>
    </header>
    <section class="board">
      <div class="stage">${drawScene()}</div>
      <div class="panel">${panel()}</div>
    </section>`;
}

app.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
  if (!btn || btn.disabled) return;
  const kind = btn.dataset.kind;
  const id = btn.dataset.id ?? '';
  if (kind === 'filling') state.filling = id;
  if (kind === 'dough') state.dough = id;
  if (kind === 'pleat') state.pleat = id;
  if (kind === 'cook') state.cook = id;
  if (kind === 'topping') {
    if (state.toppings.has(id)) state.toppings.delete(id);
    else state.toppings.add(id);
  }
  const act = btn.dataset.act;
  if (act === 'back') state.step = Math.max(0, state.step - 1);
  if (act === 'next') {
    if (state.step === 3) {
      state.cooking = true;
      render();
      window.setTimeout(() => {
        state.cooking = false;
        state.step = 4;
        render();
      }, 2200);
      return;
    }
    if (state.step === 4) {
      state.served = true;
      plate.push({ dough: state.dough, cook: state.cook });
    } else state.step += 1;
  }
  if (act === 'again') {
    state = fresh();
  }
  render();
});

render();
