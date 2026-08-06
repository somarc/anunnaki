const SIGILS = ['𒀭', '𒆠', '𒌓', '𒂗', '𒁹', '𒈗', '𒊩', '𒉌'];
let sequenceCount = 0;

export default function decorate(block) {
  sequenceCount += 1;
  const rows = [...block.children];
  block.id = block.id || `tablets-${sequenceCount}`;
  block.setAttribute('aria-label', 'The eight tablet fragments');

  const rail = document.createElement('nav');
  rail.className = 'tablet-sequence-rail';
  rail.setAttribute('aria-label', 'Tablet fragments');
  const railList = document.createElement('ol');

  rows.forEach((row, index) => {
    const cells = [...row.children];
    const media = cells[0];
    const copy = cells[1] || cells[0];
    const number = String(index + 1).padStart(2, '0');

    row.className = 'tablet-fragment';
    row.id = `${block.id}-fragment-${number}`;
    row.dataset.fragment = number;

    if (media && media !== copy) media.className = 'tablet-fragment-media';
    copy.className = 'tablet-fragment-copy';

    const heading = copy.querySelector('h2, h3, h4');
    if (heading) {
      heading.id = heading.id || `${row.id}-title`;
      row.setAttribute('aria-labelledby', heading.id);
    }
    const image = media?.querySelector('img');
    if (image) {
      image.loading = 'lazy';
      image.decoding = 'async';
    }
    const eyebrow = copy.querySelector('p');
    if (eyebrow) eyebrow.classList.add('tablet-fragment-kicker');

    const stamp = document.createElement('span');
    stamp.className = 'tablet-fragment-stamp';
    stamp.setAttribute('aria-hidden', 'true');
    stamp.textContent = SIGILS[index % SIGILS.length];
    copy.prepend(stamp);

    const indexLabel = document.createElement('span');
    indexLabel.className = 'tablet-fragment-index';
    indexLabel.textContent = `Fragment ${number}`;
    copy.prepend(indexLabel);

    const videoLinks = [...row.querySelectorAll('a')]
      .filter((link) => /\.(mp4|webm)(\?|$)/i.test(link.href));
    if (videoLinks.length && media) {
      const video = document.createElement('video');
      videoLinks
        .sort((a, b) => (a.href.endsWith('.webm') ? -1 : 1) - (b.href.endsWith('.webm') ? -1 : 1))
        .forEach((link) => {
          const source = document.createElement('source');
          source.src = link.href;
          source.type = link.href.includes('.webm') ? 'video/webm' : 'video/mp4';
          video.append(source);
        });
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'none';
      video.setAttribute('aria-hidden', 'true');
      if (image) video.poster = image.currentSrc || image.src;
      media.append(video);
      videoLinks.forEach((link) => link.closest('p')?.remove());
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        row.addEventListener('mouseenter', () => video.play().catch(() => {}));
        row.addEventListener('mouseleave', () => video.pause());
      }
    }

    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = `#${row.id}`;
    link.setAttribute('aria-label', `Go to fragment ${number}`);
    link.innerHTML = `<span>${number}</span>`;
    item.append(link);
    railList.append(item);
  });

  rail.append(railList);
  block.prepend(rail);

  const fragments = [...block.querySelectorAll('.tablet-fragment')];
  const links = [...rail.querySelectorAll('a')];
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      fragments.forEach((fragment) => fragment.classList.toggle('is-active', fragment === entry.target));
      links.forEach((link) => {
        const active = link.getAttribute('href') === `#${entry.target.id}`;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'step');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-38% 0px -38%', threshold: 0 });

  fragments.forEach((fragment) => observer.observe(fragment));
}
