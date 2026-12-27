import { $ } from './dom.js';
import { place, speciesById } from '../expeditions/active.js';
import { fetchArticle, LIVE_POSSIBLE } from './wikiLive.js';

const OPEN_FOR = 16; // s desplegado al cambiar de tema
const SETTLE = 0.7; // s que un tema debe mantenerse antes de mostrarlo
const LINGER = 8; // s que se conserva un animal que ya no está a la vista
const date = (iso) => new Date(iso).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
const make = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
const link = (href, text) => make('a', { href, textContent: text, target: '_blank', rel: 'noopener' });

export const wikiUrl = ({ lang, title }) => `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(' ', '_'))}`;

/** Las miniaturas llegan desde upload.wikimedia.org o thumb.wikimedia.org. */
export const isWikimedia = (src) => /^https:\/\/[a-z]+\.wikimedia\.org\//.test(src ?? '');

/** Contenido de Wikipedia para una especie o zona. Todo entra como texto: nada de la respuesta se interpreta como HTML. */
export function wikiContent(id, article) {
  const entry = place.wiki[id];
  const box = make('div', { className: 'wiki' });
  if (article) {
    if (isWikimedia(article.image)) box.append(make('img', { src: article.image, alt: '', loading: 'lazy' }));
    box.append(make('p', { textContent: article.text, lang: entry.lang }));
  } else box.append(make('ul', {}, ...entry.facts.map((f) => make('li', { textContent: f }))));
  if (entry.differs) box.append(make('p', { className: 'differs', textContent: entry.differs }));
  const foot = make('p', { className: 'credit' }, link(wikiUrl(entry), entry.lang === 'en' ? 'Leer el artículo (en inglés)' : 'Leer el artículo'));
  if (article?.file) foot.append(' · ', link(`https://${entry.lang}.wikipedia.org/wiki/File:${encodeURIComponent(article.file)}`, 'Autoría de la imagen'));
  const when = article ? (article.revised ? `Texto en directo, revisado en ${date(article.revised)}` : 'Texto en directo') : `Resumen de la versión de ${date(entry.seen)}`;
  foot.append(make('span', { textContent: `${when}. Wikipedia, CC BY-SA 4.0` }));
  box.append(foot);
  return box;
}

/** Panel que sigue a lo que hay en pantalla: el animal que tienes delante o, si no hay ninguno, la zona. */
export class Wiki {
  constructor(app) {
    this.app = app;
    this.root = $('#wiki');
    this.toggle = this.root.querySelector('button');
    this.toggle.addEventListener('click', () => { this.#expand(!this.open); this.pinned = this.open; });
    this.reset();
  }
  get live() { return LIVE_POSSIBLE && this.app.wikiLive; }
  reset() { this.id = null; this.next = null; this.held = 0; this.lost = 0; this.pinned = false; this.root.hidden = true; }

  /** Rellena una ficha (`[data-wiki]`) y la mejora si llega la versión en directo. */
  fill(slot, id) {
    slot.replaceChildren(wikiContent(id));
    if (this.live) fetchArticle(place.wiki[id]).then((a) => { if (a && slot.isConnected) slot.replaceChildren(wikiContent(id, a)); });
  }

  #subject() {
    const { intro, target, log, zone } = this.app;
    const animal = intro.current ?? target?.species;
    if (animal && (intro.seen.has(animal.id) || log.discoveries[animal.id])) return animal.id;
    return zone?.id ?? null;
  }

  update(dt) {
    if (!this.app.wikiOn) { this.root.hidden = true; return; }
    const subject = this.#subject();
    // Un animal que se aleja no borra enseguida lo que se está leyendo
    this.lost = subject !== this.id && speciesById(this.id) && !speciesById(subject) ? this.lost + dt : 0;
    if (subject !== this.next) { this.next = subject; this.held = 0; }
    this.held += dt;
    if (subject && subject !== this.id && this.held > SETTLE && (!this.lost || this.lost > LINGER)) this.#show(subject);
    if (this.open && !this.pinned && !this.root.matches(':hover, :focus-within') && (this.left -= dt) < 0) this.#expand(false);
  }

  #show(id) {
    this.id = id;
    const name = speciesById(id)?.common ?? this.app.zone.name;
    this.toggle.querySelector('span').textContent = name;
    this.fill(this.root.querySelector('.body'), id);
    this.root.hidden = false;
    this.#expand(this.pinned || innerWidth > 760); // en el móvil se queda plegado para no tapar la escena
  }
  #expand(on) {
    this.open = on;
    this.left = OPEN_FOR;
    this.toggle.setAttribute('aria-expanded', String(on));
    this.root.querySelector('.body').hidden = !on;
  }
}
