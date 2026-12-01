export const SPECIALTIES=[{id:'music',name:'Music'},{id:'screen',name:'Screen'},{id:'fashion',name:'Fashion & Beauty'},{id:'media',name:'Media'},{id:'business',name:'Business'}];
const sets={
 music:'students encoreGuests factory alumni rock country latin afrobeats kpop edm apple producers nightlife aeg legacy genZ birthdayBardi popBoys rosaliaGuests hotGirlGuests lgbtq underground badCompany rnb indie bardiFriends duaFriends rapCollaborators web otf regionalRap opium',
 screen:'comedy factory alumni prestigeActors mainstream police wellnessFriends hollywood encoreGuests families taste youngHollywood couples parents sadBoys comedyFriends court screenFriends',
 fashion:'drag fashion models beauty reality modelsBirthday masquerade luxury duaFriends closeFriends royalGuests',
 media:'spotify gaming internetComedy radio wellness athletes drag spiritual reality tabloid retail wellnessFriends students genZ hotGirlGuests vacationFriends lgbtq badCompany girlsNight closeFriends',
 business:'court producers socialites council artWorld politics philanthropy agency royalty police legacy families royalGuests luxury'
};
export const GROUP_SPECIALTIES={};
for(const [type,ids] of Object.entries(sets))for(const id of ids.split(' '))(GROUP_SPECIALTIES[id]??=[]).push(type);
export const specialtyName=id=>SPECIALTIES.find(s=>s.id===id)?.name||'Any specialty';
// The player chooses their own specialty. Their supporting team inherits it for quest requirements.
export const groupSpecialties=(state,id)=>id==='playerTeam'?(state.teamSpecialty?[state.teamSpecialty]:[]):GROUP_SPECIALTIES[id]||[];
export const groupFitsSlot=(state,id,slot)=>(!slot.groupId||id===slot.groupId)&&(!slot.specialty||groupSpecialties(state,id).includes(slot.specialty));
