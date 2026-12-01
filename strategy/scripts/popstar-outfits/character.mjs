import controls from './controls.json' with { type: 'json' };

export const ARTBOARD = 'Main';
export const STATE_MACHINE = 'State Machine 1';
export const controlGroups = ['Face & body', 'Clothing', 'Sleeves', 'Pelvis', 'Legs & shoes', 'Hair & details', 'Music'];
export const defaultAppearance = Object.fromEntries(controls.map(c => [c.name, c.default]));
export const actions = [
  'Reset', 'Listening idle', 'Nod yes', 'Shake head no', 'Small shrug', 'Large shrug',
  'Point at person', 'Point toward object', 'Dismissive wave', 'Nervous fidget',
  'Laugh / chuckle', 'Angry accusation', 'Sad posture', 'Wipe tears', 'Greeting wave',
  'Goodbye wave', 'Applause', 'Facepalm', 'Embarrassed / shy', 'Flirty pose',
  'Defensive recoil', 'Pleading', 'Whisper / lean closer', 'Suspicious look around',
  'Checking phone', 'Holding object', 'Showing object', 'Sitting down', 'Standing up',
  'Walking', 'Running',
  'Dance — Hip-hop groove', 'Dance — Step touch', 'Dance — Body roll', 'Dance — Overhead wave', 'Dance — Shuffle', 'Dance — Twerk', 'On a call',
];

/** @param {Record<string, number>} values */
export function validateAppearance(values) {
  for (const [name, value] of Object.entries(values)) {
    const control = controls.find(c => c.name === name);
    if (!control || !control.options.some(o => o.value === value)) {
      throw new Error(`Unsupported character option: ${name}=${value}`);
    }
  }
  return values;
}

// A narrow adapter keeps both runtimes on the same Data-only contract.
export function playAction(adapter, action) {
  if (!Number.isInteger(action) || action < 0 || action >= actions.length) {
    throw new Error(`Unsupported story action: ${action}`);
  }
  adapter.setNumber('storyAction', action);
  adapter.fireTrigger('playStoryAction');
}

export function stationaryPerformance(mode) { return [2, 4, 5, 6, 7, 8].includes(mode); }
export function canPlayAction(appearance, id) { return !stationaryPerformance(appearance.musicMode) || id < 29; }

// Torso number -> matching sleeve number as displayed after the initial reversal.
// Unconfirmed torso numbers 1 and 13 retain their current selection.
export const longSleeveMatches={14:13,12:2,11:7,10:5,9:1,8:9,7:10,6:3,5:6,4:11,3:4,2:8};
export function toRiveAppearance(values) {
  validateAppearance(values);
  return Object.fromEntries(Object.entries(values).map(([name,value])=>{
    if(!/^(front|back)(Shoulder|Short|Extended|Full)SleeveVariant$/.test(name)||value===0)return [name,value];
    const matched=/^(front|back)(Shoulder|Full)SleeveVariant$/.test(name)?(longSleeveMatches[value]??value):value;
    return [name,15-matched];
  }));
}
