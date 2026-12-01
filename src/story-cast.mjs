import { generateRandomCharacter } from './random-character.mjs';

/** Create the cast once per chapter visit, keeping the named roles consistent. */
export function generateStoryCast(random = Math.random) {
  return {
    maya: generateRandomCharacter(random, { bodyType: 1 }),
    jordan: generateRandomCharacter(random, { bodyType: 0 }),
  };
}
