const SILENCE = .19;        // seconds of quiet at the start of quack.mp3 to skip

const audio = new AudioContext();
// Browsers only allow sound after the player has clicked, tapped or pressed a key
for (const event of ['pointerup', 'keydown']) addEventListener(event, () => audio.resume());

let sound;
fetch('/sounds/quack.mp3')
  .then(response => response.arrayBuffer())
  .then(data => audio.decodeAudioData(data))
  .then(decoded => { sound = decoded; });

export function quack() {
  if (!sound || audio.state !== 'running') return;
  const source = new AudioBufferSourceNode(audio, { buffer: sound });
  source.connect(audio.destination);
  source.start(0, SILENCE);
}
