import { place } from '../expeditions/active.js';

/** Narración grabada: src/assets/voice/<expedición>/<voz>/<id>.mp3. Cada archivo se descarga solo cuando hace falta. */
const CLIPS = import.meta.glob('../assets/voice/*/*/*.mp3', { eager: true, query: '?url', import: 'default' });

export class Narrator {
  constructor(audio) {
    this.audio = audio;
    this.voice = 'capitan'; // 'capitan' | 'dora' | 'none'
    this.speaking = false;
    this.clip = new Audio();
    this.clip.onended = this.clip.onerror = () => { this.speaking = false; };
  }

  say(id) {
    this.stop();
    const url = CLIPS[`../assets/voice/${place.id}/${this.voice}/${id}.mp3`];
    if (!url || !this.audio.enabled) return; // siempre queda el texto en pantalla
    this.clip.src = url;
    this.syncVolume();
    this.speaking = true;
    this.clip.play().catch((e) => { if (e.name !== 'AbortError') this.speaking = false; });
  }
  stop() { this.clip.pause(); this.speaking = false; }
  pause() { this.clip.pause(); }
  resume() { if (this.speaking) this.clip.play().catch(() => { this.speaking = false; }); }
  syncVolume() { this.clip.volume = this.audio.volume; this.clip.muted = !this.audio.enabled; }
}
