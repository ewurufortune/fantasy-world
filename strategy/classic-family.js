// Family trees for everyone in the Realms: who is married to whom, whose child is whose, who are brothers and sisters.
// It's one web of people, so any person's tree (parents, brothers and sisters, spouse, children, grandchildren) is
// read from it the same way, whether they rule a place or stand in a tavern.
//
// Families are taken from the books, films and shows. Where a ruler had none we added our own people, listed in
// MADE_UP, so the places that pass from parent to child have heirs with names.

/** Husband and wife (or partners who live as such). */
const MARRIED=[
 ['Eddard Stark','Catelyn Tully'],['Sansa Stark','Lord Edric Cerwyn'],['Rhaegar Targaryen','Lyanna Stark'],
 ['Tywin Lannister','Joanna Lannister'],['Cersei Lannister','Robert Baratheon'],['Aerys II Targaryen','Rhaella Targaryen'],
 ['Randyll Tarly','Melessa Florent'],['Samwell Tarly','Gilly'],['Davos Seaworth','Marya Seaworth'],['Bronn of the Blackwater','Lollys Stokeworth'],
 ['Arathorn','Gilraen'],['Aragorn','Arwen Undómiel'],['Elrond','Celebrían'],['Celeborn','Galadriel'],['Drogo Baggins','Primula Brandybuck'],
 ['Samwise Gamgee','Rosie Cotton'],['Elanor Gamgee','Fastred of Greenholm'],['Saradoc Brandybuck','Esmeralda Took'],['Merry Brandybuck','Estella Bolger'],
 ['Paladin Took','Eglantine Banks'],['Pippin Took','Diamond of Long Cleeve'],['Faramir','Éowyn'],['Barliman Butterbur','Marigold Butterbur'],
 ['James Potter','Lily Potter'],['Harry Potter','Ginny Potter'],['Arthur Weasley','Molly Weasley'],['Ron Weasley','Hermione Granger'],
 ['Frank Longbottom','Alice Longbottom'],['Neville Longbottom','Hannah Abbott'],['Luna Lovegood','Rolf Scamander'],['George Weasley','Angelina Johnson'],
 ['Minerva McGonagall','Elphinstone Urquart'],['Madam Rosmerta','Barnaby Pelt'],['Geralt of Rivia','Yennefer of Vengerberg'],['Duny','Pavetta'],
 ['Caspian X','Queen Aurelia'],['Mr. Tumnus','Brenna'],
];
/** Parent, then their children. A child with two parents is listed under both. */
const CHILDREN={
 'Eddard Stark':['Robb Stark','Sansa Stark','Arya Stark','Bran Stark','Rickon Stark'],'Catelyn Tully':['Robb Stark','Sansa Stark','Arya Stark','Bran Stark','Rickon Stark'],
 'Rhaegar Targaryen':['Jon Snow'],'Lyanna Stark':['Jon Snow'],'Sansa Stark':['Rickard Stark','Lyarra Stark'],'Lord Edric Cerwyn':['Rickard Stark','Lyarra Stark'],
 'Tywin Lannister':['Cersei Lannister','Jaime Lannister','Tyrion Lannister'],'Joanna Lannister':['Cersei Lannister','Jaime Lannister','Tyrion Lannister'],
 'Cersei Lannister':['Joffrey Baratheon','Myrcella Baratheon','Tommen Baratheon'],
 'Aerys II Targaryen':['Rhaegar Targaryen','Viserys Targaryen','Daenerys Targaryen'],'Rhaella Targaryen':['Rhaegar Targaryen','Viserys Targaryen','Daenerys Targaryen'],
 'Randyll Tarly':['Samwell Tarly','Dickon Tarly'],'Melessa Florent':['Samwell Tarly','Dickon Tarly'],'Samwell Tarly':['Little Sam'],'Gilly':['Little Sam'],
 'Selwyn Tarth':['Brienne of Tarth'],'Davos Seaworth':['Matthos Seaworth','Devan Seaworth'],'Marya Seaworth':['Matthos Seaworth','Devan Seaworth'],
 'Tormund Giantsbane':['Toregg','Torwynd','Dormund','Munda'],
 'Arathorn':['Aragorn'],'Gilraen':['Aragorn'],'Aragorn':['Eldarion','Gilraen the Younger'],'Arwen Undómiel':['Eldarion','Gilraen the Younger'],'Eldarion':['Elendur'],
 'Elrond':['Elladan','Elrohir','Arwen Undómiel'],'Celebrían':['Elladan','Elrohir','Arwen Undómiel'],'Celeborn':['Celebrían'],'Galadriel':['Celebrían'],
 'Thranduil':['Legolas'],'Glóin':['Gimli'],'Drogo Baggins':['Frodo Baggins'],'Primula Brandybuck':['Frodo Baggins'],'Hamfast Gamgee':['Samwise Gamgee'],
 'Samwise Gamgee':['Elanor Gamgee','Frodo Gardner','Rose Gardner','Merry Gardner','Pippin Gardner'],'Rosie Cotton':['Elanor Gamgee','Frodo Gardner','Rose Gardner','Merry Gardner','Pippin Gardner'],
 'Elanor Gamgee':['Elfstan Fairbairn'],'Fastred of Greenholm':['Elfstan Fairbairn'],
 'Saradoc Brandybuck':['Merry Brandybuck'],'Esmeralda Took':['Merry Brandybuck'],'Paladin Took':['Pippin Took'],'Eglantine Banks':['Pippin Took'],
 'Pippin Took':['Faramir Took'],'Diamond of Long Cleeve':['Faramir Took'],'Denethor':['Boromir','Faramir'],'Théodwyn':['Éomer','Éowyn'],
 'Faramir':['Elboron'],'Éowyn':['Elboron'],
 'Barliman Butterbur':['Tobold Butterbur','Daisy Butterbur'],'Marigold Butterbur':['Tobold Butterbur','Daisy Butterbur'],'Tobold Butterbur':['Little Barley Butterbur'],
 'James Potter':['Harry Potter'],'Lily Potter':['Harry Potter'],'Harry Potter':['James Sirius Potter','Albus Severus Potter','Lily Luna Potter'],
 'Ginny Potter':['James Sirius Potter','Albus Severus Potter','Lily Luna Potter'],
 'Arthur Weasley':['Bill Weasley','Charlie Weasley','Percy Weasley','Fred Weasley','George Weasley','Ron Weasley','Ginny Potter'],
 'Molly Weasley':['Bill Weasley','Charlie Weasley','Percy Weasley','Fred Weasley','George Weasley','Ron Weasley','Ginny Potter'],
 'Ron Weasley':['Rose Weasley','Hugo Weasley'],'Hermione Granger':['Rose Weasley','Hugo Weasley'],'George Weasley':['Fred Weasley II','Roxanne Weasley'],
 'Angelina Johnson':['Fred Weasley II','Roxanne Weasley'],'Frank Longbottom':['Neville Longbottom'],'Alice Longbottom':['Neville Longbottom'],
 'Xenophilius Lovegood':['Luna Lovegood'],'Luna Lovegood':['Lorcan Scamander','Lysander Scamander'],'Rolf Scamander':['Lorcan Scamander','Lysander Scamander'],
 'Robert McGonagall':['Isobel McGonagall'],'Madam Rosmerta':['Tilly Pelt'],'Barnaby Pelt':['Tilly Pelt'],
 'Duny':['Ciri'],'Pavetta':['Ciri'],'Aldona Dijkstra':['Jakub Dijkstra'],
 'Caspian IX':['Caspian X'],'Caspian X':['Prince Rilian'],'Queen Aurelia':['Prince Rilian'],'Prince Rilian':['Prince Tirian'],
 'Mr. Tumnus':['Tavin'],'Brenna':['Tavin'],'Tavin':['Little Tumnus'],
};
/** Brothers and sisters whose parents aren't named here. */
const SIBLINGS=[
 ['Peter Pevensie','Susan Pevensie','Edmund Pevensie','Lucy Pevensie'],['Sandor Clegane','Gregor Clegane'],['Minerva McGonagall','Malcolm McGonagall','Robert McGonagall'],
 ['Rubeus Hagrid','Grawp'],['Sigismund Dijkstra','Aldona Dijkstra'],
];
/** Foster bonds: who raised whom. */
const RAISED={'Vesemir':['Geralt of Rivia','Lambert','Eskel'],'Geralt of Rivia':['Ciri'],'Yennefer of Vengerberg':['Ciri'],'Bilbo Baggins':['Frodo Baggins']};
/** Our own people, added where a ruler's family was missing. */
export const MADE_UP=new Set(['Lord Edric Cerwyn','Rickard Stark','Lyarra Stark','Gilraen the Younger','Elendur','Marigold Butterbur','Tobold Butterbur','Daisy Butterbur',
 'Little Barley Butterbur','Isobel McGonagall','Barnaby Pelt','Tilly Pelt','Aldona Dijkstra','Jakub Dijkstra','Queen Aurelia','Prince Tirian','Brenna','Tavin','Little Tumnus']);

const uniq=a=>[...new Set(a)];
const parentsOf=name=>Object.keys(CHILDREN).filter(p=>CHILDREN[p].includes(name));
const childrenOf=name=>CHILDREN[name]||[];
const spousesOf=name=>MARRIED.filter(m=>m.includes(name)).map(m=>m[0]===name?m[1]:m[0]);
const siblingsOf=name=>uniq([...parentsOf(name).flatMap(childrenOf),...SIBLINGS.filter(g=>g.includes(name)).flat()]).filter(n=>n!==name);
const person=name=>({name,madeUp:MADE_UP.has(name)});

/** A person's family tree: parents, brothers and sisters, spouse, children, grandchildren, and who raised them or whom
 * they raised. Every list is empty for someone with no known family. */
export function familyOf(name){
 const children=childrenOf(name);
 const tree={
  parents:parentsOf(name).map(person),siblings:siblingsOf(name).map(person),spouse:spousesOf(name).map(person),
  children:children.map(person),grandchildren:uniq(children.flatMap(childrenOf)).map(person),
  raisedBy:Object.keys(RAISED).filter(r=>RAISED[r].includes(name)).map(person),raised:(RAISED[name]||[]).map(person),
 };
 tree.size=Object.values(tree).reduce((n,l)=>n+l.length,0);
 return tree;
}
/** Everyone the family web knows about. */
export function everyone(){
 return uniq([...MARRIED.flat(),...Object.keys(CHILDREN),...Object.values(CHILDREN).flat(),...SIBLINGS.flat(),...Object.keys(RAISED),...Object.values(RAISED).flat()]);
}
