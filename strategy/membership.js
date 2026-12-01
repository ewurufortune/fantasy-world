// One character can belong to multiple circles without duplicating their state.
export const memberOf=(character,groupId)=>!!groupId&&(character.group===groupId||character.groups?.includes(groupId)===true);
