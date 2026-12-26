const SILENCE = .19;        // seconds of quiet at the start of quack.mp3 to skip

const audio = new AudioContext();
// Browsers only allow sound after the player has clicked, tapped or pressed a key
for (const event of ['pointerup', 'keydown']) addEventListener(event, () => audio.resume());

let sound;
fetch('/quack.mp3')
  .then(response => response.arrayBuffer())
  .then(async data => { sound = await audio.decodeAudioData(data); });

export function quack() {
  if (!sound || audio.state !== 'running') return;
  const source = new AudioBufferSourceNode(audio, { buffer: sound });
  source.connect(audio.destination);
  source.start(0, SILENCE);
}
