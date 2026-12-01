import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateRandomCharacter,canWearBlazer } from '../src/random-character.mjs';
import { defaultAppearance, validateAppearance } from '../src/character.mjs';

function seeded(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

test('random characters are complete, coordinated and varied across 1000 generations', () => {
  const random = seeded(42), snapshot = { ...defaultAppearance };
  const bodies = new Set(), fabrics = new Set(), outfits = new Set(), identities = new Set();
  const bootShinStyles = new Set(), mouthExpressions = new Set(), sleeveTypes = new Set(), armSleeves = new Set();
  for (let i = 0; i < 1000; i++) {
    const a = generateRandomCharacter(random);
    validateAppearance(a);
    assert.deepEqual(Object.keys(a).sort(), Object.keys(defaultAppearance).sort());
    bodies.add(a.bodyType); fabrics.add(a.waistClothingVariant);
    outfits.add(`${a.bodyType}:${a.shirtStyle}:${a.femaleShirtStyle}:${a.frontThighStyle}`);
    identities.add(JSON.stringify(a));
    assert.ok(a.headStyle > 0 && a.eyes === 1 && a.nose > 0);
    assert.equal(a.mouth, a.lips);
    assert.ok(a.mouth >= 1 && a.mouth <= 15);
    mouthExpressions.add(a.mouth);
    assert.equal(a.frontShoe, a.backShoe);
    assert.ok(a.frontShoe > 0);
    assert.equal(a.frontSleeveStyle, a.backSleeveStyle);
    sleeveTypes.add(a.frontSleeveStyle); armSleeves.add(a.frontFullSleeveVariant > 0);
    for (const suffix of ['ShortSleeveVariant', 'ExtendedSleeveVariant', 'FullSleeveVariant']) assert.equal(a['front'+suffix], a['back'+suffix]);
    assert.equal(a.frontThighStyle, a.backThighStyle);
    assert.equal(a.frontShinStyle, a.backShinStyle);
    for (const side of ['front', 'back']) {
      assert.equal(a[`${side}ShoulderSleeveVariant`], a.frontShoulderSleeveVariant);
      for (const suffix of ['ThighPantsVariant', 'ThighShortsVariant', 'ShinPantsVariant', 'ShinPants2Variant']) {
        assert.equal(a[side + suffix], a.waistClothingVariant);
      }
      assert.ok([0, a.frontShoulderSleeveVariant].includes(a[`${side}FullSleeveVariant`]));
      if (a[`${side}SleeveStyle`] !== 1) assert.equal(a[`${side}FullSleeveVariant`], 0, "Arm sleeves require the full shoulder sleeve");
    }
    if (a.frontThighStyle === 2) {
      assert.equal(a.frontShinStyle, 0);
      assert.ok([2, 3, 4].includes(a.frontShoe));
    } else assert.equal(a.frontShinStyle, a.frontShoe === 4 ? 2 : 1);
    if (a.frontShoe === 4) {
      bootShinStyles.add(a.frontShinStyle);
      assert.ok([0, 2].includes(a.frontShinStyle));
      assert.ok([0, 2].includes(a.backShinStyle));
    }
    assert.ok(![1,2,3].includes(a.vestStyle));
    if(a.vestStyle>0)assert.ok(canWearBlazer(a));
    if (a.bodyType === 1) {
      assert.equal(a.shirtStyle, 0); assert.ok(a.femaleShirtStyle > 0);
      if (a.femaleShirtStyle <= 9 || [14, 20].includes(a.femaleShirtStyle)) assert.equal(a.frontSleeveStyle, 0);
      assert.equal(a.hairSet, 2);
      assert.equal(a.maleHairStyle, 0); assert.ok(a.femaleHairStyle > 0);
    } else {
      assert.ok(a.shirtStyle > 0); assert.equal(a.femaleShirtStyle, 0);
      assert.ok([1, 2, 3].includes(a.frontSleeveStyle)); assert.equal(a.hairSet, 1);
      assert.equal(a.femaleHairStyle, 0); assert.ok(a.maleHairStyle > 0);
    }
    assert.ok([a.glasses, a.earrings, a.necklace].filter(Boolean).length <= 1);
  }
  assert.equal(bodies.size, 2); assert.equal(fabrics.size, 14);
  assert.deepEqual([...bootShinStyles].sort(), [0, 2]);
  assert.equal(mouthExpressions.size, 15);
  assert.deepEqual([...sleeveTypes].sort(), [0, 1, 2, 3]);
  assert.deepEqual([...armSleeves].sort(), [false, true]);
  assert.ok(outfits.size > 15); assert.ok(identities.size > 990);
  assert.deepEqual(defaultAppearance, snapshot);
});

test('a supplied random seed reproduces a character', () => {
  assert.deepEqual(generateRandomCharacter(seeded(123)), generateRandomCharacter(seeded(123)));
  assert.notDeepEqual(generateRandomCharacter(seeded(123)), generateRandomCharacter(seeded(456)));
});

import { generateStoryCast } from '../src/story-cast.mjs';
test('story cast uses complete generated outfits with consistent named roles', () => {
  const random = seeded(789);
  const first = generateStoryCast(random), snapshot = structuredClone(first);
  assert.equal(first.maya.bodyType, 1);
  assert.equal(first.jordan.bodyType, 0);
  assert.equal(first.maya.hairSet, 2);
  assert.equal(first.jordan.hairSet, 1);
  validateAppearance(first.maya); validateAppearance(first.jordan);
  const next = generateStoryCast(random);
  assert.notDeepEqual(next, first);
  assert.deepEqual(first, snapshot);
  assert.notEqual(first.maya, first.jordan);
});

test('outerwear and hats are occasional; sleeves coordinate more often than trousers',()=>{
 const random=seeded(901);let outer=0,eligible=0,hats=0,sleeves=0,trousers=0;const styles=new Set();
 for(let i=0;i<10000;i++){
  const a=generateRandomCharacter(random);
  eligible+=Number(canWearBlazer(a));outer+=Number(a.vestStyle>0);hats+=Number(a.headwear>0);
  sleeves+=Number(a.frontShoulderSleeveVariant===a.shirtVariant);
  trousers+=Number(a.waistClothingVariant===a.shirtVariant);
  styles.add(a.vestStyle);
  if(a.vestStyle>0)assert.ok(canWearBlazer(a));
 }
 assert.ok(outer/eligible>.13&&outer/eligible<.23);assert.ok(hats>900&&hats<1500);
 assert.ok(sleeves>8600&&sleeves<9400);assert.ok(trousers>2100&&trousers<2900);
 assert.deepEqual([...styles].sort((a,b)=>a-b),[0,4,5,6,7,8,9]);
 for(const shirtStyle of [2,4,5,8,10])assert.equal(canWearBlazer({shirtStyle,femaleShirtStyle:0}),false);
 for(const femaleShirtStyle of [10,12,13,14])assert.equal(canWearBlazer({shirtStyle:0,femaleShirtStyle}),false);
});

test('story exclusions skip combinations without changing asset numbers',async()=>{
 const {storyOptionAllowed,storyAppearance}=await import('../src/story-appearance.mjs');
 assert.equal(storyOptionAllowed({skinTone:1},'headStyle',5),false);
 assert.equal(storyOptionAllowed({skinTone:0},'headStyle',5),true);
 assert.equal(storyOptionAllowed({shirtStyle:10},'shirtVariant',11),false);
 assert.equal(storyOptionAllowed({shirtStyle:1},'shirtVariant',11),true);
 const fixed=storyAppearance({skinTone:1,headStyle:5,shirtStyle:10,shirtVariant:11});
 assert.equal(fixed.headStyle,1);assert.equal(fixed.shirtVariant,1);
 const random=seeded(51);
 for(let i=0;i<10000;i++){
  const a=generateRandomCharacter(random);
  assert.ok(!(a.skinTone===1&&a.headStyle===5));
  assert.ok(!(a.shirtStyle===10&&a.shirtVariant===11));
 }
});


test('eligible female tops get sleeves 70% of the time; spaghetti straps stay sleeveless', () => {
 const random = seeded(731); let eligible = 0, sleeved = 0, longArms = 0; const cuts = new Set();
 for (let i = 0; i < 10000; i++) {
  const a = generateRandomCharacter(random, {bodyType: 1});
  if (a.femaleShirtStyle <= 9 || [14, 20].includes(a.femaleShirtStyle)) {
   assert.equal(a.frontSleeveStyle, 0); assert.equal(a.frontFullSleeveVariant, 0);
  } else {
   eligible++; sleeved += Number(a.frontSleeveStyle > 0); cuts.add(a.frontSleeveStyle);
   longArms += Number(a.frontFullSleeveVariant > 0);
  }
 }
 assert.ok(sleeved / eligible > .67 && sleeved / eligible < .73);
 assert.deepEqual([...cuts].sort(), [0, 1, 2, 3]); assert.ok(longArms > 0);
});


test('eligible cutout tops appear in female random outfits and inherit compatibility rules', () => {
 const random = seeded(1515), seen = new Set();
 for (let i=0; i<10000; i++) {
  const a=generateRandomCharacter(random,{bodyType:1});
  if(a.femaleShirtStyle>=16)seen.add(a.femaleShirtStyle);
  if([16,18,19,20].includes(a.femaleShirtStyle))assert.equal(a.vestStyle,0);
  if(a.femaleShirtStyle===20){assert.equal(a.frontSleeveStyle,0);assert.equal(a.frontFullSleeveVariant,0);}
 }
 assert.deepEqual([...seen].sort((a,b)=>a-b),[16,17,18,19,21]);
});


test('bearded random characters never use mouth/lips 13', () => {
 const random=seeded(13013); let beards=0, cleanExpression13=0;
 for(let i=0;i<10000;i++){
  const a=generateRandomCharacter(random,{bodyType:0});
  assert.equal(a.mouth,a.lips);
  if([11,12].includes(a.headStyle)){beards++;assert.notEqual(a.mouth,13);}
  else if(a.mouth===13)cleanExpression13++;
 }
 assert.ok(beards>0);assert.ok(cleanExpression13>0);
});

test('fixed skin tone is applied before skin-dependent exclusions and lip choices',()=>{
 for(const skinTone of [0,1])for(const bodyType of [0,1]){
  const random=seeded(4103);let heads=0;
  for(let i=0;i<500;i++){
   const a=generateRandomCharacter(random,{skinTone,bodyType});assert.equal(a.skinTone,skinTone);assert.equal(a.bodyType,bodyType);
   assert.ok(!(skinTone===1&&a.headStyle===5));assert.ok((skinTone?[0,5,6]:[0,1,4]).includes(a.lipColor));
   if(a.headStyle===5)heads++;
  }
  if(skinTone===0)assert.ok(heads>0,'Light palette still allows head 5');
 }
});
