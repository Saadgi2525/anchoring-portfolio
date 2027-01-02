import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, sep } from 'node:path';

const load = (name) => JSON.parse(readFileSync(`content/${name}.json`, 'utf8'));
const profile = load('profile');
const videoEvents = load('videos').events.filter(({ clips }) => clips?.length);
const photoEvents = load('photos').events.filter(({ photos }) => photos?.length);

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value = '') => String(value).replace(/[&<>"']/g, (character) => entities[character]);

function media(file) {
  const relative = String(file ?? '').replace(/^\//, '');
  const assets = resolve('assets') + sep;
  if (!resolve(relative).startsWith(assets) || !existsSync(relative)) {
    throw new Error(`Media file is missing or outside assets/: ${file}`);
  }
  return escape(relative.split('/').map(encodeURIComponent).join('/'));
}

function video(clip) {
  const source = media(clip.file);
  const poster = clip.poster ? ` poster="${media(clip.poster)}"` : '';
  const label = escape(clip.label);
  return `<div class="video-player">
      <video width="1280" height="720" playsinline preload="none"${poster} aria-label="${label}">
        <source src="${source}" type="video/mp4">
      </video>
      <button class="video-play" type="button" aria-label="Play: ${label}" hidden>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4.5v15l12-7.5z" fill="currentColor"/></svg>
      </button>
      <noscript><a class="video-fallback" href="${source}">Open video</a></noscript>
    </div>`;
}

function eventLinks(events, label) {
  if (events.length < 2) return '';
  return `<nav class="event-links" aria-label="${label}">
    ${events.map((event) => `<a href="#${escape(event.id)}">${escape(event.title)}</a>`).join('\n    ')}
  </nav>`;
}

function renderGallery(events, className, label, renderItems) {
  return eventLinks(events, label) + '\n' + events.map((event) => {
    const id = escape(event.id);
    const subtitle = event.subtitle ? ` <span>${escape(event.subtitle)}</span>` : '';
    return `<section class="gallery-group ${className}" id="${id}" aria-labelledby="${id}-heading">
      <h3 id="${id}-heading">${escape(event.title)}${subtitle}</h3>
      ${renderItems(event)}
    </section>`;
  }).join('\n');
}

function photoTiles(event) {
  return `<div class="gallery photo-grid">
    ${event.photos.map((photo) => {
      const position = photo.framing ?? (event.id === 'great-refresh-photos' ? 58 : 42);
      const framing = ` style="--photo-position: ${Math.min(100, Math.max(0, Number(position) || 0))}%"`;
      const alt = escape(photo.alt);
      return `<figure><button type="button" aria-label="Enlarge ${alt}"><img src="${media(photo.file)}" alt="${alt}" loading="lazy"${framing}></button></figure>`;
    }).join('\n    ')}
  </div>`;
}

const featuredEvent = videoEvents.find(({ clips }) => clips.some(({ featured }) => featured)) ?? videoEvents[0];
const featuredClip = featuredEvent?.clips.find(({ featured }) => featured) ?? featuredEvent?.clips[0];
const featured = featuredClip ? `<figure class="featured-reel">
    ${video(featuredClip)}
    <figcaption><div><strong>${escape(featuredClip.featuredTitle || featuredClip.label)}</strong><span>${escape([featuredEvent.title, featuredEvent.subtitle].filter(Boolean).join(' · '))}</span></div></figcaption>
  </figure>` : '';

const ids = new Set();
for (const event of [...photoEvents, ...videoEvents]) {
  if (!/^[a-z][a-z0-9-]*$/.test(event.id) || ids.has(event.id)) {
    throw new Error(`Gallery section needs a unique URL name: ${event.id}`);
  }
  ids.add(event.id);
}
const html = readFileSync('template.html', 'utf8')
  .replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (key === 'holiTitle') return escape(photoEvents.find(({ id }) => id === 'holi-photos')?.title ?? 'Holi celebration');
    if (key === 'portrait') return media(profile.portrait);
    if (key === 'instagram') {
      const url = new URL(profile.instagram);
      if (url.protocol !== 'https:' || !['www.instagram.com', 'instagram.com'].includes(url.hostname) ||
          url.username || url.password || url.port || !/^\/[\w.]+\/?$/.test(url.pathname)) {
        throw new Error('The Instagram profile must be an HTTPS link to a profile.');
      }
      return escape(url.origin + url.pathname);
    }
    return escape(profile[key]);
  })
  .replace('<!-- featured-video -->', () => featured)
  .replace('<!-- video-gallery -->', () => renderGallery(videoEvents, 'video-event', 'Jump to a video collection',
    ({ clips }) => `<div class="video-grid">${clips.map((clip) => `<figure class="video-card">${video(clip)}</figure>`).join('\n')}</div>`))
  .replace('<!-- photo-gallery -->', () => renderGallery(photoEvents, 'photo-event', 'Jump to a photo collection', photoTiles));

writeFileSync('index.html', html);
