// Classic mode: first names for people the game only knew by their job ("the town crier", "the tourney marshal").
// Their nameplate reads "Marcus (Playlist curator)", and when they speak they say "This is Marcus, the playlist curator."
// The name is a steady pick from the job and what they're calling about, so the same contact keeps the same name in the
// scene, the call, the DM and every follow-up on that opportunity. People on your own team keep one name for good:
// your manager and your lawyer are the staff the drama scenes already name (Leo, Marcus).
import {DRAMA} from './classic-data/drama.js';

// Fantasy World: the first names of the Realms' ordinary folk (Bree-land, the Shire, the North, the Reach and
// King's Landing, the Continent, Narnia's villages). Never a franchise character's own name.
export const FIRST_NAMES=[
 // Bree-land and the Shire
 'Hob','Nob','Tom','Wat','Dudo','Odo','Milo','Bert','Ted','Harry','Will','Bill','Jem','Cob','Filbert',
 'Mabel','Daisy','Poppy','Rosa','Lily','Marigold','Primula','Myrtle','Esme','Bell','Ruby','Lobelia','Hilda','Peony','Elsie',
 // The North and the Riverlands
 'Bram','Rolf','Hal','Wyl','Alyn','Jory','Torrhen','Edric','Willam','Harwin','Mors','Jonnel','Cregan','Rodrik','Osric',
 'Jonelle','Alys','Lyra','Wylla','Bethany','Sarra','Mya','Jeyne','Ellyn','Maege','Alysane','Marna','Gella','Tansy','Willow',
 // The Reach, the Crownlands and Dorne
 'Garth','Leo','Tybalt','Lorent','Moryn','Ormund','Quill','Dunstan','Arron','Aldo','Perwyn','Symond','Alester','Corwin','Ulwyck',
 'Elinor','Alla','Megga','Leonette','Desmera','Taena','Falyse','Senelle','Adela','Nymella','Larra','Rhonda','Merry','Jayne','Delena',
 // The Continent (Novigrad, Temeria, Redania, Toussaint)
 'Jarek','Bartek','Olaf','Stefan','Mikul','Ewald','Gerd','Hubert','Konrad','Radek','Tomira','Ilse','Marlene','Nadia','Joanna',
 'Ida','Agnes','Greta','Sabina','Vivienne','Corinne','Berta','Wilma','Ottilia','Lenka','Rosalind','Hedda','Marta','Zofia','Edna',
 // Narnia's villages and Calormen
 'Alder','Tam','Dar','Fenn','Robin','Oswin','Wren','Briar','Ash','Hazel','Fern','Ivy','Holly','Clover','Bryony',
];
// Unique names only (a few belong to more than one place).
const NAMES=[...new Set(FIRST_NAMES)];

const hash=t=>{let h=7;for(const ch of String(t))h=(h*31+ch.charCodeAt(0))%2147483647;return h;};
const upper=t=>t?t[0].toUpperCase()+t.slice(1):t;
// Your own team: the same person whatever they're calling about.
const TEAM={'your manager':DRAMA.staff?.manager?.name,'your lawyer':DRAMA.staff?.lawyer?.name};
const firstOf=full=>String(full||'').replace(/^(Judge|Officer|Sgt\.|Dr\.) /,'').split(' ')[0];
// Jobs that are a place or a company rather than a person: whoever calls is someone "from" there.
const ORG=/^the (palace|court|studio|publisher|distributor|label|auditors|relief fund|fashion house|couture house|mayor's office|campaign office|designer's team|brand's team|brand's PR team)$/i;

/** A steady first name for this job and what it's about (`about` is the opportunity or story it's for). */
export function firstNameFor(role,about=''){
 const r=String(role||'').toLowerCase();
 if(TEAM[r])return firstOf(TEAM[r]);
 return NAMES[hash(/^your /.test(r)?r:`${r}|${about}`)%NAMES.length];
}
/** "the playlist curator" → "Playlist curator"; "an A&R at the label" → "A&R at the label". */
export const roleLabel=role=>upper(String(role||'').replace(/^(the|a|an) /i,''));
/** Is this job a place or company, not a person? */
export const isOrg=role=>ORG.test(String(role||''));
/** Someone known only by their job, with a name: nameplate, first name, and how they say who they are. */
export function namedContact(role,about=''){
 const first=firstNameFor(role,about),label=roleLabel(role);
 // "Marcus, the playlist curator" / "Amara from the fashion house"
 const intro=isOrg(role)?`${first} from ${role}`:`${first}, ${role}`;
 return {first,label,name:`${first} (${label})`,intro};
}
