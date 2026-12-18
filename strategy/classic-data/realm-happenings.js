// What's on at each place in the Realms this week, at your tier: Popstar's happenings for Fantasy World. Popstar picks a
// "what's on" line per place from your grade (the studio has a podcast taping in Room C at D and Beyoncé's secret
// album session at S), and the person who calls says they were there for it. Here the same: a D hero at The Chameleon
// sees a first night on the open stage; an S hero sees Dandelion's farewell ballad for the king. A great event at a place
// (classic-stream.js STREAM_EVENTS) always takes the line first.
// Each place: five lists, D to S. Every line reads after "I was at …", so it starts lower case unless it starts with a name.
export const REALM_HAPPENINGS={
 // Shared places
 home:[
  ['Barliman Butterbur’s cheese night in the common room','a wet night with travellers packed into the common room'],
  ['a Shire wedding party staying the night at the Pony','a Dwarf caravan from the Blue Mountains stopping for supper'],
  ['the Rangers of the North meeting in a back parlour','Sansa Stark’s riders resting on their way south'],
  ['Gandalf’s fireworks over the inn yard','Tyrion Lannister passing through with a cart of Dornish wine'],
  ['the whole Fellowship back together at the Prancing Pony','King Elessar’s royal visit, with banners down the East Road'],
 ],
 club:[
  ['Tamsin Reedwell’s first night on the open stage','a Redanian students’ poetry night'],
  ['Priscilla rehearsing a new ballad','Zoltan Chivay’s birthday supper'],
  ['a Redanian noble’s masked ball','Dandelion’s new comedy on the little stage'],
  ['Dandelion singing for Novigrad’s guild masters','Yennefer of Vengerberg’s private supper upstairs'],
  ['Dandelion’s farewell ballad for King Radovid’s court','Geralt and Yennefer’s wedding party'],
 ],
 events:[
  ['the squires’ tilting practice','a horse fair on the melee field'],
  ['Podrick Payne’s first joust','the Gold Cloaks’ archery contest'],
  ['Jaime Lannister riding the lists for practice','the Highgarden knights’ challenge'],
  ['Brienne of Tarth’s melee against the Kingsguard','Cersei Lannister’s name-day tourney'],
  ['Daenerys Targaryen landing Drogon beside the lists','the Hand’s tourney, with every great house in the stands'],
 ],
 yacht:[
  ['Círdan’s shipwrights caulking the hulls','fishermen from Harlond trading at the quay'],
  ['Davos Seaworth mooring his ship alongside','a Braavosi trading galley in the harbour'],
  ['King Caspian’s Dawn Treader taking on water','an Ironborn longship fleet at anchor'],
  ['Galadriel walking the quay at dusk','Elrond’s household loading a ship for the West'],
  ['the last elven ship sailing into the West','Frodo, Bilbo and Gandalf boarding the white ship'],
 ],
 police:[
  ['Sergeant Oren fining a drunk from Flea Bottom','the Gold Cloaks’ Saturday roll call'],
  ['Bronn of the Blackwater bailing out his men','a pickpocket from Fishmonger’s Square in the cells'],
  ['Varys questioning one of his little birds','a new commander of the Gold Cloaks being sworn in'],
  ['Tyrion Lannister inspecting the watch','Cersei Lannister’s order to double the Mud Gate guard'],
  ['the Hand reviewing the whole City Watch','Daenerys’s Unsullied taking over the Mud Gate'],
 ],
 court:[
  ['a petition about Flea Bottom’s wells','a merchants’ complaint about the Street of Steel tolls'],
  ['Missandei reading the Unsullied’s report','Davos Seaworth pleading for the fishermen of Blackwater Bay'],
  ['Sansa Stark arguing the North’s grain tax','Varys reporting on the Free Cities'],
  ['Tyrion Lannister presiding as Hand','Cersei Lannister’s audience with the envoys of Braavos'],
  ['Daenerys Targaryen calling the whole small council','the council that will crown a new king'],
 ],
 // The Realms' own places
 winterfell:[
  ['the stable boys wrestling in the yard','Old Nan’s stories by the kitchen fire'],
  ['Samwell Tarly cataloguing the library','a Wildling trade day at the gate'],
  ['Sansa Stark’s harvest feast in the Great Hall','Arya Stark training the girls in the yard'],
  ['Jon Snow back from Castle Black','the lords of the North swearing to Lady Stark'],
  ['Daenerys Targaryen’s dragons over the walls','a royal wedding in the godswood'],
 ],
 castleblack:[
  ['Elsbeth’s Sunday stew in the mess','new recruits taking their vows'],
  ['Tormund’s Wildlings trading furs at the gate','a ranging party back from the Haunted Forest'],
  ['Tormund Giantsbane’s arm-wrestling night in the mess','the Lord Commander’s inspection of the Wall'],
  ['Jon Snow leading a ranging beyond the Wall','Brienne of Tarth training the new brothers'],
  ['Daenerys landing Drogon on top of the Wall','the whole Night’s Watch lining the Wall for the king'],
 ],
 kingslanding:[
  ['the Flea Bottom fish market','Hot Pie selling loaves at the Mud Gate'],
  ['a mummers’ show at the Dragonpit','Hal the smith’s new swords on the Street of Steel'],
  ['Jaime Lannister’s ride through the city','the High Septon’s sermon at the Great Sept'],
  ['Cersei Lannister’s name-day feast in the Red Keep','Tyrion Lannister’s wine tasting on the Red Keep walls'],
  ['a royal wedding at the Great Sept of Baelor','Daenerys Targaryen’s coronation in the Red Keep'],
 ],
 minastirith:[
  ['Corin’s gate watch on the first circle','bakers’ day on the first circle'],
  ['Faramir’s Rangers back from Ithilien','Merry Brandybuck and Pippin Took touring the seventh circle'],
  ['Éowyn and Faramir walking in the Houses of Healing gardens','Boromir drilling the Tower Guard'],
  ['Gandalf’s council in the Citadel','Legolas and Gimli visiting the White Tree'],
  ['King Elessar’s crowning before the White Tree','the victory march down from the Citadel'],
 ],
 rivendell:[
  ['the elves’ evening songs on the terraces','a Dwarf embassy waiting for supper'],
  ['Bilbo Baggins reading his poems by the fire','Elrond’s scribes copying the old maps'],
  ['Arwen Undómiel singing in the Hall of Fire','Elrond’s council with the Rangers of the North'],
  ['Galadriel’s visit from Lothlórien','Legolas’s archery lesson on the lawns'],
  ['Gandalf and Elrond’s secret council','Arwen and Aragorn’s betrothal feast'],
 ],
 hobbiton:[
  ['the Bywater market day','a birthday party on Bagshot Row'],
  ['the Gamgees’ pumpkin contest','Merry Brandybuck’s pony race round the Hill'],
  ['Frodo Baggins reading from his book at the Green Dragon','Samwise Gamgee’s wedding party'],
  ['Gandalf’s fireworks over the Party Field','the Thain’s midsummer feast'],
  ['King Elessar’s visit to the Brandywine Bridge','the Mayor’s feast for the heroes of the Shire'],
 ],
 bree:[
  ['Tam the fiddler’s jig night at the Prancing Pony','the Staddle apple market'],
  ['a Dwarf caravan from the Blue Mountains','the Bree-land harvest fair'],
  ['the Rangers of the North meeting at the Pony','the Hayward Players’ new show in the inn yard'],
  ['Gandalf on his way through Bree','Aragorn’s Rangers riding out from the West Gate'],
  ['King Elessar’s royal visit to Bree','the Fellowship back together at the Prancing Pony'],
 ],
 hogwarts:[
  ['first-years’ flying lessons','Hagrid’s pumpkin patch harvest'],
  ['a Gryffindor against Hufflepuff match','Professor Flitwick’s choir practice'],
  ['Ron Weasley’s guest talk on the Chudley Cannons','Ginny Potter’s flying masterclass'],
  ['Minerva McGonagall’s start-of-term feast','Hermione Granger’s visit from the Ministry'],
  ['Harry Potter’s return to the Great Hall','the Triwizard Tournament’s opening feast'],
 ],
 hogsmeade:[
  ['a snow day on the High Street','a Honeydukes tasting day'],
  ['Madam Rosmerta’s mead night at The Three Broomsticks','George Weasley’s new tricks at the joke shop'],
  ['a Holyhead Harpies signing at Gladrags','the Hogwarts students’ weekend in the village'],
  ['Hermione Granger’s book signing at Scrivenshaft’s','Minerva McGonagall’s Christmas visit to The Three Broomsticks'],
  ['Harry Potter’s visit to The Three Broomsticks','the village’s party for the Quidditch World Cup winners'],
 ],
 novigrad:[
  ['Maera’s flower stall in Hierarch Square','a fishmongers’ day at the harbour'],
  ['Zoltan Chivay holding court at the Kingfisher Inn','a street play on the Hierarch Square steps'],
  ['Dandelion’s new show at The Chameleon','the Free City’s harbour festival'],
  ['Yennefer of Vengerberg’s visit to the city','Ciri’s return to Novigrad'],
  ['Geralt of Rivia’s duel in Hierarch Square','the Emperor of Nilfgaard’s state visit'],
 ],
 kaermorhen:[
  ['Vesemir’s morning drills','the stable work before winter'],
  ['Lambert’s obstacle course record attempt','Eskel back from a hunt with a trophy'],
  ['the witchers’ winter gathering','a griffin brought down in the valley'],
  ['Ciri training on the Pendulum','Yennefer’s portal lessons in the hall'],
  ['Geralt of Rivia back for the winter','every Wolf School witcher in one hall'],
 ],
 cairparavel:[
  ['the fauns dancing on the green','Trumpkin’s report from the north road'],
  ['Doctor Cornelius’s map lessons','Aravis Tarkheena’s riding display'],
  ['Reepicheep’s fencing lesson','Caspian’s ships back from the Lone Islands'],
  ['High King Peter holding court','King Caspian’s feast in the Great Hall'],
  ['Aslan’s return to Cair Paravel','the crowning at the four thrones'],
 ],
 lanternwaste:[
  ['Mr. Tumnus’s tea by the lamp-post','Mrs. Beaver’s jam-making day'],
  ['a snowball war with the fauns','Trumpkin’s winter patrol'],
  ['the Beavers’ midwinter feast','a centaur herd passing the lamp-post'],
  ['Peter Pevensie’s hunt for the White Stag','King Caspian riding through the woods'],
  ['Aslan’s breath thawing the whole Waste','Father Christmas’s sledge by the lamp-post'],
 ],
 mountdoom:[
  ['a quiet day of falling ash on the slopes','a Dwarf survey party on the lower path'],
  ['a Gondor scouting party on the road','the Rangers of Ithilien camped below'],
  ['Faramir’s survey of the ruins of Barad-dûr','Samwise Gamgee’s pilgrimage to the Crack of Doom'],
  ['Gandalf studying the cracked mountain','Legolas and Gimli climbing the slope together'],
  ['the Eagles circling the summit','Frodo Baggins and Samwise Gamgee’s return to the Crack of Doom'],
 ],
};
