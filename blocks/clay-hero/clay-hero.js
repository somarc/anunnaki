const isVideoLink = (link) => /\.(mp4|webm)(\?|$)/i.test(link?.href || '');
let heroCount = 0;

export default function decorate(block) {
  heroCount += 1;
  const rows = [...block.children];
  const mediaRow = rows.shift();
  const contentRow = rows.shift();
  const poster = mediaRow?.querySelector('picture');
  const videoLinks = [...(mediaRow?.querySelectorAll('a') || [])].filter(isVideoLink);
  const content = contentRow?.firstElementChild || contentRow;

  block.textContent = '';

  const media = document.createElement('div');
  media.className = 'clay-hero-media';
  if (poster) media.append(poster);

  if (videoLinks.length) {
    const video = document.createElement('video');
    video.className = 'clay-hero-video';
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
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute('aria-hidden', 'true');
    const posterImage = poster?.querySelector('img');
    if (posterImage) video.poster = posterImage.currentSrc || posterImage.src;
    media.append(video);
  }

  const veil = document.createElement('div');
  veil.className = 'clay-hero-veil';
  media.append(veil);

  const orbit = document.createElement('div');
  orbit.className = 'clay-hero-orbit';
  orbit.setAttribute('aria-hidden', 'true');
  orbit.innerHTML = '<span></span><span></span><span></span>';
  media.append(orbit);

  if (content) {
    content.classList.add('clay-hero-content');
    const heading = content.querySelector('h1');
    if (heading) {
      heading.id = heading.id || `clay-hero-title-${heroCount}`;
      block.setAttribute('aria-labelledby', heading.id);
    }
    const firstParagraph = content.querySelector('p');
    if (firstParagraph) firstParagraph.classList.add('clay-hero-kicker');
  }

  const tabletTarget = document.querySelector('.tablet-sequence');
  const cue = tabletTarget ? document.createElement('a') : null;
  if (cue) {
    tabletTarget.id = tabletTarget.id || `tablets-${heroCount}`;
    cue.className = 'clay-hero-cue';
    cue.href = `#${tabletTarget.id}`;
    cue.innerHTML = '<span>Break the seal</span><i aria-hidden="true"></i>';
  }

  block.append(media);
  if (content) block.append(content);
  if (cue) block.append(cue);

  const video = media.querySelector('video');
  if (video && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    video.pause();
    video.removeAttribute('autoplay');
  }
}
