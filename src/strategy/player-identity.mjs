// The character creator is the source of truth; keep its identity with its campaign.
export const playerName=profile=>profile.stageName?.trim()||profile.name?.trim()||'The Player';
export const newPlayerProfile=profile=>({...profile,name:'',stageName:'',created:false});
export function attachPlayerIdentity(game,profile,appearance){
 game.playerIdentity=JSON.parse(JSON.stringify({profile:{...profile,created:true},appearance}));
 const player=game.characters.find(c=>c.id==='ivan');if(player)player.name=playerName(profile);
 const team=game.groups.find(g=>g.id==='playerTeam');if(team){team.name=`Team ${playerName(profile)}`;team.short=team.name;}
}
export function savedPlayerIdentity(campaign,profileSave){return campaign?.playerIdentity?.profile&&campaign?.playerIdentity?.appearance?campaign.playerIdentity:profileSave;}
