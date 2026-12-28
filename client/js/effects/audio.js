export const audio = new AudioContext();

// Every sound goes through here, so one volume controls them all
export const output = new GainNode(audio, { gain: getVolume() });
output.connect(audio.destination);

// From 0 to 1, remembered for next time
export function getVolume() {
  return Number(localStorage.getItem('volume') ?? 1);
}

export function setVolume(volume) {
  localStorage.setItem('volume', volume);
  output.gain.value = volume;
}

// Browsers only allow sound after the player has clicked, tapped or pressed a key
for (const event of ['pointerup', 'keydown']) addEventListener(event, () => audio.resume());

export async function loadSound(url) {
  const response = await fetch(url);
  return audio.decodeAudioData(await response.arrayBuffer());
}

// Plays a sound once, skipping to a start time in seconds
export function playSound(sound, start = 0) {
  if (!sound || audio.state !== 'running') return;
  const source = new AudioBufferSourceNode(audio, { buffer: sound });
  source.connect(output);
  source.start(0, start);
}
