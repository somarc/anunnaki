let oracleCount = 0;

export default function decorate(block) {
  oracleCount += 1;
  const rows = [...block.children];
  const introRow = rows[0]?.firstElementChild?.textContent.trim().toLowerCase() === 'intro'
    ? rows.shift()
    : null;
  const introContent = introRow?.children[1] || null;
  const readings = rows.map((row) => {
    const cells = [...row.children];
    return {
      glyph: cells[0]?.textContent.trim() || '𒀭',
      content: cells[1]?.cloneNode(true) || cells[0]?.cloneNode(true),
    };
  });

  block.textContent = '';
  const heading = introContent?.querySelector('h2, h3');
  if (heading) {
    heading.id = heading.id || `oracle-heading-${oracleCount}`;
    block.setAttribute('aria-labelledby', heading.id);
  } else {
    block.setAttribute('aria-label', 'Clay oracle');
  }

  if (introContent) introContent.className = 'omen-oracle-intro';

  const consoleEl = document.createElement('div');
  consoleEl.className = 'omen-oracle-console';
  const glyph = document.createElement('div');
  glyph.className = 'omen-oracle-glyph';
  glyph.setAttribute('aria-hidden', 'true');
  glyph.textContent = '𒀭';
  const result = document.createElement('div');
  result.className = 'omen-oracle-result';
  result.setAttribute('aria-live', 'polite');
  result.innerHTML = '<p class="omen-oracle-waiting">The surface is unbroken.</p>';
  const button = document.createElement('button');
  button.className = 'button accent';
  button.type = 'button';
  button.textContent = 'Press a mark into clay';

  let previous = -1;
  button.addEventListener('click', () => {
    if (!readings.length) return;
    let index = Math.floor(Math.random() * readings.length);
    if (readings.length > 1 && index === previous) index = (index + 1) % readings.length;
    previous = index;
    glyph.classList.remove('is-struck');
    glyph.getBoundingClientRect();
    glyph.textContent = readings[index].glyph;
    glyph.classList.add('is-struck');
    result.replaceChildren(readings[index].content);
    button.textContent = 'Consult another fragment';
  });

  consoleEl.append(glyph, result, button);
  if (introContent) block.append(introContent);
  block.append(consoleEl);
}
