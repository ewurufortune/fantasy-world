import controls from './controls.json' with { type: 'json' };
const byName = Object.fromEntries(controls.map(c => [c.name, c]));

/** @param {Record<string, number>} appearance @param {string} group @param {string} side */
export function editorControls(appearance, group, side = 'front') {
  const names = [];
  const labels = {};
  const add = (name, label) => { names.push(name); labels[name] = label; };
  if (group === 'Sleeves') {
    add(`${side}SleeveStyle`, 'Shoulder type');
    const style = appearance[`${side}SleeveStyle`];
    if (style) add(`${side}${['', 'Shoulder', 'Short', 'Extended'][style]}SleeveVariant`, 'Shoulder texture');
    add(`${side}ArmStyle`, 'Arm type');
    if (appearance[`${side}FullSleeveVariant`]) add(`${side}FullSleeveVariant`, 'Arm texture');
  } else if (group === 'Pelvis') {
    add('waistClothingVariant', 'Pelvis texture');
  } else if (group === 'Legs & shoes') {
    add(`${side}ThighStyle`, 'Thigh type');
    if (appearance[`${side}ThighStyle`]) add(`${side}Thigh${appearance[`${side}ThighStyle`] === 1 ? 'Pants' : 'Shorts'}Variant`, 'Thigh texture');
    add(`${side}ShinStyle`, 'Shin type');
    if (appearance[`${side}ShinStyle`]) add(`${side}Shin${appearance[`${side}ShinStyle`] === 1 ? 'Pants' : 'Pants2'}Variant`, 'Shin texture');
    add('shoes', 'Shoes');
    if (appearance.frontShoe >= 3) add('shoeColor', 'Shoe color');
    if (appearance.frontShoe === 4) add('bootShinLength', 'Boot height');
  } else if (group === 'Clothing') {
    const female = appearance.bodyType === 1;
    add(female ? 'femaleShirtStyle' : 'shirtStyle', 'Shirt type');
    if (appearance[female ? 'femaleShirtStyle' : 'shirtStyle']) add(female ? 'femaleShirtVariant' : 'shirtVariant', 'Shirt texture');
    add('vestStyle', 'Outerwear');
    if ([8, 9].includes(appearance.vestStyle)) add('outerwearVariant', 'Outerwear texture');
  } else {
    for (const c of controls.filter(c => c.group === group && c.name !== 'hairSet')) {
      if (c.name === 'sideFringe' && !(appearance.hairSet === 2 && appearance.femaleHairStyle >= 14 && appearance.femaleHairStyle <= 19)) continue;
      add(c.name, c.label);
    }
  }
  return names.map(name => {
    const arm = name.endsWith('ArmStyle');
    const source = arm ? {options: [{value: 0, label: 'None'}, {value: 1, label: 'Full sleeve'}]} : byName[name === 'shoes' ? 'frontShoe' : name];
    const texture = labels[name].includes('texture');
    return { ...source, name, label: labels[name], value: arm ? (appearance[name.replace('ArmStyle', 'FullSleeveVariant')] > 0 ? 1 : 0) : (appearance[name === 'shoes' ? 'frontShoe' : name] ?? source.default),
      options: source.options.filter(o => name !== 'shirtStyle' || ![7, 9].includes(o.value)).map(o => ({ ...o, label: texture && o.value > 0 ? `Texture ${o.value}` : o.label })) };
  });
}

/** @param {Record<string, number>} appearance @param {string} name @param {number} value */
export function changeAppearance(appearance, name, value) {
  const next = { ...appearance };
  if (name === 'shoes') { next.frontShoe = value; next.backShoe = value; return next; }
  if (name.endsWith('ArmStyle')) { next[name.replace('ArmStyle', 'FullSleeveVariant')] = value ? 1 : 0; return next; }
  next[name] = value;
  if (name === 'maleHairStyle' || name === 'femaleHairStyle') {
    const male = name === 'maleHairStyle';
    if (value > 0) { next.hairSet = male ? 1 : 2; next[male ? 'femaleHairStyle' : 'maleHairStyle'] = 0; }
    else if (next.hairSet === (male ? 1 : 2)) next.hairSet = 0;
  }
  if (next.headwear === 19) {
    next.hairSet = 0;
    next.maleHairStyle = 0;
    next.femaleHairStyle = 0;
  }
  return next;
}

/** Copy one limb's type and texture choices to the opposite side.
 * @param {Record<string, number>} appearance
 * @param {string} name The limb's type control name.
 */
export function copyLimbToOther(appearance, name) {
  const match = /^(front|back)(SleeveStyle|ArmStyle|ThighStyle|ShinStyle)$/.exec(name);
  if (!match) throw new Error(`Unsupported limb: ${name}`);
  const [, from, kind] = match;
  const to = from === 'front' ? 'back' : 'front';
  const suffixes = {
    SleeveStyle: ['SleeveStyle', 'ShoulderSleeveVariant', 'ShortSleeveVariant', 'ExtendedSleeveVariant'],
    ArmStyle: ['FullSleeveVariant'],
    ThighStyle: ['ThighStyle', 'ThighPantsVariant', 'ThighShortsVariant'],
    ShinStyle: ['ShinStyle', 'ShinPantsVariant', 'ShinPants2Variant'],
  }[kind];
  const next = { ...appearance };
  for (const suffix of suffixes) next[to + suffix] = appearance[from + suffix];
  return next;
}
