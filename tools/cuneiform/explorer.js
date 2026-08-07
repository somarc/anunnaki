/* The Sign List — cuneiform explorer. Vanilla JS, data-driven from signs.json. */

const FOLD_MAP = {
  š: 'sh', Š: 'sh', ṣ: 's', ṭ: 't', ḫ: 'h', ĝ: 'g', Ĝ: 'g',
  á: 'a', à: 'a', â: 'a', ā: 'a',
  é: 'e', è: 'e', ê: 'e', ē: 'e',
  í: 'i', ì: 'i', î: 'i', ī: 'i',
  ú: 'u', ù: 'u', û: 'u', ū: 'u',
  '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9',
};

function fold(str) {
  return str.toLowerCase().replace(/[\u0080-\uffff]/g, (ch) => FOLD_MAP[ch] ?? ch);
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function haystack(sign) {
  const parts = [sign.name, sign.uname, ...sign.sum.flat(), ...sign.syll,
    ...sign.logo.flat(), sign.det || '', sign.note || ''];
  const raw = parts.join(' ');
  return `${raw.toLowerCase()} ${fold(raw)}`;
}

function renderDialog(sign, dialog, inner) {
  inner.textContent = '';
  const close = el('button', 'close', 'Close');
  close.addEventListener('click', () => dialog.close());
  const hero = el('p', 'glyph-hero', sign.glyph);
  hero.setAttribute('aria-hidden', 'true');
  const title = el('h3', null, sign.name);
  title.id = 'ex-dialog-title';
  const meta = el('p', 'meta', `${sign.cp} · cuneiform sign ${sign.uname.toLowerCase()}`);

  const dl = el('dl');
  const addRow = (label, contentNodes) => {
    dl.append(el('dt', null, label));
    const dd = el('dd');
    dd.append(...contentNodes);
    dl.append(dd);
  };

  addRow('Sumerian readings', sign.sum.map(([val, gloss], i) => {
    const span = el('span');
    span.append(el('em', 'val', val), ` — ${gloss}${i < sign.sum.length - 1 ? '; ' : ''}`);
    return span;
  }));
  if (sign.syll.length) {
    addRow('Akkadian syllabic values', [el('span', null, sign.syll.join(', '))]);
  }
  if (sign.logo.length) {
    addRow('Akkadian logographic use', sign.logo.map(([norm, gloss], i) => {
      const span = el('span');
      span.append(el('em', 'val', norm), ` — ${gloss}${i < sign.logo.length - 1 ? '; ' : ''}`);
      return span;
    }));
  }
  if (sign.det) addRow('As determinative', [el('span', null, sign.det)]);

  const note = sign.note ? el('p', 'note', sign.note) : null;

  const links = el('p', 'links');
  const wik = el('a', null, 'Wiktionary sign page');
  wik.href = `https://en.wiktionary.org/wiki/${encodeURIComponent(sign.glyph)}`;
  wik.rel = 'noopener';
  wik.target = '_blank';
  const epsd = el('a', null, 'ePSD2');
  epsd.href = 'https://oracc.museum.upenn.edu/epsd2/';
  epsd.rel = 'noopener';
  epsd.target = '_blank';
  const ogsl = el('a', null, 'OGSL sign list');
  ogsl.href = 'https://oracc.museum.upenn.edu/ogsl/';
  ogsl.rel = 'noopener';
  ogsl.target = '_blank';
  links.append(wik, epsd, ogsl);

  inner.append(close, hero, title, meta, dl);
  if (note) inner.append(note);
  inner.append(links);
  dialog.showModal();
}

async function init() {
  const res = await fetch('signs.json');
  const data = await res.json();

  // fill inline glyph placeholders <span class="cg" data-sign="NAME">
  const byName = new Map(data.signs.map((s) => [s.name, s]));
  const byUname = new Map(data.signs.map((s) => [s.uname, s]));
  document.querySelectorAll('[data-sign]').forEach((span) => {
    const key = span.dataset.sign;
    const sign = byName.get(key) || byUname.get(key)
      || data.signs.find((s) => s.uname === key || s.name === key);
    if (sign) {
      span.textContent = sign.glyph;
      span.title = `${sign.name} — ${sign.sum[0]?.[0] ?? ''}`;
    }
  });

  // ---- browser ----
  const grid = document.getElementById('ex-grid');
  const chipsBox = document.getElementById('ex-chips');
  const search = document.getElementById('ex-search');
  const count = document.getElementById('ex-count');
  const dialog = document.getElementById('ex-dialog');
  const inner = document.getElementById('ex-dialog-inner');
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  const state = { cat: null, q: '' };
  const indexed = data.signs.map((s) => ({ sign: s, hay: haystack(s) }));

  const cards = indexed.map(({ sign }) => {
    const card = el('button', 'ex-card');
    card.type = 'button';
    const glyph = el('span', 'glyph', sign.glyph);
    glyph.setAttribute('aria-hidden', 'true');
    card.append(
      glyph,
      el('span', 'name', sign.name),
      el('span', 'gloss', sign.sum[0][0]),
    );
    card.setAttribute('aria-label', `${sign.name}: ${sign.sum.map((r) => r[0]).join(', ')}`);
    card.addEventListener('click', () => renderDialog(sign, dialog, inner));
    return card;
  });

  function apply() {
    const q = fold(state.q.trim());
    let shown = 0;
    indexed.forEach(({ sign, hay }, i) => {
      const okCat = !state.cat || sign.cat === state.cat;
      const okQ = !q || hay.includes(q);
      cards[i].hidden = !(okCat && okQ);
      if (okCat && okQ) shown += 1;
    });
    const catLabel = state.cat ? ` in “${data.cats[state.cat]}”` : '';
    count.textContent = `${shown} of ${data.signs.length} signs${catLabel}`;
  }

  const allChip = el('button', 'ex-chip', 'All');
  allChip.type = 'button';
  allChip.setAttribute('aria-pressed', 'true');
  chipsBox.append(allChip);
  const chips = [allChip];
  Object.entries(data.cats).forEach(([key, label]) => {
    const chip = el('button', 'ex-chip', label);
    chip.type = 'button';
    chip.dataset.cat = key;
    chip.setAttribute('aria-pressed', 'false');
    chipsBox.append(chip);
    chips.push(chip);
  });
  chipsBox.addEventListener('click', (e) => {
    const chip = e.target.closest('.ex-chip');
    if (!chip) return;
    state.cat = chip.dataset.cat || null;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    apply();
  });
  search.addEventListener('input', () => { state.q = search.value; apply(); });

  grid.append(...cards);
  apply();

  // ---- compounds ----
  const compBox = document.getElementById('ex-compounds');
  data.compounds.forEach((c) => {
    const row = el('article', 'ex-compound');
    const glyphs = el('p', 'glyphs', c.glyphs);
    glyphs.setAttribute('aria-hidden', 'true');
    glyphs.style.margin = '0';
    const head = el('p');
    head.style.margin = '0';
    head.append(el('span', 'tr', c.tr), '  ·  ', el('strong', 'norm', c.norm));
    row.append(glyphs, head, el('p', 'd', c.d));
    compBox.append(row);
  });

  // ---- sentence ----
  const sentBox = document.getElementById('ex-sentence');
  const s = data.sentence;
  const line = el('div', 'ex-sentence-line');
  s.parts.forEach((p) => {
    const w = el('div', 'ex-word');
    const glyph = el('span', 'glyph', p.glyph);
    glyph.setAttribute('aria-hidden', 'true');
    w.append(glyph, el('span', 'tr', p.tr), el('span', 'gl', p.gloss));
    line.append(w);
  });
  sentBox.append(
    line,
    el('p', 'ex-sentence-norm', s.norm),
    el('p', 'ex-sentence-tr', s.tr),
    el('p', 'd', s.d),
  );

  // ---- numbers ----
  const numBox = document.getElementById('ex-numbers');
  data.numbers.forEach((num) => {
    const cell = el('div', 'ex-number');
    const glyphs = el('span', 'glyphs', num.glyphs);
    glyphs.setAttribute('aria-hidden', 'true');
    cell.append(glyphs, el('span', 'v', num.v), el('span', 'tr', num.tr));
    numBox.append(cell);
  });
}

init();
