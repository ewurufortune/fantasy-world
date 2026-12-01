// Concrete threats are promises of retaliation, never unrecorded cancellations.
export const pressureThreats=[
 'stop posting your music or lose the paid spots in Lucian’s artists’ videos',
 'drop your name from their next radio interview or lose interviews with Lucian’s artists',
 'refuse your next collaboration or lose the chance to feature on his artists’ records',
 'stop recommending you to promoters or lose their own opening slots',
 'delete their posts praising you or lose the paid posts arranged by his publicity team',
 'stop introducing you to producers or lose access to the studio sessions he pays for',
 'refuse to appear in your next video or lose the video work his label sends them',
 'stop putting your songs on their party playlists or lose his artists’ release-party bookings',
 'quit bringing you to casting introductions or stop getting calls from his casting contacts',
 'stop lending you rehearsal space or lose the rehearsals his artists book there',
 'stop wearing your brand in public or lose the sponsored shoots he arranges',
 'stop inviting you onto their livestreams or lose guest appearances from his artists',
 'turn down your next showcase invitation or lose the chance to open his label’s showcases',
 'stop praising you to magazine editors or lose access to his artists for cover shoots',
 'keep you out of their next songwriting session or stop receiving writing work from his label',
 'refuse to introduce you to brand sponsors or lose the endorsement introductions he arranges',
 'stop defending you in interviews or find themselves shut out of his next press event',
 'stop sharing your releases with DJs or lose the club appearances his promoters arrange',
 'refuse to bring you as their guest to premieres or lose the premiere invitations he controls',
 'stop vouching for you with booking agents or lose their place on his preferred-performers list',
];
export function pressureIdentity(s,a){
 const boss=s.characters.find(c=>c.id===(a.rivalry?.broker||s.alliances?.regime?.leader));
 const rival=s.characters.find(c=>c.id===a.rivalry?.rival);
 return {boss:boss?.name||'Lucian Grange',rival};
}
export function pressureVariant(s,a,random){
 const last=s.log?.filter(e=>e.opponentAction?.tactic==='intimidate').at(-1)?.opponentAction?.pressureVariant;
 const pending=s.regimeActions?.filter(x=>x.tactic==='intimidate').at(-1)?.pressureVariant;
 const prior=pending??last;let choice=Math.floor(random()*pressureThreats.length);
 if(choice===prior)choice=(choice+1)%pressureThreats.length;
 return choice;
}
