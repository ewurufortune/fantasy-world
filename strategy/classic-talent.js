// Classic mode: The Golden Mic, a TV talent show for acts nobody has heard of yet.
//
// Open auditions are in Studio 4 at the Backlot. Two yeses from the three judges put you in the live shows: three
// weekly rounds back in Studio 4 (twelve acts, then eight, then five), where the public vote decides who stays and the
// judges settle the bottom two, and a final at the Concert Arena between the last three. Each show is one week: you
// have to be in that city's Backlot (or Arena, for the final) that week, or your place goes to the next act on the list.
//
// Every performance is one pick from three songs. Each song shows off one stat (the judges each care about one: Vivian
// about Renown, Dante about Gracefulness, Kiki about Patronage), and some are riskier than others. Some weeks something
// happens backstage first, and what you choose there follows you: a sad edit of your story wins votes now and costs you
// in the semi-final, and giving a rival your rehearsal slot costs you rehearsal but wins the room.
//
// Career Paths read the moments from s.pathLog (classic-path-log.js): talent.audition, talent.round (each live round
// survived), talent.final, talent.win and talent.out (the run ended without the win, with the stage it ended at).
//
// The rules live here; src/classic/TalentShow.tsx plays an episode from what perform() returns.
import {internals as I} from './classic.js';
import {STAR} from './classic-data/star.js';
import {mail} from './classic-career.js';
import {audience,boostAudience} from './classic-market.js';
import {starInternals,playLevel,artistGrade,gradeRank,TIER_NAMES,opportunity,artistTier} from './classic-star.js';
import {cityOf,city,placeIn} from './classic-cities.js';
import * as Label from './classic-label.js';
import {logPath,featureOn} from './classic-path-log.js';

featureOn('talent-show');

export const SHOW={name:'The Golden Mic',host:'Theo Lang',producer:'Gwen Talley',studio:'Studio 4',firstSeason:9};
/** The judges, each listening for one thing. look: what TalentShow.tsx draws them with. */
export const JUDGES=[
 {id:'vivian',name:'Vivian Cross',first:'Vivian',role:'Record executive',stat:'fame',
  about:'She has signed three of the last five winners, and she wants to hear something she could sell.',look:{bodyType:1,seed:41}},
 {id:'dante',name:'Dante Reyes',first:'Dante',role:'Vocal producer',stat:'starQuality',
  about:'He produces vocals for a living and hears every note you miss.',look:{bodyType:0,seed:12}},
 {id:'kiki',name:'Kiki Monroe',first:'Kiki',role:'Choreographer and pop star',stat:'celebrity',
  about:'She wants to see a person up there, not just a voice.',look:{bodyType:1,seed:77}},
];
export const judge=id=>JUDGES.find(j=>j.id===id);
export const STAT_NAME={fame:'Renown',celebrity:'Patronage',starQuality:'Gracefulness'};
const judgeFor=stat=>JUDGES.find(j=>j.stat===stat);

// Only acts nobody has heard of yet: D-list at most, and not signed to a label.
export const MAX_GRADE_RANK=2;
/** Weeks between the end of one season and the next open call. */
export const SEASON_GAP=10;
const ORDER=['audition','r1','r2','r3','final'];
// acts: how many sing that night; out: how many go home (the last safe act and the first act out face the judges).
export const STAGES={
 audition:{title:'Open Auditions',short:'Auditions',place:'backlot',energy:20,viewers:6.8,acts:0,out:0},
 r1:{title:'Live Show 1',theme:'My Story',short:'Live Show 1',place:'backlot',energy:20,viewers:7.4,acts:12,out:4},
 r2:{title:'Live Show 2',theme:'Movie Night',short:'Live Show 2',place:'backlot',energy:20,viewers:8.1,acts:8,out:3},
 r3:{title:'The Semi-Final',theme:'Judges\' Choice',short:'the semi-final',place:'backlot',energy:20,viewers:9.3,acts:5,out:2},
 final:{title:'The Final',theme:'Live from the Arena',short:'the final',place:'arena',energy:25,viewers:13.6,acts:3,out:0},
};
export const nextStage=key=>ORDER[ORDER.indexOf(key)+1]||null;

// The other hopefuls. Eleven of them make the live shows with you each season.
const ACTS=[
 {name:'Jada Pierce',bio:'19, a church soloist from Memphis',final:'Jada Pierce sang "Stand By Me" while her church choir walked down the aisles of the arena.'},
 {name:'Marcus Bell',bio:'24, a wedding singer from Cleveland',final:'Marcus Bell sang "At Last" to his fiancée in the front row, then got down on one knee during the outro.'},
 {name:'The Halloway Sisters',bio:'a country trio from Tulsa',final:'The Halloway Sisters sang three-part harmony on "Jolene" with nothing but one fiddle behind them.'},
 {name:'Ren Okada',bio:'17, a bedroom-pop producer from San Jose',final:'Ren Okada built a song live on stage from loops of the crowd clapping.'},
 {name:'Tomás Ruiz',bio:'22, a mariachi trumpeter from El Paso',final:'Tomás Ruiz played the trumpet solo on "Bésame Mucho" himself, then sang the last verse.'},
 {name:'Brielle Grant',bio:'26, a cruise-ship singer from Tampa',final:'Brielle Grant sang "Proud Mary" and did the fast half in heels on a moving platform.'},
 {name:'Sofia Marin',bio:'18, a musical-theatre student from Chicago',final:'Sofia Marin sang "Defying Gravity" while the stage lifted her twenty feet into the air.'},
 {name:'Dee Okafor',bio:'23, a rapper who works nights at a warehouse in Houston',final:'Dee Okafor performed a verse about the warehouse night shift with every word on the screens behind him.'},
 {name:'Nate Collins',bio:'29, a dad of two who sings karaoke at his local bar in Boise',final:'Nate Collins sang "Don\'t Stop Believin\'" with his two kids holding up signs at the front.'},
 {name:'Imani Brooks',bio:'21, a gospel choir director from Atlanta',final:'Imani Brooks sang "Ain\'t No Mountain High Enough" and held the last note while the band dropped out.'},
 {name:'Lily Chen',bio:'16, a violinist from Seattle who sings while she plays',final:'Lily Chen played and sang "Hallelujah" on her violin with a single spotlight on her.'},
 {name:'Caleb Rhodes',bio:'25, a rock singer who works at a tyre shop in Detroit',final:'Caleb Rhodes sang "Livin\' on a Prayer" and climbed onto the drum riser for the key change.'},
 {name:'Aria Velez',bio:'19, a cover singer with a big TikTok following from Miami',final:'Aria Velez sang a Spanish-and-English version of "Despacito" that went viral before the show ended.'},
 {name:'Jonah Fisher',bio:'27, a former boy-band hopeful from Nashville',final:'Jonah Fisher sang "Yellow" alone at a piano in the middle of the arena floor.'},
 {name:'Grace Adeyemi',bio:'20, a nursing student from Baltimore',final:'Grace Adeyemi sang "Rise Up" with nurses from her hospital standing behind her in scrubs.'},
 {name:'Eli Ward',bio:'21, a busker from the Santa Monica pier',final:'Eli Ward played "Wonderwall" on the same battered guitar he busks with, and the whole arena sang the chorus.'},
];
const SINGLES=['Higher Than Here','Gold in My Hands','Say My Name Out Loud','The Night I Was Ready','Nobody Saw Me Coming','Brighter Every Time'];

// ---- what you can sing ----
const songs=list=>(list||[]).filter(p=>p.type==='Studio Recording');
/** Your best song to sing on the show: your best chart peak, else your newest release, else your newest recording. */
export function ownSong(s){
 const peak=p=>p.sales?.chart?.peak??p.peakPosition??999;
 const out=songs(s.packages?.released).slice().sort((a,b)=>peak(a)-peak(b)||(b.releaseWeek??0)-(a.releaseWeek??0))[0];
 return out||songs(s.packages?.unreleased).slice(-1)[0]||null;
}

// Each song: what the button says, what it shows off (stat), how risky it is (0 safe to 2 very risky), and what you do
// on stage when it goes well (hit) and when it doesn't (miss). Judges' lines are keyed by the song and their verdict.
// {song} is your own song, {single} the winner's single, {audition} what you sang at your audition.
const SONGS={
 audition:[
  {id:'own',needs:'song',stat:'fame',risk:1,title:'Sing "{song}", a song you wrote',
   detail:'Shows them you are an artist with your own songs, not just a voice.',
   hit:'You tell the judges the song is yours before the band starts. You sing "{song}" straight to Vivian, and by the second chorus she has put her pen down.',
   miss:'You tell the judges the song is yours before the band starts. The verses go fine, but the chorus comes in too low and you can see the audience waiting for a lift that never comes.',
   lines:{
    vivian:{yes:'You wrote that yourself? Then I\'m not looking at a singer, I\'m looking at an artist with songs I could put out. That\'s a yes.',
     no:'Writing your own songs is great, but I kept waiting for the chorus, the part people sing in the car, and it never came. It\'s a no from me.'},
    dante:{yes:'You wrote that melody right where your voice is strongest, which tells me you know your own instrument. Yes.',
     no:'You wrote it in a key you can\'t hold. The bridge went flat both times you sang it. I have to say no.'},
    kiki:{yes:'I believed every word, because they were your words. Yes!',
     no:'You sang your own song like you were scared of it. If you don\'t sell it, nobody will. I\'m a no.'}}},
  {id:'acappella',needs:'nosong',stat:'starQuality',risk:2,title:'Sing the first verse of "Halo" with no band at all',
   detail:'Nowhere to hide. Brilliant if your voice is ready, a disaster if it isn\'t.',
   hit:'You ask the band to wait. You sing the first verse of "Halo" on your own in a silent studio, and when the band finally comes in on the chorus you are exactly in tune with them.',
   miss:'You ask the band to wait. Halfway through the first verse of "Halo" your voice starts drifting, and when the band comes in on the chorus you are half a note away from them.',
   lines:{
    vivian:{yes:'Starting with no band is a risk most people in that line outside can\'t afford. You could. Yes.',
     no:'With no band behind you there\'s nowhere to hide, and I heard everything. No.'},
    dante:{yes:'Not one note out of place on that verse, with nothing to lean on. That almost never happens in this room. Yes.',
     no:'Your pitch drifted before the band came in, so when they did, you were in a different key from them. No.'},
    kiki:{yes:'The whole room went silent, and you did that with just your voice. Yes!',
     no:'It felt like you were rehearsing, not performing. I need more from you. No.'}}},
  {id:'piano',stat:'starQuality',risk:1,title:'Slow "Dancing on My Own" down to piano and voice',
   detail:'Turns a club song into a heartbreak ballad. The long notes have to be there.',
   hit:'You sing "Dancing on My Own" at half speed with just the piano. On the last chorus you hold the long note and let it break at exactly the right moment.',
   miss:'You sing "Dancing on My Own" at half speed with just the piano. Slowing it down leaves every long note exposed, and on the last chorus you run out of breath before the end of the line.',
   lines:{
    vivian:{yes:'Everybody has heard that song a thousand times, and you made me hear it again. Yes.',
     no:'Slowing a dance song down is the oldest trick on this show. You needed to do something new with it. No.'},
    dante:{yes:'You found the sadness hiding inside a club track, and the run on the last chorus gave me chills. Yes.',
     no:'Slowing it down only works if you can hold the long notes, and you couldn\'t hold them. No.'},
    kiki:{yes:'I never noticed it was a heartbreak song until today. You made me notice. Yes!',
     no:'It was pretty, but I didn\'t feel anything, and I wanted to. I\'m sorry. No.'}}},
  {id:'story',stat:'celebrity',risk:1,title:'Tell them why you came, then sing "Rise Up"',
   detail:'Lets them get to know you before you sing. Kiki loves it. Vivian usually doesn\'t.',
   hit:'Before the music starts, you tell the judges about the first time you sang in front of anyone and how badly it went. Then you sing "Rise Up", and by the bridge Kiki is wiping her eyes.',
   miss:'Before the music starts, you tell the judges about the first time you sang in front of anyone. The story runs long, and when you finally start "Rise Up" your voice is still shaking from telling it.',
   lines:{
    vivian:{yes:'Normally I can\'t stand the speech before the song, but you earned yours. Yes.',
     no:'You spent more time on the story than on the song. I sign singers, not stories. No.'},
    dante:{yes:'You were emotional and you still hit the big note in the bridge. That\'s control. Yes.',
     no:'You were so caught up in the story that the song came out shaky. No.'},
    kiki:{yes:'I\'m actually crying right now. This is why we do this show. Yes!',
     no:'I really wanted to root for you, but the song didn\'t live up to the story. No.'}}},
 ],
 r1:[
  {id:'own',needs:'song',stat:'fame',risk:1,title:'Sing "{song}" and tell the room what it\'s about',
   detail:'Your own song on live TV. If it lands, people will look it up tonight.',
   hit:'You tell the audience who "{song}" is about, then you sing it like you are telling them the rest. People are holding their phones up before the first chorus is over.',
   miss:'You tell the audience who "{song}" is about, then sing it. It is a good song, but tonight the band plays it faster than you rehearsed and you spend the whole second verse catching up.',
   lines:{
    vivian:{good:'Twelve people sang tonight and you\'re the only one who sang a song nobody had heard before. Somebody is going to stream that tonight.',
     bad:'I wanted to love your song, but live TV is not the place to introduce it with a band that isn\'t ready for it.'},
    dante:{good:'You know exactly where to breathe in that song because you wrote it. It shows.',
     bad:'You were chasing the band all through the second verse. You should have stopped them and started again.'},
    kiki:{good:'When you told us who it was about, I sat up. Then you sang it to them. Gorgeous.',
     bad:'The story was beautiful, but you sang it like you were reading it.'}}},
  {id:'respect',needs:'nosong',stat:'fame',risk:0,title:'Sing "Respect" with the full band and the horn section',
   detail:'A crowd-pleaser everyone knows. Hard to get wrong, and hard to stand out with.',
   hit:'The horns hit the first note and the audience is clapping along by the second line of "Respect". You spell it out at the end and the whole studio spells it back.',
   miss:'The horns hit the first note of "Respect" and the audience claps along, but the band is louder than you all night and the big ending comes out thinner than you wanted.',
   lines:{
    vivian:{good:'That\'s how you win a Saturday night. Everybody at home was singing along with you.',
     bad:'Safe. It was safe. On a show with twelve acts, safe is how you go home.'},
    dante:{good:'Big song, big band, and you were never swallowed by either of them. Well done.',
     bad:'The band drowned you out, and you didn\'t fight back. You have to push through a horn section.'},
    kiki:{good:'You were having the time of your life up there, and so was I.',
     bad:'You didn\'t tell us anything about you. That song could have been anybody\'s tonight.'}}},
  {id:'halo',stat:'starQuality',risk:1,title:'Sing "Hero", the song you sang at your first school talent show',
   detail:'Big, clean notes. Dante will be listening to every one of them.',
   hit:'Your film ends on a photo of you at eleven, holding a microphone bigger than your hand. Then you sing "Hero" and hit the high notes eleven-year-old you never could.',
   miss:'Your film ends on a photo of you at eleven, holding a microphone bigger than your hand. You sing "Hero", but the top note of the chorus cracks, and you wince on camera.',
   lines:{
    vivian:{good:'I liked the film, but I loved that you finally hit those notes. That\'s a moment people will clip.',
     bad:'The film did all the work. The performance didn\'t live up to it.'},
    dante:{good:'You sang the song that\'s been in your voice since you were eleven, and you sang it like a grown-up. Beautiful control.',
     bad:'That top note cracked because you pushed it from your throat. You know better than that.'},
    kiki:{good:'I\'m going to think about that little photo of you for the rest of the week.',
     bad:'I could see you panic after the crack, and you never really came back from it.'}}},
  {id:'fastcar',stat:'celebrity',risk:1,title:'Sing "Fast Car" with photos of your old street on the screen',
   detail:'Puts the place you grew up behind you. The public loves it when they can see where you\'re from.',
   hit:'The screen behind you fills with photos of your old street, your front step and the bus stop on the corner. You sing "Fast Car" to them, and Kiki is on her feet before you finish.',
   miss:'The screen behind you fills with photos of your old street. You keep turning to look at them, and you miss your cue for the second verse.',
   lines:{
    vivian:{good:'People vote for someone they feel they know. After tonight, they know you.',
     bad:'I don\'t need your whole street on a screen. I need you to sing.'},
    dante:{good:'Simple song, honest voice. You didn\'t oversing it, and that\'s exactly right.',
     bad:'You missed a cue because you were looking at the screen. Look at us, look at the camera.'},
    kiki:{good:'That bus stop! I felt like I grew up on that street with you. I loved it.',
     bad:'I loved the photos, but they were doing more performing than you were.'}}},
 ],
 r2:[
  {id:'titanic',stat:'starQuality',risk:2,title:'Sing "My Heart Will Go On" and go for the key change',
   detail:'The biggest note on the show this season, if you can hit it. Very risky.',
   hit:'The clip of the ship plays behind you as you sing "My Heart Will Go On". You go for the key change, land it, and hold it while the studio stands up around you.',
   miss:'The clip of the ship plays behind you as you sing "My Heart Will Go On". You go for the key change and only get halfway up it. Someone in the audience gasps.',
   lines:{
    vivian:{good:'You picked the hardest song in the book and made it look easy. That takes nerve, and I like nerve.',
     bad:'You picked the hardest song in the book. Tonight it beat you.'},
    dante:{good:'That key change was perfect. I\'d put it on a record exactly as you sang it tonight.',
     bad:'If you\'re not sure of that key change in rehearsal, you don\'t try it on live TV.'},
    kiki:{good:'I had goosebumps for the whole last chorus. Look at my arms!',
     bad:'I wanted it for you so badly. You were so close.'}}},
  {id:'shallow',stat:'fame',risk:1,title:'Turn "Shallow" into a rock song with the house band',
   detail:'Loud guitars and a big chorus. Vivian wants to see if you can fill an arena.',
   hit:'The guitarist starts "Shallow" with distortion instead of an acoustic, and the drums kick in early. You scream the big "ahh" in the middle and the audience screams it back.',
   miss:'The guitarist starts "Shallow" with distortion instead of an acoustic. It is loud, and you have to shout over it, so the big "ahh" in the middle comes out strained.',
   lines:{
    vivian:{good:'That\'s not a cover any more, that\'s a single. I could hear it on the radio tomorrow.',
     bad:'Making it louder doesn\'t make it yours. It just made it louder.'},
    dante:{good:'You found a rock voice I didn\'t know you had, and you kept it in tune at that volume.',
     bad:'You were shouting, not singing. Your voice will be gone by Wednesday if you keep doing that.'},
    kiki:{good:'I want to see you do that in a stadium. I\'m serious.',
     bad:'The band was having more fun than you were.'}}},
  {id:'dreams',stat:'celebrity',risk:0,title:'Sing "A Million Dreams" from the edge of the stage, close to the front row',
   detail:'Gentle and personal. You won\'t blow anyone away, but they\'ll feel close to you.',
   hit:'You sit on the edge of the stage and sing "A Million Dreams" to the front row. A girl in the second row is mouthing every word, so you sing the last chorus to her.',
   miss:'You sit on the edge of the stage and sing "A Million Dreams" to the front row. It is sweet, but the cameras keep losing you behind the stage monitors.',
   lines:{
    vivian:{good:'You made a studio of four hundred people feel like a living room. That\'s a skill.',
     bad:'Sweet. But sweet doesn\'t sell records, and it doesn\'t win live shows.'},
    dante:{good:'You sang softly and every word was clear. That\'s much harder than shouting.',
     bad:'It was so quiet I lost half the lyrics. You can be gentle and still project.'},
    kiki:{good:'Singing the last chorus to that girl was the best moment of the night. She\'ll never forget it.',
     bad:'You were hiding at the edge of the stage. Come to the middle and own it.'}}},
 ],
 r3:[
  {id:'vivian',stat:'fame',risk:0,title:'Sing Vivian\'s pick, "Rolling in the Deep", exactly the way she asked',
   detail:'Do what the woman who signs the winners asked. Safe, unless safe isn\'t enough.',
   hit:'You sing "Rolling in the Deep" the way Vivian asked: big drums, a stomp-clap from the audience and a full-voice last chorus. She mouths "yes" at you before the song is over.',
   miss:'You sing "Rolling in the Deep" the way Vivian asked. You do everything right, but it sounds like a very good cover of a song everyone already owns.',
   lines:{
    vivian:{good:'I picked that song to see if you could carry an arena. You can. I\'ll see you in the final.',
     bad:'I gave you a hit song and you gave me karaoke. That\'s on you, not on the song.'},
    dante:{good:'You trusted the song, and you didn\'t try to show off over it. Smart.',
     bad:'You played it so safe there was nothing left of you in it.'},
    kiki:{good:'Every stomp, every clap. You had the whole studio in your hands.',
     bad:'I could tell you were thinking about Vivian the whole time, not about the song.'}}},
  {id:'rework',stat:'starQuality',risk:2,title:'Rework Vivian\'s pick as a slow piano ballad, without telling her',
   detail:'Dante will love it if it works. Vivian will not forgive you if it doesn\'t.',
   hit:'The opening drums never come. Instead you sing "Rolling in the Deep" slowly over one piano, and Vivian\'s face goes from furious to stunned in the space of one chorus.',
   miss:'The opening drums never come. Instead you sing "Rolling in the Deep" slowly over one piano. Vivian folds her arms on the first line and never unfolds them.',
   lines:{
    vivian:{good:'You changed my song without asking me. I should be angry, and I can\'t be, because that was better than my idea.',
     bad:'I gave you that song for a reason. You threw it away to prove a point, and the point didn\'t land.'},
    dante:{good:'That\'s the most interesting thing anyone has done on this stage all season. You\'re an artist.',
     bad:'I love the idea, but a slow version shows off every weak note, and tonight there were a few.'},
    kiki:{good:'I didn\'t know what was happening, and then I couldn\'t breathe. Wow.',
     bad:'It was brave, but brave and good aren\'t the same thing.'}}},
  {id:'kiki',stat:'celebrity',risk:1,title:'Ask Kiki to stage Vivian\'s pick with four dancers',
   detail:'A full performance with choreography. Your voice has to survive the dancing.',
   hit:'Kiki teaches you her routine in two days. You sing "Rolling in the Deep" in the middle of four dancers, hit every mark, and still have breath for the last chorus.',
   miss:'Kiki teaches you her routine in two days. You hit most of the marks, but you are so out of breath by the last chorus that the dancers finish the song for you.',
   lines:{
    vivian:{good:'That\'s a pop star. Singing and dancing at once is how you sell out a tour.',
     bad:'I gave you a vocal song and you turned it into a dance class. The vocal suffered.'},
    dante:{good:'Honestly, I expected the vocal to fall apart with all that dancing. It didn\'t. Impressive.',
     bad:'You were gasping by the end. The choreography was too much for your voice tonight.'},
    kiki:{good:'You learned that in two days? That was my routine, and you made it better.',
     bad:'That\'s my fault as much as yours. I gave you too much choreography for one week.'}}},
 ],
 final:[
  {id:'single',stat:'fame',risk:0,title:'Sing "{single}", the winner\'s single the show wrote for the finalists',
   detail:'The song the winner will release on Monday. Vivian wants to hear it as a record.',
   hit:'Confetti cannons are loaded above you as you sing "{single}". On the last chorus they go off, and it looks exactly like the music video the label has already planned.',
   miss:'You sing "{single}" as the song it was written to be. It is polished and catchy, and it sounds like it could belong to any of the three finalists.',
   lines:{
    vivian:{good:'I\'ve heard all three of you sing that single in rehearsal. Yours is the version I want on the radio.',
     bad:'That single was written for whoever wins, and tonight it didn\'t sound like it was written for you.'},
    dante:{good:'You made a song written by a committee sound personal. That\'s a real skill.',
     bad:'Perfectly sung and completely forgettable. I wanted more of you in it.'},
    kiki:{good:'Under the confetti, with twenty thousand people singing along? That\'s a winner\'s moment.',
     bad:'You sang it like you were auditioning for the song, not like it was already yours.'}}},
  {id:'own',needs:'song',stat:'starQuality',risk:1,title:'Sing "{song}" with a thirty-piece string section',
   detail:'Your own song, as big as it will ever sound. Dante has been waiting all season for this.',
   hit:'Thirty violinists stand up behind you as "{song}" builds. By the final chorus the arena is singing your own words back to you, and they have only heard the song once.',
   miss:'Thirty violinists stand up behind you as "{song}" builds. The strings are beautiful, but you come in early on the last chorus, and the arrangement never quite recovers.',
   lines:{
    vivian:{good:'You closed the final of a talent show with your own song and a string section. That\'s not a contestant, that\'s a headliner.',
     bad:'Your song deserved a better night than that. It was too big an arrangement to get right in one week.'},
    dante:{good:'I\'ve said it all season: you\'re a writer who sings. Tonight everyone heard it.',
     bad:'Coming in early on the last chorus in a final hurts. You know that, I know that.'},
    kiki:{good:'Twenty thousand people singing your words. Look at them. Look what you did.',
     bad:'I wish we\'d heard this song in a smaller room. It got lost in all of that.'}}},
  {id:'bigsong',needs:'nosong',stat:'starQuality',risk:2,title:'Sing "I Will Always Love You" and hold the last note as long as you can',
   detail:'The hardest note in pop. The kind of moment that wins finals, or loses them.',
   hit:'You sing the whole first verse with no band, then the drum hit comes and you sing the rest at full power. You hold the last note until the arena drowns it out.',
   miss:'You sing the first verse with no band, then the drum hit comes. You get to the last note, but you have nothing left, and it cuts off early.',
   lines:{
    vivian:{good:'Nobody should try that song in a final. You did, and you won the night with it.',
     bad:'That song has ended a lot of finals. I\'m sorry it was yours.'},
    dante:{good:'I timed that note. You held it for eleven seconds. I\'ve produced records that don\'t have a note that good.',
     bad:'You spent everything in the middle and had nothing left for the end. That\'s planning, not talent.'},
    kiki:{good:'I\'m standing on my chair. I am standing on my chair!',
     bad:'You were so brave to pick that. I\'m proud of you anyway.'}}},
  {id:'again',stat:'celebrity',risk:1,title:'Sing your audition song again, with a gospel choir behind you',
   detail:'Ends where it started, five weeks and four hundred people ago. The public loves a full circle.',
   hit:'The screens show your audition in Studio 4, five weeks ago, and then the lights come up on a forty-voice choir. You sing {audition} again, and this time the whole arena knows the words.',
   miss:'The screens show your audition in Studio 4, five weeks ago, and then the lights come up on a forty-voice choir. You sing {audition} again, but the choir is so loud that you are lost inside it.',
   lines:{
    vivian:{good:'Five weeks ago I watched you sing that in an empty studio. Now look where you are.',
     bad:'Going back to your audition song felt like you ran out of new ideas.'},
    dante:{good:'Same song, completely different singer. That\'s what five weeks on this show does.',
     bad:'The choir buried you. In a final, nobody should be louder than you.'},
    kiki:{good:'Full circle! I remember exactly where I was sitting when you sang it the first time.',
     bad:'I loved the idea, but it felt more like a tribute to the show than a performance.'}}},
 ],
};

// Before the song, some weeks: one thing that happens backstage, and the choice you make about it. `then` is said
// right after you choose; its effect shows up in the scoring (and, for the edit, in the semi-final).
const BACKSTAGE={
 r1:{who:'producer',lines:[
   'Your film is nice, but it\'s quiet. Everyone else\'s has a moment where they nearly gave up.',
   'If I cut yours so it looks like you were about to quit singing last year, the phones will light up. I\'m not asking you to lie. I\'m asking you to let me pick the sad bits.'],
  choices:[
   {id:'honest',label:'Tell Gwen to show what really happened',then:'Gwen sighs and crosses something out on her clipboard. "Fine. It\'s your story. Just don\'t blame me if it\'s quiet out there."'},
   {id:'edit',label:'Let Gwen cut it the sad way',then:'Gwen is already talking into her headset before you finish saying yes. "Trust me. By the end of tonight, they\'ll love you."'}]},
 r2:{who:'rival',lines:[
   'I know this is a big thing to ask. My in-ear monitor broke halfway through my run-through, so I only got half a rehearsal.',
   'My little brother is in the audience tonight for the first time. Can I have your rehearsal slot? You\'d have to go on without a full run-through.'],
  choices:[
   {id:'give',label:'Give {rival} your rehearsal slot',then:'{rival} hugs you in the corridor. A camera crew catches it, and the clip plays before you go on. You walk out without a full run-through.'},
   {id:'keep',label:'Keep your slot. You need it too',then:'{rival} nods, says "Okay", and walks off without another word. You get your full run-through, and it goes well.'}]},
 final:{who:'guest',lines:[
   'Hey! I watched your audition on my phone in a hotel in Berlin. I\'m really glad I get to sing with you.',
   'Our duet ends on a big note. Do you want it, or should I take it and you harmonise underneath?'],
  choices:[
   {id:'take',label:'Take the big note yourself',then:'{guest} grins. "Go on, then. Make me look good." It\'s your note now, in front of twenty thousand people.'},
   {id:'share',label:'Let {guest} take it, and harmonise underneath',then:'{guest} squeezes your arm. "Good call. Save your voice for your own song." The duet goes beautifully, and everyone watching sees you being generous.'}]},
};

// ---- the save ----
export function ensureTalent(s){
 const t=s.talent||(s.talent={});
 t.season=t.season||SHOW.firstSeason;t.openFrom=t.openFrom??0;t.run=t.run||null;t.history=Array.isArray(t.history)?t.history:[];
 return t;
}
// Its own dice, so adding the show never changes the rest of a seeded game.
function side(s){const t=ensureTalent(s);if(!Number.isFinite(t.rng))t.rng=((s.rng??1)^0x5bd1e995)>>>0;return t;}
function roll(s){const t=side(s),main=s.rng;s.rng=t.rng;try{return I.rng(s);}finally{t.rng=s.rng;s.rng=main;}}

const backlotIn=cityId=>placeIn(cityId,STAR.places.find(p=>p.id==='backlot'))?.name||'The Backlot';
const arenaIn=cityId=>placeIn(cityId,STAR.places.find(p=>p.id==='arena'))?.name||'Concert Arena';
/** Where a stage of the run happens: "Studio 4 at The Backlot", or the city's arena for the final. */
export function venueOf(run,key){
 const c=run?.city;return STAGES[key]?.place==='arena'?arenaIn(c):`${SHOW.studio} at ${backlotIn(c)}`;
}
/** "in Studio 4 at The Backlot", or "at Concert Arena" for the final. */
export const atVenue=(run,key)=>`${STAGES[key]?.place==='arena'?'at':'in'} ${venueOf(run,key)}`;
const cap=t=>t?t[0].toUpperCase()+t.slice(1):t;
const fill=(text,ctx)=>String(text||'').replace(/\{(\w+)\}/g,(m,k)=>ctx[k]!=null?ctx[k]:m);
const firstName=name=>/^The /.test(name)?name:name.split(' ')[0];

/** Why you can't audition right now, or '' if you can. */
export function auditionBlocked(s){
 const t=ensureTalent(s),g=artistGrade(s);
 if(t.run)return '';
 if(gradeRank(g)>MAX_GRADE_RANK)return `${SHOW.name} only takes acts nobody has heard of yet, and you're ${TIER_NAMES[g]} now.`;
 if(Label.isSigned(s))return `${SHOW.name} only takes unsigned acts, and you're under contract with ${Label.ensureLabel(s).contract?.label||'a label'}.`;
 if(s.week<t.openFrom){const n=t.openFrom-s.week;return `Open auditions for Season ${t.season} start ${n===1?'next week':`in ${n} weeks`}.`;}
 return '';
}

// ---- what the place screens show ----
/** The show's card for a place screen (the Backlot, or the Arena in the final's week), or null. */
export function talentAt(s,pl){
 const t=ensureTalent(s),run=t.run,here=cityOf(s).id,season=run?.season||t.season;
 if(!run){
  if(pl!=='backlot')return null;
  const blocked=auditionBlocked(s);
  // A star who has outgrown the show doesn't need to see it every visit.
  if(blocked&&!/start/.test(blocked))return null;
  return {state:blocked?'closed':'open',season,title:`${SHOW.name} · Season ${season}`,stage:'audition',
   head:blocked?'OPEN AUDITIONS SOON':'OPEN AUDITIONS TODAY',
   line:blocked||`Four hundred hopefuls are queuing outside ${SHOW.studio}. Sing for three judges and get two yeses to reach the live shows.`,
   cta:blocked?null:'Audition',energy:STAGES.audition.energy};
 }
 const st=STAGES[run.stage],venue=venueOf(run,run.stage),atPlace=st.place===pl;
 if(!atPlace&&!(pl==='backlot'&&run.stage==='final'))return null;
 const due=run.due===s.week,away=run.city!==here;
 const when=run.due===s.week?'this week':run.due===s.week+1?'next week':`in ${run.due-s.week} weeks`;
 const name=st.theme&&run.stage!=='final'?`${st.title}: ${st.theme}`:st.title;
 // The Backlot in the final's week points you across town (or onto a plane) instead of a dead card.
 if(!atPlace)return {state:'elsewhere',season,title:`${SHOW.name} · Season ${season}`,stage:run.stage,head:`${st.short.toUpperCase()} · ${when.toUpperCase()}`,
  line:due?`${st.title} isn't here. It's live from ${venue}${away?` in ${city(run.city).name}`:''} this week. Go there before Next Week, or your place goes to the next act on the list.`
   :`${st.title} is ${when}, live from ${venue}. Be there that week, or your place goes to the next act on the list.`,
  cta:due?(away?`Fly to ${city(run.city).name}`:`Go to ${venue}`):null,go:due?{place:st.place,city:run.city,away}:null};
 if(!due)return {state:'waiting',season,title:`${SHOW.name} · Season ${season}`,stage:run.stage,head:`${st.short.toUpperCase()} · ${when.toUpperCase()}`,
  line:`${run.acts} acts are left. ${cap(st.short)} is ${when}, ${atVenue(run,run.stage)}.`,cta:null};
 if(away)return {state:'away',season,title:`${SHOW.name} · Season ${season}`,stage:run.stage,head:`${name.toUpperCase()} · THIS WEEK`,
  line:`The show is live from ${venue} in ${city(run.city).name} this week. Fly back before Next Week, or your place goes to the next act.`,
  cta:`Fly to ${city(run.city).name}`,go:{place:st.place,city:run.city,away:true}};
 return {state:'due',season,title:`${SHOW.name} · Season ${season}`,stage:run.stage,head:`${name.toUpperCase()} · TONIGHT`,
  line:run.stage==='final'?`Three acts are left, and one of them goes home with the Golden Mic. ${STAGES.final.viewers} million people are expected to watch.`
   :`${run.acts} acts sing tonight and ${st.out} go home. The public vote decides, and the judges settle the bottom two.`,
  cta:run.stage==='final'?'Go to the final':'Go on stage',energy:st.energy};
}

/** Your next show as a date, for the Opportunities calendar and the map, or null: which week, where, and whether
 * you're in the right city for it. live is true in the show's own week. */
export function talentDate(s){
 const run=ensureTalent(s).run;if(!run||run.due<s.week)return null;
 const st=STAGES[run.stage],here=cityOf(s).id;
 return {week:run.due,live:run.due===s.week,stage:run.stage,season:run.season,title:`${SHOW.name}: ${st.title}`,short:st.title,
  place:st.place,venue:venueOf(run,run.stage),city:run.city,cityName:city(run.city).name,away:run.city!==here,
  line:run.stage==='final'?`${run.acts} acts left. Sing a duet and your own song, then the public picks the winner.`:`${run.acts} acts sing and ${st.out} go home.`};
}
/** The map pin's line for a place hosting this week's show here, or ''. */
export function talentPin(s,pl){
 const d=talentDate(s);
 return d&&d.live&&!d.away&&d.place===pl?`${SHOW.name}: ${d.short} tonight`:'';
}

/** Everything the show screen needs before you sing: the stage, who's left, what to say first and what you can sing. */
export function stageView(s){
 const t=ensureTalent(s),run=t.run,key=run?.stage||'audition',st=STAGES[key];
 const c=run?.city||cityOf(s).id,r={city:c};
 const ctx=context(s,run||r);
 const brief=briefFor(s,key,run||r,ctx);
 const bs=BACKSTAGE[key];
 const backstage=bs&&run?{who:bs.who==='rival'?ctx.rivalFull:bs.who==='guest'?ctx.guest:SHOW.producer,role:bs.who==='rival'?'Contestant':bs.who==='guest'?'Duet partner':'Segment producer',
  lines:bs.lines.map(x=>fill(x,ctx)),choices:bs.choices.map(o=>({id:o.id,label:fill(o.label,ctx),then:fill(o.then,ctx)}))}:null;
 return {key,season:run?.season||t.season,title:st.title,theme:st.theme||null,venue:venueOf(run||r,key),place:st.place,energy:st.energy,viewers:st.viewers,
  acts:key==='audition'?null:run.field.filter(a=>!a.out).map(a=>({name:a.name,bio:a.bio,you:!!a.you})),out:st.out,
  brief,backstage,songs:songChoices(s,key,ctx),judges:JUDGES.map(j=>({id:j.id,name:j.name,role:j.role,stat:j.stat,about:j.about}))};
}
function context(s,run){
 const own=ownSong(s),field=run.field||[];
 const rival=run.rival||field.find(a=>!a.you&&!a.out)?.name||'Jada Pierce';
 return {song:own?.name||'',single:run.single||SINGLES[0],audition:run.auditionSong?`"${run.auditionSong}"`:'your audition song',rival:firstName(rival),rivalFull:rival,
  guest:run.guest||'Adele',name:s.player.name,host:SHOW.host,arena:arenaIn(run.city),backlot:backlotIn(run.city)};
}
function songChoices(s,key,ctx){
 const own=!!ownSong(s);
 return SONGS[key].filter(x=>!x.needs||(x.needs==='song'?own:!own)).map(x=>({id:x.id,title:fill(x.title,ctx),detail:fill(x.detail,ctx),stat:x.stat,risk:x.risk,
  judge:judgeFor(x.stat).name,statName:STAT_NAME[x.stat]}));
}
// Who says what before you sing. speaker '' is narration.
function briefFor(s,key,run,ctx){
 const P=SHOW.producer,H=SHOW.host;
 if(key==='audition')return [
  {speaker:'',text:`The queue outside ${SHOW.studio} at ${ctx.backlot} goes round the block. Everyone in it is holding a number, and yours is 212.`},
  {speaker:P,text:`Hi, I'm Gwen, I produce the auditions. Four hundred people queued this morning, and the judges will see about sixty of them on camera. You're one of the sixty.`},
  {speaker:P,text:`You need a yes from two of the three judges to get into the live shows. Vivian Cross signs acts for a living, so she wants something she could sell. Dante Reyes produces vocals, and he'll hear every note you miss. Kiki Monroe wants to see a person up there, not just a voice.`},
  {speaker:P,text:`Pick your song now and don't change your mind once you're out there. You're on after the twins with the ukuleles.`}];
 if(key==='r1')return [
  {speaker:H,text:`Good evening and welcome to the live shows! Twelve acts made it out of the auditions, and from tonight, the people at home decide who stays.`},
  {speaker:P,text:`Tonight's theme is My Story. Before each act sings, we play a short film about where they come from. We filmed yours on Tuesday.`}];
 if(key==='r2')return [
  {speaker:H,text:`Welcome back! Eight acts are left, and tonight every song comes from a film.`},
  {speaker:P,text:`The set team built a cinema screen behind the stage, so the film your song comes from plays while you sing. Four of you go on before the break.`},
  {speaker:'',text:`On your way to the dressing rooms, ${ctx.rivalFull} stops you in the corridor.`}];
 if(key==='r3'){
  const lines=[{speaker:H,text:`This is the semi-final. Five acts, three places in the final, and tonight the judges chose the songs.`}];
  if(run.edited)lines.push(
   {speaker:P,text:`Before you go on, you need to see this. PopTea posted a story this morning. A neighbour who's in your film says you never stopped singing, and that the clip of you crying was from your cousin's wedding.`},
   {speaker:s.player.name,text:`That was your edit, Gwen! You picked those clips, not me!`},
   {speaker:P,text:`I know, and nobody at home knows that. The comments are bad and the phone lines open in an hour. Go out there and win them back.`});
  lines.push({speaker:'Vivian Cross',text:`I picked "Rolling in the Deep" for you. It's the kind of song that sells out arenas, and I want to see if you can carry one before I let you near my final.`});
  return lines;
 }
 return [
  {speaker:H,text:`Welcome to the final of ${SHOW.name}, live from ${ctx.arena}! Twenty thousand people in the room, and more than thirteen million watching at home.`},
  {speaker:P,text:`You sing twice tonight. First a duet with ${ctx.guest}, who flew in this afternoon. Then the song you want to be remembered for. After that, it's up to the phones.`},
  {speaker:'',text:`${ctx.guest} is waiting for you in the wings, still in a hoodie, holding two cups of tea.`}];
}

// ---- singing ----
const lv=(s,stat)=>playLevel(s,stat);
const avgLv=s=>(lv(s,'fame')+lv(s,'celebrity')+lv(s,'starQuality'))/3;
// How well you sing tonight: mostly the stat the song shows off, a little of the rest, and the dice. Riskier songs
// swing further either way. Rivals sing at their own talent plus the same dice.
const RISK_SPREAD=[2.4,3.2,4.4];
export function performanceScore(s,song,bonus=0){
 const spread=RISK_SPREAD[song.risk]||3;
 return 3.6+.42*lv(s,song.stat)+.18*avgLv(s)+(roll(s)-.5)*spread+spread/2+bonus;
}
const rivalScore=(s,a)=>a.talent+roll(s)*3;
// A judge leans toward the song that shows off what they care about.
const judgeScore=(s,j,song,score)=>score+(j.stat===song.stat?.7:-.15)+(roll(s)-.5)*1.4;
/** Yes or no at the audition: 5.6 out of about 10. */
export const AUDITION_BAR=5.6;
const GOOD_BAR=5.9;

function newRun(s){
 const t=ensureTalent(s),pool=ACTS.slice(),field=[];
 while(field.length<11&&pool.length){const a=pool.splice(Math.floor(roll(s)*pool.length),1)[0];field.push({name:a.name,bio:a.bio,final:a.final,talent:3.0+roll(s)*2.8,appeal:(roll(s)-.4)*1.2,votes:0,out:false});}
 field.push({name:s.player.name,bio:'you',you:true,votes:0,out:false});
 const singers=STAR.celebrities.filter(c=>c.grade==='S'&&(c.roles||[]).includes('singer'));
 return {season:t.season,city:cityOf(s).id,stage:'audition',due:s.week,acts:12,field,history:[],
  single:SINGLES[(t.season-SHOW.firstSeason)%SINGLES.length],guest:singers.length?singers[Math.floor(roll(s)*singers.length)].name:'Adele'};
}

const GAINS={
 audition:{through:{fame:35,starQuality:15},out:{fame:15}},
 r1:{through:{fame:75,starQuality:35,celebrity:15},out:{fame:35,starQuality:15}},
 r2:{through:{fame:75,starQuality:35,celebrity:35},out:{fame:35,starQuality:15}},
 r3:{through:{fame:140,starQuality:75,celebrity:35},out:{fame:75,starQuality:35}},
 final:{win:{fame:220,celebrity:140,starQuality:75},second:{fame:140,celebrity:75,starQuality:35},third:{fame:140,celebrity:35,starQuality:35}},
};
export const PRIZE=50000;
// The share of your audience each broadcast adds (boostAudience caps the lift).
const REACH={audition:.2,r1:.25,r2:.3,r3:.35,final:.4,win:.8};

/** Sings this week's show. song: one of stageView(s).songs; backstage: the backstage choice, where there is one.
 * Returns the whole episode for the show screen: the performance, the judges, the result and what it got you. */
export function perform(s,songId,backstageId){
 I.active(s);const t=ensureTalent(s);
 let run=t.run;
 if(!run){const why=auditionBlocked(s);if(why)I.fail(why);}
 const key=run?.stage||'audition',st=STAGES[key];
 if(run&&run.due!==s.week)I.fail(run.due>s.week?`${st.title} isn't until ${run.due===s.week+1?'next week':`week ${run.due}`}.`:'That show has already happened.');
 const here=cityOf(s).id;
 if(run&&run.city!==here)I.fail(`${st.title} is live from ${venueOf(run,key)} in ${city(run.city).name}.`);
 const ctx0=context(s,run||{city:here});
 const song=SONGS[key].find(x=>x.id===songId&&songChoices(s,key,ctx0).some(c=>c.id===x.id))||I.fail('Pick a song first.');
 const bs=BACKSTAGE[key];
 if(bs&&!bs.choices.some(c=>c.id===backstageId))I.fail('Decide what to do backstage first.');
 I.spendEnergy(s,st.energy,`sing on ${SHOW.name}`);
 if(!run){run=t.run=newRun(s);logPath(s,'talent.audition',{season:run.season});}
 const ctx=context(s,run),you=run.field.find(a=>a.you);
 // What happened backstage changes how tonight goes.
 let bonus=0,voteBonus=0;const notes=[];
 if(key==='r1'){if(backstageId==='edit'){run.edited=true;voteBonus+=1;}else{run.honest=true;voteBonus+=.15;}}
 if(key==='r2'){const rv=run.field.find(a=>a.name===run.rival);if(backstageId==='give'){bonus-=.6;voteBonus+=.8;}else{bonus+=.5;if(rv)rv.talent-=.5;}}
 if(key==='r3'&&run.edited){voteBonus-=1.2;}
 if(key==='r3'&&run.honest){voteBonus+=.3;}
 let duet=null;
 if(key==='final'){
  if(backstageId==='take'){const ok=roll(s)<.35+.08*lv(s,'starQuality');bonus+=ok?.8:-.7;duet={took:true,landed:ok};}
  else{voteBonus+=.3;duet={took:false,landed:true};}
 }
 const score=performanceScore(s,song,bonus),hit=score>=GOOD_BAR;
 if(key==='audition'&&!run.auditionSong)run.auditionSong=auditionTitle(song,ctx);
 const judges=JUDGES.map(j=>{
  const js=judgeScore(s,j,song,score);
  const verdict=key==='audition'?(js>=AUDITION_BAR?'yes':'no'):(js>=GOOD_BAR?'good':'bad');
  return {id:j.id,name:j.name,role:j.role,verdict,line:fill(song.lines[j.id][verdict],ctx)};
 });
 const episode={stage:key,title:st.title,theme:st.theme||null,season:run.season,venue:venueOf(run,key),viewers:st.viewers,
  song:{id:song.id,title:fill(song.title,ctx),name:song.id==='again'?run.auditionSong:auditionTitle(song,ctx),stat:song.stat,line:fill(hit?song.hit:song.miss,ctx),hit},duet:duet&&duetLine(duet,ctx),judges,notes};
 const gains={};let cash=0;
 const give=g=>{for(const [k,v] of Object.entries(g||{}))gains[k]=(gains[k]||0)+v;};
 if(key==='audition'){
  const yes=judges.filter(j=>j.verdict==='yes').length;
  if(yes>=2){
   episode.result={kind:'through',yes,lines:[
    {speaker:SHOW.host,text:yes===3?`Three yeses! ${ctx.name}, you're going through to the live shows!`:`That's two yeses. ${ctx.name}, you're going through to the live shows!`},
    {speaker:SHOW.producer,text:`Live Show 1 is next week, back here in ${SHOW.studio}. The theme is My Story, so start thinking about the song that made you want to do this.`}]};
   advance(s,run,'r1');give(GAINS.audition.through);
   mail(s,`${SHOW.producer}, ${SHOW.name}`,'Your live show call sheet',`You're one of the twelve. Live Show 1 is next week in ${SHOW.studio} at ${ctx.backlot}, and the theme is My Story, so bring a song that means something to you. If you're not in the building that week, your place goes to the next act on the list.`);
  }else{
   episode.result={kind:'cut',yes,lines:[
    {speaker:SHOW.host,text:yes===1?`One yes isn't enough tonight. ${ctx.name}, I'm sorry.`:`Three nos. ${ctx.name}, I'm sorry, it's not your year.`},
    {speaker:SHOW.producer,text:`Don't let it put you off. The open call comes back for Season ${run.season+1} in ${SEASON_GAP} weeks, and plenty of winners got a no the first time.`}]};
   give(GAINS.audition.out);endRun(s,run,'audition');
  }
 }else if(key!=='final'){
  // The public vote: tonight's performance, how much people already like you, and the dice.
  const acts=run.field.filter(a=>!a.out);
  for(const a of acts){
   const perf=a.you?score:rivalScore(s,a);a.tonight=perf;
   const pull=a.you?.18*lv(s,'celebrity')+Math.min(.6,Math.log10(1+audience(s)/5e4)*.3)+voteBonus:a.appeal;
   a.votes=perf*.6+pull+a.votes*.25+roll(s)*1.4;
  }
  acts.sort((a,b)=>b.votes-a.votes);
  const n=acts.length,safeCount=n-st.out-1,pos=acts.indexOf(you);
  const bottom=[acts[safeCount],acts[safeCount+1]];
  // The judges save one of the bottom two: whoever sang better tonight, with each judge's own lean.
  const votes=JUDGES.map(j=>{
   const mine=bottom.map(a=>a.tonight+(a.you&&j.stat===song.stat?.5:0)+(roll(s)-.5)*1.6);
   return mine[0]>=mine[1]?0:1;
  });
  const saved=votes.filter(v=>v===0).length>=2?bottom[0]:bottom[1],sent=saved===bottom[0]?bottom[1]:bottom[0];
  for(const a of acts.slice(safeCount+2))a.out=true;sent.out=true;
  const outNames=acts.filter(a=>a.out).map(a=>a.name);
  const next=nextStage(key),nst=STAGES[next];
  // place: safe, saved or sent (the bottom two, before and after the judges' vote), or out (sent home by the public).
  const board=acts.map((a,i)=>({name:a.name,you:!!a.you,place:i<safeCount?'safe':i<safeCount+2?(a===saved?'saved':'sent'):'out'}));
  const inBottom=bottom.includes(you);
  const sayNext=next==='final'?`The final is next week at ${ctx.arena}.`:`Next week is ${nst.short}, back in ${SHOW.studio}, and the theme is ${nst.theme}.`;
  // When you're safe, the host still tells you how the bottom two went.
  const bottomLine=!inBottom?{speaker:SHOW.host,text:`${bottom[0].name} and ${bottom[1].name} were in the bottom two and sang again. The judges saved ${saved.name}.`}:null;
  if(!you.out){
   episode.result={kind:inBottom?'saved':'safe',board,bottom:inBottom?{other:(bottom[0]===you?bottom[1]:bottom[0]).name,votes:JUDGES.map((j,i)=>({id:j.id,name:j.name,you:bottom[votes[i]]===you,line:saveLine(j.id,bottom[votes[i]]===you,ctx.name,(bottom[0]===you?bottom[1]:bottom[0]).name)}))}:null,
    lines:[
     inBottom?{speaker:SHOW.host,text:`With two votes or more, the judges have saved... ${ctx.name}! ${firstName(sent.name)}, I'm so sorry.`}
      :{speaker:SHOW.host,text:pos===0?`${ctx.name}, you topped the public vote tonight. You're through to ${nst.short}!`:`${ctx.name}, you're safe. You're through to ${nst.short}.`},
     ...(bottomLine?[bottomLine]:[]),
     {speaker:SHOW.producer,text:`${sayNext} ${outNames.length===1?`${outNames[0]} goes home tonight.`:`${outNames.slice(0,-1).join(', ')} and ${outNames.at(-1)} go home tonight.`}`}]};
   logPath(s,'talent.round',{season:run.season,stage:key});
   give(GAINS[key].through);advance(s,run,next);
   if(next==='final')mail(s,`${SHOW.producer}, ${SHOW.name}`,'You\'re in the final',`Three acts left, and you're one of them. The final is next week at ${ctx.arena}. You'll sing a duet with ${ctx.guest} and then one song of your own choosing. Rehearsals start Monday.`);
  }else{
   episode.result={kind:inBottom?'sent':'out',board,bottom:inBottom?{other:saved.name,votes:JUDGES.map((j,i)=>({id:j.id,name:j.name,you:bottom[votes[i]]===you,line:saveLine(j.id,bottom[votes[i]]===you,ctx.name,saved.name)}))}:null,
    lines:inBottom?[
     {speaker:SHOW.host,text:`The judges have decided to save ${saved.name}. ${ctx.name}, that's the end of the road for you. Thank you for everything you gave us.`},
     {speaker:'Kiki Monroe',text:`Listen to me. Four hundred people queued outside that door at the start of this, and you got further than nearly all of them.`}]
     :[{speaker:SHOW.host,text:`${ctx.name}, I'm sorry. You didn't get enough votes from the public tonight, so your time on ${SHOW.name} ends here.`},
      {speaker:SHOW.producer,text:`You made it to ${st.title}, and people will remember that audition. The open call comes back for Season ${run.season+1} in ${SEASON_GAP} weeks.`}]};
   give(GAINS[key].out);endRun(s,run,key);
  }
 }else{
  logPath(s,'talent.final',{season:run.season});
  const acts=run.field.filter(a=>!a.out);
  for(const a of acts){
   const perf=a.you?score:rivalScore(s,a);a.tonight=perf;
   const pull=a.you?.18*lv(s,'celebrity')+Math.min(.6,Math.log10(1+audience(s)/5e4)*.3)+voteBonus:a.appeal;
   a.votes=perf*.6+pull+a.votes*.3+roll(s)*1.4;
  }
  acts.sort((a,b)=>b.votes-a.votes);
  const total=acts.reduce((x,a)=>x+Math.max(.5,a.votes),0),share=a=>Math.round(Math.max(.5,a.votes)/total*100);
  const place=acts.indexOf(you)+1,winner=acts[0];
  const board=acts.map((a,i)=>({name:a.name,you:!!a.you,place:i===0?'winner':i===1?'second':'third',share:share(a),line:a.you?null:a.final}));
  if(place===1){
   cash=PRIZE;s.player.money+=cash;give(GAINS.final.win);
   const sheet=Label.termSheet(s,'label-offer',2);
   logPath(s,'talent.win',{season:run.season});
   episode.result={kind:'win',board,label:sheet.label,prize:cash,lines:[
    {speaker:SHOW.host,text:`In third place, with ${share(acts[2])} percent of the vote... ${acts[2].name}.`},
    {speaker:SHOW.host,text:`Which leaves two. The winner of ${SHOW.name}, Season ${run.season}, is... ${ctx.name}!`},
    {speaker:'Vivian Cross',text:`Congratulations. Your contract with ${sheet.label} is waiting for you, and I'll be listening to your first single very closely.`}]};
   // The morning after, Channel 7 wants the winner.
   const o=opportunity('interview-special');
   if(o)starInternals.callLater(s,starInternals.makeOffer(s,o,Math.min(o.tiers.length-1,artistTier(s)+1),'talent:win'));
   mail(s,sheet.label,`Your ${SHOW.name} recording contract`,`Congratulations on winning Season ${run.season}. As promised to the winner, our term sheet is on your Record Label page, with an advance of $${sheet.advance.toLocaleString('en-US')}. It's open for four weeks.`);
   endRun(s,run,'won');
  }else{
   give(place===2?GAINS.final.second:GAINS.final.third);
   episode.result={kind:place===2?'second':'third',board,lines:place===3?[
    {speaker:SHOW.host,text:`In third place, with ${share(you)} percent of the vote... ${ctx.name}.`},
    {speaker:SHOW.host,text:`And the winner of ${SHOW.name}, Season ${run.season}, is... ${winner.name}!`},
    {speaker:'Kiki Monroe',text:`Third out of four hundred, in a final at ${ctx.arena}. Don't you dare call that losing.`}]:[
    {speaker:SHOW.host,text:`In third place, with ${share(acts[2])} percent of the vote... ${acts[2].name}.`},
    {speaker:SHOW.host,text:`Which leaves two. The winner of ${SHOW.name}, Season ${run.season}, is... ${winner.name}!`},
    {speaker:'Kiki Monroe',text:`Second out of four hundred is not losing. Remember that when the phone starts ringing tomorrow, because it will.`}]};
   endRun(s,run,place===2?'second':'third');
  }
 }
 // The broadcast finds you new fans.
 const reach=REACH[episode.result.kind==='win'?'win':key];
 const fans=Math.round(Math.max(2000,audience(s)*reach));boostAudience(s,fans,`${SHOW.name}: ${st.title}`);
 const levelUps=starInternals.addXp(s,gains);
 episode.rewards={gains,cash,levelUps,fans,energy:st.energy};
 episode.next=nextLine(s,episode.result.kind,key,ctx);
 return episode;
}
function auditionTitle(song,ctx){
 const m=/"([^"]+)"/.exec(fill(song.title,ctx));return m?m[1]:null;
}
function duetLine(d,ctx){
 if(!d.took)return `You sing the duet with ${ctx.guest} and drop under the harmony for the big last note. ${ctx.guest} points at you as the arena cheers.`;
 return d.landed?`You sing the duet with ${ctx.guest}, and when the big last note comes you take it and hold it. ${ctx.guest} steps back from the microphone just to watch you.`
  :`You sing the duet with ${ctx.guest}, and when the big last note comes you go for it. Your voice cracks at the top, and ${ctx.guest} jumps in to cover it.`;
}
function saveLine(id,you,name,other){
 const L={
  vivian:you?`I'm saving ${name}. I can sell that voice next year, and I'm not sure I can say the same about ${other}.`:`I'm saving ${other}. ${name}, you had a bad night at the worst possible time.`,
  dante:you?`${name} sang it better, both times tonight. My vote goes to ${name}.`:`This hurts, but ${other} hit every note in the sing-off and you didn't. I'm saving ${other}.`,
  kiki:you?`I'm voting with my heart, and my heart says ${name}.`:`${other} fought for it tonight. I'm so sorry. I'm saving ${other}.`,
 };
 return L[id];
}
function nextLine(s,kind,key,ctx){
 const t=ensureTalent(s);
 if(kind==='win')return `You won ${SHOW.name}. The $${PRIZE.toLocaleString('en-US')} prize is in your account, and your recording contract is on the Record Label page for the next four weeks.`;
 if(kind==='through'||kind==='safe'||kind==='saved'){const run=t.run,st=STAGES[run.stage];return `${st.title}${st.theme&&run.stage!=='final'?`: ${st.theme}`:''} is next week, ${atVenue(run,run.stage)}. Be there, or your place goes to the next act.`;}
 return `Open auditions for Season ${t.season} start in ${SEASON_GAP} weeks.`;
}
function advance(s,run,next){
 run.history.push({stage:run.stage,week:s.week});
 run.stage=next;run.due=s.week+1;run.acts=run.field.filter(a=>!a.out).length;
 if(next==='r2'){const r=run.field.filter(a=>!a.you&&!a.out);run.rival=r.length?r[Math.floor(roll(s)*r.length)].name:null;}
}
const RESULT={final:'Missed the final',audition:'Cut at the auditions',r1:'Out in Live Show 1',r2:'Out in Live Show 2',r3:'Out in the semi-final',won:'Winner',second:'Runner-up',third:'Third place'};
function endRun(s,run,how){
 const t=ensureTalent(s);
 t.history.push({season:run.season,result:how,label:RESULT[how]||how,week:s.week});
 if(how!=='won')logPath(s,'talent.out',{season:run.season,stage:how});
 t.run=null;t.season=run.season+1;t.openFrom=s.week+SEASON_GAP;
}

// ---- Next Week ----
/** Weekly: a live show you never turned up for gives your place away; a show this week gets a reminder. */
export function talentWeek(s,result){
 const t=ensureTalent(s),run=t.run;if(!run)return;
 if(run.due<s.week){
  const st=STAGES[run.stage];
  mail(s,`${SHOW.producer}, ${SHOW.name}`,'We gave your place away',`You weren't ${atVenue(run,run.stage)} for ${st.title}, so your place went to the next act on the list. I'm sorry it ended like this. The open call comes back for Season ${run.season+1} in ${SEASON_GAP} weeks.`);
  I.note(s,`You missed ${st.title} of ${SHOW.name}, so your place went to someone else.`);
  endRun(s,run,run.stage);
  if(result)result.talent={missed:st.title};
  return;
 }
 if(run.due===s.week){const st=STAGES[run.stage],away=run.city!==cityOf(s).id;I.note(s,`${SHOW.name}: ${st.title} is live this week from ${venueOf(run,run.stage)}${away?` in ${city(run.city).name}`:''}. Go there before Next Week, or your place goes to the next act.`);}
}

/** Your past seasons, newest first, for the show card. */
export const talentHistory=s=>ensureTalent(s).history.slice().reverse();
