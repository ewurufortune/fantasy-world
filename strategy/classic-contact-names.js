// Classic mode: first names for people the game only knew by their job ("the playlist curator", "the venue's booker").
// Their nameplate reads "Marcus (Playlist curator)", and when they speak they say "This is Marcus, the playlist curator."
// The name is a steady pick from the job and what they're calling about, so the same contact keeps the same name in the
// scene, the call, the DM and every follow-up on that opportunity. People on your own team keep one name for good:
// your manager and your lawyer are the staff the drama scenes already name (Leo, Marcus).
import {DRAMA} from './classic-data/drama.js';

export const FIRST_NAMES=[
 // English-speaking world
 'Marcus','Dana','Jordan','Taylor','Casey','Morgan','Riley','Avery','Quinn','Jamie','Alex','Sam','Charlie','Robin','Drew',
 'Hannah','Olivia','Emma','Sophie','Grace','Chloe','Lucy','Megan','Holly','Rachel','Laura','Natalie','Claire','Jessica','Amy',
 'James','Oliver','Henry','Jack','Thomas','Daniel','Ben','Luke','Nathan','Ryan','Owen','Elliot','Callum','Simon','Gavin',
 'Tyrone','Darnell','Jamal','Andre','Marlon','Terrence','Keisha','Tasha','Shanice','Monique','Latoya','Imani','Jasmine','Aaliyah','Ebony',
 // West & East Africa
 'Chinedu','Ngozi','Adaeze','Emeka','Tunde','Folake','Bisi','Kemi','Seun','Femi','Yemi','Ifeoma','Chidi','Obinna','Amaka',
 'Kwame','Ama','Kofi','Abena','Yaw','Akosua','Kojo','Esi','Fatou','Moussa','Aminata','Ousmane','Mariama','Ibrahim','Awa',
 'Wanjiru','Kamau','Njeri','Otieno','Achieng','Baraka','Zawadi','Thabo','Lerato','Sipho','Naledi','Themba','Zanele','Bongani','Ayanda',
 // Latin America & Iberia
 'Mateo','Sofia','Valentina','Diego','Camila','Santiago','Lucia','Gabriel','Isabela','Rafael','Mariana','Javier','Paola','Andres','Daniela',
 'Carlos','Elena','Miguel','Ximena','Alejandro','Renata','Joaquin','Catalina','Emilio','Ines','Tiago','Beatriz','Joao','Larissa','Thiago',
 // Europe
 'Luca','Giulia','Matteo','Chiara','Marco','Francesca','Lorenzo','Alessia','Pierre','Camille','Antoine','Manon','Louis','Juliette','Hugo',
 'Lena','Felix','Mia','Jonas','Anna','Lukas','Klara','Elias','Freya','Lars','Ingrid','Nils','Astrid','Sven','Maja',
 'Pieter','Sanne','Daan','Anouk','Niamh','Ciaran','Siobhan','Declan','Aoife','Rhys','Cerys','Ewan','Isla','Fergus','Morag',
 'Katya','Dmitri','Anya','Pavel','Irina','Mikhail','Zofia','Tomasz','Agnieszka','Petra','Milan','Ivana','Stefan','Nikola','Dragana',
 'Yannis','Eleni','Nikos','Sofia','Dimitra','Cem','Elif','Emre','Zeynep','Burak','Selin',
 // Middle East & North Africa
 'Omar','Layla','Yusuf','Nour','Karim','Yasmin','Tariq','Rania','Hassan','Leila','Samir','Dalia','Ziad','Mona','Faris',
 'Amir','Shirin','Reza','Parisa','Dariush','Noa','Eitan','Tamar','Yael','Avi',
 // South Asia
 'Priya','Arjun','Ananya','Rohan','Kavya','Vikram','Meera','Aditya','Divya','Rahul','Neha','Sanjay','Pooja','Kiran','Anjali',
 'Imran','Ayesha','Bilal','Sana','Farhan','Zara','Nimal','Ishara','Ravi','Tara',
 // East & Southeast Asia
 'Hiroshi','Yuki','Kenji','Aiko','Takeshi','Hana','Ren','Sakura','Daichi','Mei','Min-jun','Ji-woo','Seo-yeon','Hyun','Soo-ah',
 'Wei','Lin','Jun','Xiu','Hao','Yan','Chen','Li Na','Bao','Linh','Minh','Thao','Anh','Duc','Mai',
 'Arif','Putri','Rizal','Siti','Bayu','Dewi','Somchai','Ploy','Niran','Malee','Joshua','Angelica','Paolo','Bea','Migs',
 // Caribbean & Pacific
 'Kemar','Shanelle','Delroy','Tamika','Rohan','Kezia','Leroy','Nadia','Marlene','Desmond','Kai','Leilani','Mana','Tane','Aroha',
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
