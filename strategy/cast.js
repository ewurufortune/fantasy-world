// Added characters are fictional reconstruction choices, not recovered AFMP scenario data.
export const leaders={students:'nikoleta',web:'lara',court:'vesna',council:'mayor',police:'petrov',radio:'dragan',retail:'milan',factory:'dara'};
export const roles={nikoleta:'Association chair',ivan:'Organizer',slobodan:'Student campaigner',lara:'Studio director',aleks:'Presenter',mirna:'Court clerk',mayor:'Mayor',petrov:'Police commander',vesna:'Chief judge',milan:'Association chair',dragan:'Station director',dara:'Factory representative'};
const add=(id,name,group,side,role,bio,portrait)=>({id,name,group,side,role,bio,portrait,skills:role.includes('Editor')?['Writing','Political']:['Negotiation','Logistics'],profile:32+portrait%5*7,influence:42+portrait%4*8,status:'available',until:0,location:group,training:0,fear:30,enthusiasm:60});
export const additions=[
add('boris','Boris Stankovic','students','regime','Student treasurer','Supports the mayor because city scholarships pay for his studies, despite his association backing the movement.',12),
add('toma','Toma Nikolic','web','neutral','Developer','Wants the designers to stay out of politics and protect their jobs.',13),
add('sanja','Sanja Peric','web','regime','Account manager','The studio backs the students; she still depends on municipal clients.',14),
add('emil','Emil Vasic','court','neutral','Records officer','Wants a trustworthy court but is afraid of choosing sides.',15),
add('irena','Irena Djuric','council','regime','Budget director','Keeps the mayor’s contracts and loyal department heads funded.',16),
add('luka','Luka Simic','council','neutral','Junior administrator','Sees favors being traded but has not committed to the students.',17),
add('ana','Ana Ristic','police','neutral','Patrol officer','Worries that intimidating students is turning the public against the police.',18),
add('viktor','Viktor Babic','police','regime','Operations officer','Believes the commander’s promise that loyalty protects careers.',19),
add('jelena','Jelena Stojic','radio','neutral','News editor','Needs a credible reason to challenge her station’s official line.',20),
add('nenad','Nenad Petric','retail','regime','Contract supplier','Profits directly from city purchases and favors the government.',21),
add('mila','Mila Lazic','retail','neutral','Shop owner','Cannot afford a long boycott, but is tired of paying for political favors.',22),
add('goran','Goran Kovac','factory','regime','Sales director','The factory is unaligned; he backs the mayor to protect public contracts.',23),
add('leila','Leila Hadzic','factory','neutral','Shift representative','Wants safer work and steady pay before committing her coworkers.',24),
add('vera','Vera Pavic','public','neutral','Neighborhood voice','One resident’s perspective, not a leader or representative of the whole public.',25),
add('stefan','Stefan Milic','public','regime','Local resident','Credits the government for his family’s livelihood. Does not speak for everyone.',26),
add('nadja','Nadja Ilic','public','neutral','Local resident','Wants convincing results before backing either side.',27)
];
