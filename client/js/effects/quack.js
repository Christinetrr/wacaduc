import { loadSound, playSound } from './audio.js';

const SILENCE = .19;        // seconds of quiet at the start of quack.mp3 to skip

let sound;
loadSound('/sounds/quack.mp3').then(loaded => { sound = loaded; });

export function quack() {
  playSound(sound, SILENCE);
}
