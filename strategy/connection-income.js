// Flavor for the existing weekly payout; these receipts never create extra earnings.
// A Premium bonus is paid by the engine and only shared across the receipts here.
const types={
 artist:['rock','country','latin','afrobeats','kpop','apple','producers','legacy','students','genZ','popBoys','rosaliaGuests','underground','rnb','sadBoys','indie','rapCollaborators','web','otf','regionalRap','opium',n=>`${n} got you paid to make a cameo in a vicious diss video.`,n=>`${n} got you paid to host a rapper’s scandal-soaked comeback party.`,n=>`${n} got you paid to play a rapper’s love interest in a music video.`,n=>`${n} got you paid to record a birthday shout-out for a producer’s secret girlfriend.`],
 nightlife:['nightlife','edm','aeg','encoreGuests','birthdayBardi','hotGirlGuests','lgbtq','bardiFriends',n=>`${n} got you paid to host a powder-room afterparty.`,n=>`${n} got you paid to host an invite-only penthouse afterparty.`,n=>`${n} got you paid to judge a nightclub’s best-dressed contest.`,n=>`${n} got you paid to lead the birthday toast at an adults-only pool party.`],
 fashion:['fashion','models','modelsBirthday','police','luxury',n=>`${n} got you paid to sit front row at a barely-dressed fashion show.`,n=>`${n} got you paid to wear a designer’s outfit to lunch with tipped-off photographers.`,n=>`${n} got you paid to model a socialite’s clothing line in their penthouse.`],
 beauty:['beauty','wellness','wellnessFriends','masquerade',n=>`${n} got you paid to pose with the products at a billionaire’s vanity-brand launch.`,n=>`${n} got you paid to demonstrate a gold face mask at a private spa party.`,n=>`${n} got you paid to pose beside a perfume bottle at an influencer’s hotel launch.`],
 private:['socialites','royalty','retail','hollywood','families','royalGuests','vacationFriends',n=>`${n} got you paid to make an appearance at a champagne-soaked yacht party.`,n=>`${n} got you paid to mingle with guests at a no-phones, no-questions yacht party.`,n=>`${n} got you paid to join a millionaire’s yacht dinner as their glamorous plus-one.`,n=>`${n} got you paid to sing happy birthday at a no-cameras villa party.`],
 backing:['council','agency','court',n=>`${n} secured your weekly payment from a publicity-shy backer.`],
 digital:['spotify','gaming','internetComedy','radio',n=>`${n} got you paid to take sides in a staged celebrity-feud reaction video.`,n=>`${n} got you paid to flirt in a dating-app advert.`,n=>`${n} got you paid to film a staged shopping spree for a boutique’s social page.`],
 screen:['comedy','factory','alumni','prestigeActors','mainstream','youngHollywood','comedyFriends','screenFriends',n=>`${n} got you paid to walk the red carpet at a scandal-hit film’s premiere.`,n=>`${n} got you paid to play the jealous ex in a soap-opera promo.`,n=>`${n} got you paid to pose as a mystery date for a reality-show teaser.`],
 community:['artWorld','athletes','drag','politics','philanthropy','spiritual',n=>`${n} got you paid to host a wealthy collector’s private art viewing.`,n=>`${n} got you paid to judge costumes at a neighbourhood drag night.`],
};
export const CONNECTION_REASONS={
 artist:[n=>`${n} recommended you for a paid guest appearance. Your fee came through.`,n=>`${n} put your name forward for a paid studio session. The session fee has arrived.`,n=>`${n} introduced you to an artist who needed a guest for a promotional video. They paid for your time.`],
 nightlife:[n=>`${n} got you a paid appearance at a club opening.`,n=>`${n} arranged a fee for you to join a club’s guest list and pose for its photos.`,n=>`${n} introduced you to a party promoter who paid you to host the evening.`],
 fashion:[n=>`${n} recommended you for a clothing campaign. Your modelling fee arrived.`,n=>`${n} arranged a paid appearance at a designer’s launch.`,n=>`${n} put you forward for a fashion shoot. The client paid your fee.`],
 beauty:[n=>`${n} got you a paid shoot for a beauty campaign.`,n=>`${n} introduced you to a skincare brand that paid you to appear in its launch photos.`,n=>`${n} arranged a paid product demonstration for a beauty retailer.`],
 private:[n=>`${n} introduced you to someone who paid you to host a private birthday party.`,n=>`${n} arranged a paid guest appearance at a private dinner.`,n=>`${n} recommended you to a party planner. Your appearance fee came through.`],
 backing:[n=>`${n} sent this week’s backing payment. They’re betting on your career.`,n=>`${n} arranged another payment from your backers to help keep your career moving.`,n=>`${n} renewed your weekly support. They want you to have time to focus on your career.`],
 digital:[n=>`${n} put you in touch with a sponsor who paid for a post.`,n=>`${n} arranged a paid appearance in a sponsored video.`,n=>`${n} brought you a paid guest spot on a sponsored livestream.`],
 screen:[n=>`${n} recommended you for a small paid part in a promotional film.`,n=>`${n} introduced you to a casting contact who booked you for an advert.`,n=>`${n} arranged a paid guest appearance at a screening.`],
 community:[n=>`${n} recommended you as a paid host for a local event.`,n=>`${n} introduced you to an event organiser who paid you to present an award.`,n=>`${n} arranged a paid appearance at a community festival.`],
 social:[n=>`${n} recommended you to an event organiser. Your guest appearance fee arrived.`,n=>`${n} introduced you to a brand that paid you for a promotional shoot.`,n=>`${n} brought you a paid invitation to a launch party.`,n=>`${n} got you paid to host a millionaire’s divorce party.`,n=>`${n} got you paid to host a lavish breakup brunch.`,n=>`${n} got you paid to play matchmaker at a private singles mixer.`],
};
for(const [type,entries] of Object.entries(types)) CONNECTION_REASONS[type].push(...entries.filter(entry=>typeof entry==='function'));
export function connectionIncomeType(g){return Object.keys(types).find(type=>types[type].includes(g.id))||(g.powerBase==='Music'||g.powerBase==='Rap circles'?'artist':'social');}
const hash=value=>{let h=0;for(const c of String(value))h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;h=Math.imul(h^(h>>>16),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);return (h^(h>>>16))>>>0;};
export function connectionIncome(s,bonus=0){
 let total=0,paid=0;
 const rows=s.groups.filter(g=>g.side==='movement'&&!g.audience&&g.income>0).map(g=>{
  total+=g.income*(g.disruption?.5:1);const amount=Math.round(total)-paid;paid+=amount;
  const contact=s.characters.find(c=>c.id===g.leader&&c.id!=='ivan'&&!['dead','removed'].includes(c.status))||s.characters.find(c=>c.group===g.id&&c.id!=='ivan'&&!['dead','removed'].includes(c.status));
  const name=contact?.name||'Your connections',type=connectionIncomeType(g),options=CONNECTION_REASONS[type];
  const order=options.map((_,i)=>i).sort((a,b)=>hash(`${s.seed}:${g.id}:${a}`)-hash(`${s.seed}:${g.id}:${b}`)||a-b);
  const variant=order[Math.floor(s.day/7)%order.length];
  let detail=options[variant](name);
  if(g.disruption)detail+=' Disrupted plans cut this week’s income in half.';
  return {groupId:g.id,groupName:g.name,contact:contact?.name||null,type,amount,detail,variant};
 });
 if(!bonus)return rows;
 if(!rows.length)return [{groupId:'premium',groupName:'♛',contact:null,type:'premium',amount:bonus,detail:'You got paid for appearances arranged by your connections.',variant:0,premium:bonus}];
 rows.forEach((r,i)=>{const share=Math.floor(bonus/rows.length)+(i<bonus%rows.length?1:0);if(share){r.amount+=share;r.premium=share;r.detail+=` ♛ +$${share}K.`;}});
 return rows;
}
