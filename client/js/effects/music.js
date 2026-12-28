import { audio, loadSound } from "./audio.js";

const VOLUME = 0.03; // 0 silent, 1 full; quiet enough to hear the quacks

// Plays the background music on repeat
export async function playMusic() {
  const buffer = await loadSound("/sounds/oga_majitapioka.mp3");
  const music = new AudioBufferSourceNode(audio, { buffer, loop: true });
  music
    .connect(new GainNode(audio, { gain: VOLUME }))
    .connect(audio.destination);
  music.start();
}
