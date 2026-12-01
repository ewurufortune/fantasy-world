import {storyAppearance} from './story-appearance.mjs';
import { defaultAppearance, validateAppearance } from './character.mjs';

export const outfitProbabilities={outerwear:.18,hats:.12,sleevesMatchShirt:.90,trousersMatchShirt:.25};
const baseFemaleStyle = style => style >= 16 && style <= 21 ? style - 6 : style;
export function canWearBlazer(a){
 return ![2,4,5,8,10].includes(a.shirtStyle)&&![10,12,13,14].includes(baseFemaleStyle(a.femaleShirtStyle));
}

/** Generate a complete outfit using the texture numbers aligned in Rive.
 * The injected random source makes outfit rules reproducible in tests.
 * @param {() => number} random
 * @param {{bodyType?: 0 | 1, skinTone?: 0 | 1}} options
 * @returns {Record<string, number>}
 */
export function generateRandomCharacter(random = Math.random, options = {}) {
  const pick = values => values[Math.floor(random() * values.length)];
  const range = length => Array.from({ length }, (_, i) => i + 1);
  const appearance = { ...defaultAppearance };
  const female = options.bodyType === undefined ? pick([false, true]) : options.bodyType === 1;
  const outfit = pick(['casual', 'casual', 'dressy', 'summer']);
  const fabric = pick(range(14));
  const differentFabric=()=>pick(range(14).filter(n=>n!==fabric));
  const sleeveFabric=random()<outfitProbabilities.sleevesMatchShirt?fabric:differentFabric();
  const trouserFabric=random()<outfitProbabilities.trousersMatchShirt?fabric:differentFabric();
  const shorts = outfit === 'summer';
  const skin = options.skinTone ?? pick([0, 1]);
  const hair = pick(range(female ? 19 : 14));
  const mouth = pick(range(15));
  const shoes = shorts ? pick([2, 3, 4]) : outfit === 'dressy' ? 1 : pick([2, 3, 4]);

  Object.assign(appearance, {
    bodyType: female ? 1 : 0, skinTone: skin, headStyle: pick(female ? range(9) : [...range(9), 11, 12]),
    eyes: 1, eyebrows: pick([1, 1, 2]), nose: pick([1, 2]),
    mouth, lips: mouth, lipColor: pick(skin ? [0, 5, 6] : [0, 1, 4]),
    hairSet: female ? 2 : 1, maleHairStyle: female ? 0 : hair,
    femaleHairStyle: female ? hair : 0, sideFringe: female && hair >= 14 ? pick([0, 1]) : 0, hairColor: pick([1, 1, 2, 2, 3, 4]),
    shirtStyle: female ? 0 : pick(outfit === 'dressy' ? [1, 10] : [2, 4, 5, 6, 8]),
    femaleShirtStyle: female ? pick(outfit === 'dressy' ? [10, 12, 13, 15, 16, 18, 19, 21] : [10, 11, 13, 14, 15, 16, 17, 18, 19, 21]) : 0,
    shirtVariant: fabric, femaleShirtVariant: fabric,
    // Optional outerwear is chosen after checking the base top.
    vestStyle: 0, outerwearVariant: fabric,
    waistClothingVariant: trouserFabric,
    frontShoe: shoes, backShoe: shoes, shoeColor: pick([1, 2, 3, 4, 5]),
    collar: 0, shirtFastener: 0,
    frontChestPocket: 0, backChestPocket: 0, frontHipPocket: 0, backHipPocket: 0,
    headwear: 0, glasses: 0, earrings: 0, necklace: 0, wristAccessory: 0,
  });

  // Keep matching lips and mouth; expression 13 conflicts with beard artwork.
  if ([11, 12].includes(appearance.headStyle) && appearance.mouth === 13) {
    appearance.mouth = appearance.lips = pick(range(15).filter(value => value !== 13));
  }

  if(random()<outfitProbabilities.outerwear&&canWearBlazer(appearance)){
    appearance.vestStyle=pick([4,5,6,7,8,9]);
  }
  if(random()<outfitProbabilities.hats)appearance.headwear=pick([2,3,4,5,9,10,11,12,13,14,15,16,17]);

  // Choose a sleeve cut once for the outfit, then mirror it on both sides.
  const femaleSleevesAllowed = appearance.femaleShirtStyle > 9 && baseFemaleStyle(appearance.femaleShirtStyle) !== 14;
  const sleeveStyle = !female || (femaleSleevesAllowed && random() < 0.70) ? pick([1, 2, 3]) : 0;
  const armSleeve = sleeveStyle === 1 && !shorts && pick([false, true]);
  for (const side of ['front', 'back']) {
    appearance[`${side}SleeveStyle`] = sleeveStyle;
    appearance[`${side}ShoulderSleeveVariant`] = sleeveFabric;
    appearance[`${side}ShortSleeveVariant`] = sleeveFabric;
    appearance[`${side}ExtendedSleeveVariant`] = sleeveFabric;
    appearance[`${side}FullSleeveVariant`] = armSleeve ? sleeveFabric : 0;
    appearance[`${side}ThighStyle`] = shorts ? 2 : 1;
    appearance[`${side}ShinStyle`] = shorts ? 0 : shoes === 4 ? 2 : 1;
    appearance[`${side}ThighPantsVariant`] = trouserFabric;
    appearance[`${side}ThighShortsVariant`] = trouserFabric;
    appearance[`${side}ShinPantsVariant`] = trouserFabric;
    appearance[`${side}ShinPants2Variant`] = trouserFabric;
  }

  // At most one face/neck accent plus one wrist accessory.
  const accent = pick(['none', 'none', 'glasses', 'earrings', 'necklace']);
  if (accent === 'glasses') appearance.glasses = pick(range(4));
  if (accent === 'earrings') appearance.earrings = pick(range(5));
  if (accent === 'necklace') appearance.necklace = pick(range(4));
  appearance.wristAccessory = pick([0, 0, 0, 1, 2]);
  return validateAppearance(storyAppearance(appearance));
}
