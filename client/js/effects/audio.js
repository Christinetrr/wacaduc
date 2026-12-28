export const audio = new AudioContext();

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
  source.connect(audio.destination);
  source.start(0, start);
}
