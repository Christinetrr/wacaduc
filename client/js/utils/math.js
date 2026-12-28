// How much of the remaining distance to cover this frame, at any frame rate
export const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// The short way round from one heading to another
export const angleBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

// Random numbers that come out the same every time, so everyone sees the same place
export function createRandom(seed) {
  return () => {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  };
}
