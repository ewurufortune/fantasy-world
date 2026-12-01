// Real-world Grammy Award leaders: career wins through the 68th Annual Grammy Awards (February 1, 2026).
// Sources: Wikipedia's "List of Grammy Award records" (overall, female, group and rapper tables) and each artist's
// awards page, checked November 2026. Only figures we could confirm are listed; nobody here is an NPC unless the
// roster already has them (matched by name in classic-career.js).
export const GRAMMY_LEADERS_AS_OF='68th Grammy Awards, February 1, 2026';
export const GRAMMY_LEADERS=[
 ['Beyoncé',35],['Georg Solti',31],['Chick Corea',29],['Quincy Jones',28],
 ['Alison Krauss',27],['Kendrick Lamar',27],['John Williams',27],['Pierre Boulez',26],
 ['Vladimir Horowitz',25],['Stevie Wonder',25],['David Frost',25],['Jay-Z',25],
 ['Kanye West',24],['Şerban Ghenea',24],['Vince Gill',22],['U2',22],
 ['Pat Metheny',20],['Al Schmitt',20],['Bruce Springsteen',20],['Henry Mancini',20],['Kirk Franklin',20],['Yo-Yo Ma',20],
 ['Aretha Franklin',18],['CeCe Winans',18],['Alicia Keys',17],
 ['Adele',16],['Lady Gaga',16],['Bruno Mars',16],
 ['Eminem',15],['Foo Fighters',15],
 ['Taylor Swift',14],['Pharrell Williams',14],
 ['Ella Fitzgerald',13],['Bonnie Raitt',13],['Emmylou Harris',13],
 ['Brandi Carlile',11],['Joni Mitchell',11],
 ['Billie Eilish',10],['Dolly Parton',10],['Norah Jones',10],
 ['Bad Bunny',6],
].map(([name,wins])=>({name,wins}));
