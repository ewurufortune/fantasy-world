import {validateAppearance} from './character.mjs';
export function assertNpcEditing(character,membership,now=Date.now()){
 if(!character||['player','ivan'].includes(character.id))throw Error('Use the player customizer to edit your own character.');
 if(!Number.isFinite(membership?.expiresAt)||membership.expiresAt<=now)throw Error('Appearance editing is locked.');
}
export function applyNpcAppearance(character,appearance,membership){
 assertNpcEditing(character,membership);validateAppearance(appearance);
 character.appearance=structuredClone(appearance);
}
