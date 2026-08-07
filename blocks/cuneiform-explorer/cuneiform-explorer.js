/* cuneiform-explorer: data-driven sign list, compounds, parsed sentence, numbers.
 * Variants: (default = signs) | compounds | sentence | numbers
 * Dataset: /tools/cuneiform/signs.json — glyphs machine-resolved from Unicode
 * names by tools/cuneiform/build-signs.py; never hand-typed.
 */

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

let dataPromise = null;
function loadData() {
  if (!dataPromise) {
    dataPromise = fetch('/tools/cuneiform/signs.json').then((res) => res.json());
  }
  return dataPromise;
}

function haystack(sign) {
  const parts = [sign.name, sign.uname, ...sign.sum.flat(), ...sign.syll,
    ...sign.logo.flat(), sign.det || '', sign.note || ''];
  const raw = parts.join(' ');
  return `${raw.toLowerCase()} ${fold(raw)}`;
}

function renderDialog(sign, dialog, inner) {
  inner.textContent = '';
  const close = el('button', 'ce-close', 'Close');
  close.type = 'button';
  close.addEventListener('click', () => dialog.close());
  const hero = el('p', 'ce-glyph-hero', sign.glyph);
  hero.setAttribute('aria-hidden', 'true');
  const title = el('h3', null, sign.name);
  const meta = el('p', 'ce-meta', `${sign.cp} · cuneiform sign ${sign.uname.toLowerCase()}`);

  const dl = el('dl');
  const addRow = (label, contentNodes) => {
    dl.append(el('dt', null, label));
    const dd = el('dd');
    dd.append(...contentNodes);
    dl.append(dd);
  };
  addRow('Sumerian readings', sign.sum.map(([val, gloss], i) => {
    const span = el('span');
    span.append(el('em', 'ce-val', val), ` — ${gloss}${i < sign.sum.length - 1 ? '; ' : ''}`);
    return span;
  }));
  if (sign.syll.length) addRow('Akkadian syllabic values', [el('span', null, sign.syll.join(', '))]);
  if (sign.logo.length) {
    addRow('Akkadian logographic use', sign.logo.map(([norm, gloss], i) => {
      const span = el('span');
      span.append(el('em', 'ce-val', norm), ` — ${gloss}${i < sign.logo.length - 1 ? '; ' : ''}`);
      return span;
    }));
  }
  if (sign.det) addRow('As determinative', [el('span', null, sign.det)]);

  const links = el('p', 'ce-links');
  [['Wiktionary sign page', `https://en.wiktionary.org/wiki/${encodeURIComponent(sign.glyph)}`],
    ['ePSD2', 'https://oracc.museum.upenn.edu/epsd2/'],
    ['OGSL sign list', 'https://oracc.museum.upenn.edu/ogsl/'],
  ].forEach(([label, href]) => {
    const a = el('a', null, label);
    a.href = href;
    a.rel = 'noopener';
    a.target = '_blank';
    links.append(a);
  });

  inner.append(close, hero, title, meta, dl);
  if (sign.note) inner.append(el('p', 'ce-note', sign.note));
  inner.append(links);
  dialog.showModal();
}

function renderSigns(block, data) {
  const controls = el('div', 'ce-controls');
  const label = el('label', 'ce-search-label', 'Search the list');
  label.htmlFor = 'ce-search';
  const search = el('input', 'ce-search');
  search.id = 'ce-search';
  search.type = 'search';
  search.placeholder = 'Try “destiny”, “king”, “beer”, “ki”, “šà”…';
  search.autocomplete = 'off';
  const chipsBox = el('div', 'ce-chips');
  chipsBox.setAttribute('role', 'group');
  chipsBox.setAttribute('aria-label', 'Filter by category');
  const count = el('p', 'ce-count');
  count.setAttribute('aria-live', 'polite');
  controls.append(label, search, chipsBox, count);

  const grid = el('div', 'ce-grid');
  const dialog = el('dialog', 'ce-dialog');
  const inner = el('div', 'ce-dialog-inner');
  dialog.append(inner);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

  const state = { cat: null, q: '' };
  const indexed = data.signs.map((s) => ({ sign: s, hay: haystack(s) }));
  const cards = indexed.map(({ sign }) => {
    const card = el('button', 'ce-card');
    card.type = 'button';
    const glyph = el('span', 'ce-card-glyph', sign.glyph);
    glyph.setAttribute('aria-hidden', 'true');
    card.append(glyph, el('span', 'ce-card-name', sign.name), el('span', 'ce-card-gloss', sign.sum[0][0]));
    card.setAttribute('aria-label', `${sign.name}: ${sign.sum.map((r) => r[0]).join(', ')}`);
    card.addEventListener('click', () => renderDialog(sign, dialog, inner));
    return card;
  });

  function apply() {
    const q = fold(state.q.trim());
    let shown = 0;
    indexed.forEach(({ sign, hay }, i) => {
      const ok = (!state.cat || sign.cat === state.cat) && (!q || hay.includes(q));
      cards[i].hidden = !ok;
      if (ok) shown += 1;
    });
    const catLabel = state.cat ? ` in “${data.cats[state.cat]}”` : '';
    count.textContent = `${shown} of ${data.signs.length} signs${catLabel}`;
  }

  const chips = [];
  const makeChip = (labelText, cat) => {
    const chip = el('button', 'ce-chip', labelText);
    chip.type = 'button';
    if (cat) chip.dataset.cat = cat;
    chip.setAttribute('aria-pressed', String(!cat));
    chipsBox.append(chip);
    chips.push(chip);
  };
  makeChip('All', null);
  Object.entries(data.cats).forEach(([key, labelText]) => makeChip(labelText, key));
  chipsBox.addEventListener('click', (e) => {
    const chip = e.target.closest('.ce-chip');
    if (!chip) return;
    state.cat = chip.dataset.cat || null;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    apply();
  });
  search.addEventListener('input', () => { state.q = search.value; apply(); });

  grid.append(...cards);
  apply();
  block.append(controls, grid, dialog);
}

function renderCompounds(block, data) {
  const box = el('div', 'ce-compounds');
  data.compounds.forEach((c) => {
    const row = el('article', 'ce-compound');
    const glyphs = el('p', 'ce-compound-glyphs', c.glyphs);
    glyphs.setAttribute('aria-hidden', 'true');
    const head = el('p', 'ce-compound-head');
    head.append(el('span', 'ce-compound-tr', c.tr), '  ·  ', el('strong', null, c.norm));
    row.append(glyphs, head, el('p', 'ce-compound-d', c.d));
    box.append(row);
  });
  block.append(box);
}

function renderSentence(block, data) {
  const s = data.sentence;
  const line = el('div', 'ce-sentence-line');
  s.parts.forEach((p) => {
    const w = el('div', 'ce-word');
    const glyph = el('span', 'ce-word-glyph', p.glyph);
    glyph.setAttribute('aria-hidden', 'true');
    w.append(glyph, el('span', 'ce-word-tr', p.tr), el('span', 'ce-word-gl', p.gloss));
    line.append(w);
  });
  block.append(
    line,
    el('p', 'ce-sentence-norm', s.norm),
    el('p', 'ce-sentence-tr', s.tr),
    el('p', 'ce-sentence-d', s.d),
  );
}

function renderNumbers(block, data) {
  const box = el('div', 'ce-numbers');
  data.numbers.forEach((num) => {
    const cell = el('div', 'ce-number');
    const glyphs = el('span', 'ce-number-glyphs', num.glyphs);
    glyphs.setAttribute('aria-hidden', 'true');
    cell.append(glyphs, el('span', 'ce-number-v', num.v), el('span', 'ce-number-tr', num.tr));
    box.append(cell);
  });
  block.append(box);
}

export default async function decorate(block) {
  document.body.classList.add('has-cuneiform-explorer');

  // omen-oracle-style intro row: first row labeled "intro" carries editable heading copy
  const rows = [...block.children];
  const introRow = rows[0]?.firstElementChild?.textContent.trim().toLowerCase() === 'intro'
    ? rows.shift()
    : null;
  const introContent = introRow?.children[1] || null;
  block.textContent = '';
  if (introContent) {
    introContent.className = 'ce-intro';
    block.append(introContent);
  }
  const heading = introContent?.querySelector('h2, h3');
  if (heading) {
    heading.id = heading.id || `ce-heading-${Math.random().toString(36).slice(2, 8)}`;
    block.setAttribute('aria-labelledby', heading.id);
  }

  let data;
  try {
    data = await loadData();
  } catch (e) {
    block.append(el('p', 'ce-error', 'The sign list could not be loaded.'));
    return;
  }

  if (block.classList.contains('compounds')) renderCompounds(block, data);
  else if (block.classList.contains('sentence')) renderSentence(block, data);
  else if (block.classList.contains('numbers')) renderNumbers(block, data);
  else renderSigns(block, data);
}
