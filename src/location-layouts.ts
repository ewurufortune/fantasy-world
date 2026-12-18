import type {LocationId} from './location-assets';
export type CastId = 'maya' | 'jordan' | 'guest' | `report-${number}`;
export type Seat = {cast:CastId; label:string; x:number;y:number;size:number;flip?:boolean;seated:boolean;chair?:string};
export type LocationLayout = {label:string;seats:Seat[];order:string[];logos?:boolean;lines:string[]};
export const locationLayouts:Record<LocationId,LocationLayout> = {
"bedroom":{"seats": [{"cast": "maya", "label": "Artist", "x": -60, "y": 190, "size": 0.85, "chair": "Desk chair", "seated": true, "flip": false}, {"cast": "jordan", "label": "Friend", "x": 640, "y": 100, "size": 0.85, "seated": false, "flip": true}], "order": ["Bed", "Desk chair", "@maya", "@jordan", "Home studio desk"], "lines": ["It is only a bedroom setup, but the song is finally taking shape.", "Play it from the beginning. I want to hear what changed.", "Listen to the chorus\u2014this is the part I stayed up all night working on."], "label": "Bedroom / home studio"},"club":{"seats": [{"cast": "maya", "label": "Performer", "x": 230, "y": 45, "size": 0.85, "seated": false, "flip": false}, {"cast": "jordan", "label": "Promoter", "x": 1250, "y": 70, "size": 0.85, "seated": false, "flip": true}], "order": ["Bar counter", "Small stage", "Stage trim", "Drum kit", "@jordan", "@maya", "Stage microphone"], "lines": ["It is a small room, but the right people are listening tonight.", "Give them a reason to remember your name.", "All right. Let us make this set count."], "label": "Small club / bar"},"rehearsal":{"seats": [{"cast": "maya", "label": "Artist", "x": 320, "y": 80, "size": 0.9, "seated": false, "flip": false}, {"cast": "jordan", "label": "Bandmate", "x": 990, "y": 80, "size": 0.9, "seated": false, "flip": true}], "order": ["Drum kit", "@maya", "@jordan", "Microphone", "Road cases"], "lines": ["Let us try the transition into the chorus again.", "The timing is close. We just need to breathe together.", "One more run, then we take it from the top."], "label": "Rehearsal room"},"street":{"seats": [{"cast": "maya", "label": "Artist", "x": 295, "y": 230, "size": 0.85, "seated": true, "flip": false}, {"cast": "jordan", "label": "Friend", "x": 815, "y": 230, "size": 0.85, "seated": true, "flip": true}], "order": ["Bench", "@maya", "@jordan"], "lines": ["I did not expect to run into you out here.", "I heard about the show. How did it go?", "Sit with me. There is a lot to tell you."], "label": "Street / venue exterior"},"cafe":{"seats": [{"cast": "maya", "label": "Artist", "x": 160, "y": 175, "size": 0.9, "chair": "Guest chair left", "seated": true, "flip": false}, {"cast": "jordan", "label": "Guest", "x": 970, "y": 175, "size": 0.9, "chair": "Guest chair right", "seated": true, "flip": true}], "order": ["Guest chair left", "Guest chair right", "@maya", "@jordan", "Cafe table"], "lines": ["Thanks for meeting somewhere quiet.", "Of course. What is on your mind?", "I have an offer, but I want to be sure it is the right move."], "label": "Caf\u00e9 / restaurant"},"tourbus":{"seats": [{"cast": "maya", "label": "Artist", "x": 190, "y": 145, "size": 0.92, "seated": true, "flip": false}, {"cast": "jordan", "label": "Bandmate", "x": 810, "y": 145, "size": 0.92, "seated": true, "flip": true}], "order": ["Lounge sofa", "@maya", "@jordan", "Coffee table", "Road cases"], "lines": ["Another city tomorrow. It still feels strange waking up on the road.", "You will get used to it. What matters is the show.", "And remembering why we wanted this in the first place."], "label": "Tour bus"},"hotel":{"seats": [{"cast": "maya", "label": "Artist", "x": 70, "y": 230, "size": 0.85, "chair": "Lounge chair", "seated": true, "flip": false}, {"cast": "jordan", "label": "Manager", "x": 710, "y": 100, "size": 0.9, "seated": false, "flip": true}], "order": ["Bed", "Lounge chair", "@maya", "@jordan", "Side table"], "lines": ["Finally, a quiet room after that crowd.", "Rest while you can. Tomorrow starts early.", "Give me ten minutes. I need to write this melody down."], "label": "Art Deco hotel room"},"musicvideo":{"seats": [{"cast": "maya", "label": "Artist", "x": 660, "y": 40, "size": 1, "seated": false, "flip": true}, {"cast": "jordan", "label": "Director", "x": 100, "y": 100, "size": 0.9, "seated": false, "flip": false}], "order": ["Wardrobe rail", "@maya", "@jordan", "Camera", "Road cases"], "lines": ["We are ready for the next take.", "Tell me what you need from the performance.", "Keep it simple. Let the emotion come through before the movement."], "label": "Music-video set"},"rooftop":{"seats": [{"cast": "maya", "label": "Artist", "x": 190, "y": 235, "size": 0.85, "seated": true, "flip": false}, {"cast": "jordan", "label": "Guest", "x": 940, "y": 80, "size": 0.9, "seated": false, "flip": true}], "order": ["Lounge sofa", "Party bar", "@maya", "@jordan", "Coffee table"], "lines": ["The city looks different from up here.", "So does everything after a night like this.", "For once, let us enjoy it without talking about work."], "label": "Rooftop party"},"awards":{"seats": [{"cast": "maya", "label": "Nominee", "x": 350, "y": 60, "size": 0.95, "seated": false, "flip": false}, {"cast": "jordan", "label": "Presenter", "x": 1020, "y": 70, "size": 0.95, "seated": false, "flip": true}], "order": ["Event title", "Sculpture left", "Sculpture right", "@maya", "@jordan", "Awards lectern"], "lines": ["Tonight we celebrate the artists who gave us something unforgettable.", "I never imagined hearing my name in this room.", "Take a breath. This is your moment."], "label": "Awards ceremony"},
 livingroom:{label:'Living room',seats:[
  {cast:'maya',label:'Artist',x:190,y:145,size:.92,seated:true},
  {cast:'jordan',label:'Friend',x:810,y:145,size:.92,flip:true,seated:true},
 ],order:['Painting','Bust left','Bust right','Chandelier','Sofa','@maya','@jordan','Coffee table'],lines:['This is where it all started—late nights, unfinished songs, and a plan.','We have come a long way. What are you working on next?','Something honest. Let me play you the first idea.']},
 redcarpet:{label:'Red carpet',seats:[
  {cast:'maya',label:'Artist',x:290,y:100,size:.9,seated:false},
  {cast:'jordan',label:'Interviewer',x:970,y:100,size:.9,flip:true,seated:false},
 ],order:['Crimson carpet','Sponsor board','@maya','@jordan','Barrier left','Barrier right'],lines:['Welcome to the premiere! How does it feel to be here tonight?','It feels incredible. So many people helped make this moment possible.','Before you head inside, tell us what fans should look forward to next.']},
 office:{label:'Office',logos:true,seats:[
  {cast:'maya',label:'Artist',x:285,y:200,size:1,seated:true,chair:'Visitor chair 1'},
  {cast:'jordan',label:'Executive',x:1300,y:40,size:1,flip:true,seated:true,chair:'Executive chair'},
  {cast:'guest',label:'Second visitor',x:649.25,y:242,size:.85,seated:true,chair:'Visitor chair 2'},
 ],order:['Executive chair','@jordan','Visitor chair 2','@guest','Visitor chair 1','@maya','Executive desk — right'],
 lines:['Welcome. Take a seat—let’s hear what you’ve been working on.','I’ve brought a new demo. This is the sound I want to build on.','Good. Tell me what you want people to feel when they hear it.']},
 recording:{label:'Recording studio',seats:[
  {cast:'maya',label:'Booth artist',x:75,y:-70,size:1,seated:false},
  {cast:'jordan',label:'Engineer',x:1280,y:45,size:.98,flip:true,seated:true,chair:'Engineer chair — right'},
  {cast:'guest',label:'Producer',x:805,y:65,size:1,seated:true,chair:'Engineer chair — left'},
 ],order:['@maya','Booth microphone','Booth partition — transparent square opening','Outboard equipment rack','Engineer chair — left','@guest','Engineer chair — right','@jordan','Mixing console and display','Monitor speaker — left','Monitor speaker — right'],
 lines:['The levels are ready. Let’s try one more take.','Give me a moment to find the feeling of that opening line.','Take your time. We’re listening.']},
 talkshow:{label:'Talk show',logos:true,seats:[
  {cast:'maya',label:'Guest',x:-40,y:180,size:1,seated:true,chair:'Guest chair 1'},
  {cast:'jordan',label:'Host',x:1340,y:60,size:1,flip:true,seated:true,chair:'Host chair'},
  {cast:'guest',label:'Second guest',x:365,y:180,size:1,seated:true,chair:'Guest chair 2'},
 ],order:['Host chair','@jordan','Host desk','Guest chair 2','@guest','Guest chair 1','@maya'],
 lines:['Welcome to the show. Your new music has everyone talking.','It’s been a long road to get here. I’m glad people are connecting with it.','What was the moment you knew this was the record you wanted to make?']},
 podcast:{label:'Radio / podcast',logos:true,seats:[
  {cast:'maya',label:'Guest',x:335,y:110,size:.95,seated:true,chair:'Guest chair — left'},
  {cast:'jordan',label:'Host',x:955,y:110,size:.95,flip:true,seated:true,chair:'Host chair — right'},
 ],order:['Guest chair — left','Host chair — right','@maya','@jordan','Podcast desk and microphone arms'],
 lines:['We’re on air. Thanks for joining us today.','Thanks for having me. There’s a lot behind these songs I haven’t talked about yet.','Let’s start at the beginning. Where did your sound come from?']},
 backstage:{label:'Backstage',seats:[
  {cast:'maya',label:'Artist',x:360,y:50,size:1.1,seated:false},
  {cast:'jordan',label:'Stage manager',x:830,y:50,size:1.1,flip:true,seated:false},
 ],order:['Wardrobe rail','@jordan','@maya','Road cases — right','Road cases — left'],
 lines:['Five minutes. Are you ready to go on?','Almost. I just need a second to breathe.','You’ve done the work. Now go enjoy it.']},
 'velour-floor':{label:'Club dance floor',seats:[
  {cast:'maya',label:'Artist',x:230,y:45,size:0.85,seated:false},
  {cast:'jordan',label:'Promoter',x:1250,y:70,size:0.85,flip:true,seated:false},
 ],order:['DJ booth','Dancers left','Dancers right','@jordan','@maya'],
 lines:['The whole floor is watching the booth tonight.','Then let’s give them something to film.','Stay close. When this song drops, it gets loud.']},
 'velour-vip':{label:'Club VIP booth',seats:[
  {cast:'maya',label:'Artist',x:300,y:60,size:0.85,seated:false},
  {cast:'jordan',label:'Host',x:1180,y:70,size:0.85,flip:true,seated:false},
 ],order:['Banquette','Velvet rope','Bottle table','@jordan','@maya'],
 lines:['Your table’s ready. The bottles are on their way.','Everyone down there can see us up here.','That’s the point. Let them look.']},
 'police':{label:'Police station',seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Officer',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Booking desk','Water cooler and files','@maya','@jordan'],
 lines:['Stand on the line and look straight at the camera.','Can I at least fix my hair first?','Front, then side. Then you can sign for your things.']},
 'police-cell':{label:'Holding cell',seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Officer',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Cell bars','@maya','@jordan'],
 lines:['Hey. Keep it down in there.','I’m not making noise. I’m writing a song.','Then make it a good one. You’ve got time.']},
 'courtroom':{label:'Courtroom',seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Attorney',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Counsel table','Gallery bar','@maya','@jordan'],
 lines:['Tell the court, in your own words, what happened.','I wrote that song two years before theirs came out.','And you can show us the dates?']},
 'courthouse-steps':{label:'Courthouse steps',seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Reporter',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Press podium','TV camera left','TV camera right','@maya','@jordan'],
 lines:['Over here! How do you feel about the verdict?','I feel like the truth finally caught up.','Any message for the people on the other side?']},
 'yacht-deck':{label:"Yacht deck",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Champagne table", "Sun loungers", "@maya", "@jordan"],
 lines:['You picked the perfect hour for this.','Golden hour on the water. I could get used to it.','Then stay out here a little longer.']},
 'yacht-salon':{label:'Yacht salon',seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Salon sofa','Salon bar','@maya','@jordan'],
 lines:['Everyone’s here. Do you want to say a few words?','Just a toast. To everyone who got me here.','To the new single, then.']},
 'jet-cabin':{label:'Private jet',seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Manager',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Club seats left','Club seats right','@maya','@jordan'],
 lines:['We land in four hours. Do you want to sleep?','Not yet. I have half a chorus in my head.','Then grab the notebook. I’ll get the coffee.']},
 'label-lobby':{label:"Record label lobby",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Reception desk", "Signing table", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'label-boardroom':{label:"Label boardroom",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Boardroom table", "Boardroom chairs", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'label-press':{label:"Label press room",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Press podium", "Softboxes", "Press camera", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'studio-live':{label:"Studio live room",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Upright piano", "Live room mic", "Guitar amp", "Rug", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'studio-lounge':{label:"Studio lounge",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Lounge sofa", "Lounge table", "Drinks fridge", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'club-bar':{label:"Club bar",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Bar counter", "Bar stools", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'club-door':{label:"Club entrance",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Velvet rope", "Street lamp", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'events-arrival':{label:"Premiere arrivals",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Limousine", "Press barricade", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'events-press':{label:"Winners press room",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Trophy plinth", "Photo riser", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'events-table':{label:"Gala dinner",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Gala table", "Champagne bucket", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'events-afterparty':{label:"After-party",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Champagne tower", "Party sofa", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'arena-wing':{label:"Side of stage",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Road cases", "Monitor desk", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'arena-dressing':{label:"Star dressing room",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Outfit rack", "Makeup chair", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'arena-crowd':{label:"Stage view of the crowd",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Wedge monitors", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'arena-soundcheck':{label:"Arena soundcheck",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["FOH desk", "Flight case", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'backlot-soundstage':{label:"Sound stage",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Film camera", "Director chair", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'backlot-trailer':{label:"Star trailer",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Golf cart", "Trailer steps", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'backlot-craft':{label:"Craft services",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Craft table", "Coffee cart", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'backlot-photo':{label:"Photo studio",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Strobes", "Wind machine", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'yacht-bow':{label:"Cruise port, yacht bow",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Bow sunpad", "Windlass", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'yacht-hottub':{label:"Yacht hot tub",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Hot tub", "Champagne bucket", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'yacht-sundeck':{label:"Yacht sun deck",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Sundeck bar", "Sundeck sofa", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'jet-galley':{label:"Jet galley",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Galley counter", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'jet-stairs':{label:"Jet airstair",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Airstair", "Carpet runner", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'jet-lounge':{label:"Jet lounge",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Lounge divan", "Lounge table", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'home-closet':{label:"Walk-in closet",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Closet island", "Closet mirror", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'home-studio':{label:"Home studio",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Studio desk", "Home mic", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'home-kitchen':{label:"Kitchen",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Kitchen island", "Kitchen stools", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'home-pool':{label:"Villa pool",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Pool loungers", "Pool palms", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'home-beach':{label:"Private beach",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Bonfire", "Beach daybed", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'police-desk':{label:"Precinct front desk",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Front desk", "Waiting bench", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'police-interview':{label:"Interview room",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Interview table", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'police-briefing':{label:"Precinct briefing room",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Briefing podium", "Traffic cones", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'court-hallway':{label:"Courthouse hallway",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Hallway bench", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'court-witness':{label:"Witness stand",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Witness box", "Judge bench", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-pier':{label:"Coconut Marina docks",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Dock crates", "Dock lamp", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-musicshow':{label:"TV music show stage",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Stage cameras", "Fansign table", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-academy':{label:"Trainee practice room",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Barre", "Practice speaker", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-stagedoor':{label:"Theatre stage door",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Crowd barrier", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-radio':{label:"Radio studio",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Radio desk", "Live lounge sofa", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-park':{label:"City park",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Park DJ table", "Park bench", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-market':{label:"Market hall",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Merch rack", "Market counter", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-karaoke':{label:"Karaoke room",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Karaoke sofa", "Karaoke table", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-convention':{label:"Anime convention booth",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Signing table", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-opera':{label:"Opera house stage",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Footlights", "Prompter box", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-eiffel':{label:"Tower terrace",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Bistro table", "Terrace lamp", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-shrine':{label:"Music shrine",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Drum kit", "Horn stands", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-beach':{label:"The beach",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Sidewalk table", "Street lamp", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-kiosk':{label:"Beach kiosk",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Beach kiosk", "Volleyball net", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-baile':{label:"Baile funk street",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Speaker wall", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-timessquare':{label:"Neon square",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Ticket booth", "Red steps", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-apollo':{label:"Old theatre stage",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Guest',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Lucky stump", "Vintage mic", "@maya", "@jordan"],
 lines:['Come in. Everyone is waiting.','Thanks. Let us get started.','Take your time. This is your room.']},
 'landmark-therapy':{label:"Dr. Hale's room",seats:[
  {cast:'maya',label:'Artist',x:333,y:258,size:.7,seated:true,chair:'Therapy sofa'},
  {cast:'jordan',label:'Dr. Hale',x:1426,y:199,size:.78,flip:true,seated:true,chair:'Therapist armchair'},
 ],order:["Therapy sofa", "Therapist armchair", "Side table", "@maya", "@jordan"],
 lines:['You said last week you’d stopped sleeping before shows. Is that still true?', 'Some nights. I lie there running the setlist in my head until it gets light.', 'Then let’s start there. What do you think would happen if one show went badly?']},
 'landmark-wellness-courtyard':{label:"The Linden's courtyard",seats:[
  {cast:'maya',label:'Artist',x:40,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Dex',x:560,y:71,size:.98,flip:true,seated:false},
 ],order:["Training mats", "Kitchen counter", "@maya", "@jordan"],
 lines:['Two more rounds, then we stretch. Let your lungs do the work, not your shoulders.', 'I didn’t know getting ready for a tour meant this much running.', 'Ninety minutes a night under hot lights. This is how you reach the encore with breath to spare.']},
 'landmark-wellness-suite':{label:"A room in the residential wing",seats:[
  {cast:'maya',label:'Artist',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Ruth',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Suite bed", "Writing desk", "Packed bag", "@maya", "@jordan"],
 lines:['Your phone stays with me until Sunday. If anyone needs you, they can call the front desk.', 'What am I supposed to do with a whole week?', 'Sleep, eat, see Dr. Hale every morning and walk under the linden in the afternoon. That’s the whole schedule.']},
 'landmark-lantern':{label:"The Lantern's stage",seats:[
  {cast:'maya',label:'Artist',x:541,y:229,size:.53,seated:true,chair:'Lantern stool'},
  {cast:'jordan',label:'Mags',x:1000,y:71,size:.98,flip:true,seated:false},
 ],order:["Lantern stool", "Open mic stand", "Sign-up board", "Demo table", "@maya", "@jordan"],
 lines:['You’re fifth on the sheet, right after Jade and her cello. Two songs, and tune up before I call you.', 'Is it always this full on a Tuesday?', 'Every week. Half of them come to hear someone they’ve never heard of. Be kind to them and they’ll be kind back.']},
 // Vice City: the Flamingo Room casino's floor and its high-roller card room upstairs.
 'casino-floor':{label:'Casino floor',seats:[
  {cast:'maya',label:'Player',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Pit boss',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Roulette table','Card table','Velvet rope','@maya','@jordan'],
 lines:['Evening. Your usual table is open, or there is a seat at the wheel.','The wheel tonight. I am feeling lucky.','The house always says that is the best kind of feeling.']},
 'casino-cardroom':{label:'High-roller room',seats:[
  {cast:'maya',label:'Player',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Dealer',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Banquette','Velvet rope','Bottle table','@maya','@jordan'],
 lines:['The buy-in is on the table. Everyone here has already seen it.','Then deal. I did not come up the stairs to talk.','Cards are coming. Keep your hands where the camera likes them.']},
 // Vice City street level (scripts/blender-vice/street.py): night exteriors, props behind the characters.
 'vc-bodyshop':{label:"Benny's body shop",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Benny',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Parked car','Tool chest','@maya','@jordan'],
 lines:['Bay one is open because I am still working on that car. Bay two stays shut, and you never ask me what is in it.', 'I wasn’t going to ask.', 'Good. Now take this envelope across town, and do not stop for anything on the way.']},
 'vc-corner':{label:'The corner',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Regular',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Pay phone','Bus bench','@maya','@jordan'],
 lines:['You’re the one Benny sent to watch this corner? The last one fell asleep on the bench.', 'I’ll be awake all night. Who uses that pay phone?', 'Anybody who doesn’t want their own number on a call. Keep an eye on who picks it up.']},
 'vc-motel':{label:'Palm Court Motel',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Night manager',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Ice machine','Lounger','@maya','@jordan'],
 lines:['Room twelve is paid up until Friday. I didn’t see who paid, and I didn’t see you either.', 'Does anyone ever come asking about the guests?', 'Sometimes. I tell them the pool has been empty since 1979, and that usually ends the conversation.']},
 'gl-setup':{label:"Your room at The Prancing Pony",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Wren",x:796,y:71,size:.98,flip:true,seated:false}],order:["Bed", "Desk", "@maya", "@jordan"],lines:["Wren brought the candle up. The yard is full of travellers tonight.", "Write your letters, then rest. Tomorrow is a long road.", "One more tale for the bards first. Then sleep."]},
 'gl-studio':{label:'Allapattah studio',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Producer',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Couch','Cameras','@maya','@jordan'],
 lines:['Three cameras, one couch, and the timer on the wall. Every sub adds thirty seconds.', 'How long can we keep it going?', 'As long as chat keeps paying. Sleep in shifts and never let the stream go dark.']},
 'gl-convention':{label:'TwitchCon at the Knight Center',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Fan',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Demo kiosk','Merch table','@maya','@jordan'],
 lines:['I waited two hours in that line just to say I watch every stream.', 'You came all the way out here?', 'Flew in this morning. Can I get a picture? My chat will never believe me.']},
 'gl-ring':{label:'loanDepot park ring',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Trainer',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Red corner','Ringside camera','@maya','@jordan'],
 lines:['He talks a lot on stream. In here the talking stops after the first round.', 'What do I do if he rushes me?', 'Keep your hands up, move your feet and let him get tired. The whole internet is watching.']},
 'gl-awards':{label:'The Streamer Awards',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Presenter',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Podium','Trophies','@maya','@jordan'],
 lines:['They read your name, you walk up, you thank chat. Keep it under a minute.', 'What if I forget everyone?', 'Thank the mods. Nobody ever remembers to thank the mods.']},
 'gl-pitch':{label:'Crandon Park charity pitch',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Teammate',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Bench','Balls','@maya','@jordan'],
 lines:['Ex-pros on one side, streamers on the other, and a million people watching for charity.', 'Do they go easy on us?', 'For about five minutes. Then someone nutmegs a pro and it gets serious.']},
 'gl-wynwood':{label:'Wynwood Walls',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Painter',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Paint ladder','Bench','@maya','@jordan'],
 lines:['I finished this wall last night, and creators are already lining up to film in front of it.', 'Can I stream from here?', 'Everybody does. Tag the wall and the artist, and keep the ladder out of your shot.']},
 'gl-calleocho':{label:'Calle Ocho',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Neighbour',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Rooster statue','Fruit stand','@maya','@jordan'],
 lines:['Sit for one game at Domino Park. The old men at that table know everything that happens on this street.', 'Will they go on stream?', 'Buy them a cafecito from the window and lose the first game. After that they will tell chat anything.']},
 'gl-bodyshop':{label:'Hialeah Customs',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Owner',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Coupe','Tyre rack','@maya','@jordan'],
 lines:['Purple wrap, gold rims, your logo on both doors. Chat already voted.', 'How long does it take?', 'Two days if you stop filming my guys every five minutes.']},
 'gl-sandwich':{label:'La Sandwicherie',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Cashier',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Counter stools','Scooter','@maya','@jordan'],
 lines:['It is two in the morning and you are the fourth streamer tonight.', 'Can I film the menu?', 'Order first. Then film whatever you want, just keep the line moving.']},
 'vc-calleocho':{label:'Calle Ocho',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Neighbour',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Domino table','Planter palm','@maya','@jordan'],
 lines:['Sit down for one game. The old men at that table know everything that happens on this street.', 'Will they talk to someone they’ve never met?', 'Buy them a cafecito from the window and lose the first game. After that they will tell you anything.']},
 'vc-wynwood':{label:'Wynwood walls',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Painter',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Paint ladder','Pallet stack','@maya','@jordan'],
 lines:['I finished this wall last night, and the photographers are already lining up to shoot in front of it.', 'Who paid for it?', 'The gallery next door. They want people to stand here, get photographed and then walk inside to buy something.']},
 'vc-warehouse':{label:'The river warehouse',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Foreman',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Forklift','Crates','@maya','@jordan'],
 lines:['The boat ties up at the dock around two. We unload it, sweep the floor and lock up before the sun comes up.', 'What is in the crates?', 'The paperwork says machine parts. Nobody here has ever opened one to check, and you won’t be the first.']},
 'vc-garage':{label:'The back-alley garage',seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Mechanic',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:['Oil drums','Dumpster','@maya','@jordan'],
 lines:['The car under that cover has a new engine and an old licence plate. It leaves here at midnight.', 'Who is driving it?', 'You are, if you can get it down the causeway without anyone getting a good look at it.']},
 // Streamer Life's Miami rooms (scripts/blender-streamer/rooms.py).
 'sl-arsht':{label:"The Tourney Grounds",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Squire",x:796,y:71,size:.98,flip:true,seated:false}],order:["Lance rack", "Banner stand", "@maya", "@jordan"],lines:["The stands are full and the lists are raked.", "The Tourney of the Hand draws every knight in Westeros.", "Then hand me a lance and point me at the barrier."]},
 'sl-bayfront':{label:"Bayfront Park",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Fountain","Bench","@maya","@jordan"],
 lines:["Half of Miami is on this lawn and every one of them has a phone out.", "Do we stream from here?", "Walk the bay, wave at chat, pretend it’s not a hundred degrees."]},
 'sl-birdbowl':{label:"Bird Bowl",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Ball return","Console","@maya","@jordan"],
 lines:["Lane six, Friday bracket, losers buy the wings.", "You bowl?", "I stream bowling. Different skill."]},
 'sl-club':{label:"The Chameleon",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Host",x:796,y:71,size:.98,flip:true,seated:false}],order:["Cabaret table", "Gwent table", "@maya", "@jordan"],lines:["Dandelion has the stage at nine, Priscilla after.", "The Gwent table is for fun only. Nobody plays for coin in here.", "Then deal me in, and save me a song."]},
 'sl-court':{label:"The Small Council Chamber",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Clerk of the council",x:796,y:71,size:.98,flip:true,seated:false}],order:["Council chair", "Brazier", "@maya", "@jordan"],lines:["The council sits within the hour. Mind where you stand.", "Tyrion Lannister has read your charges twice already.", "Then let him read my answer once."]},
 'sl-crandon':{label:"Crandon Park Beach",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Net","Paddleboards","@maya","@jordan"],
 lines:["The water is flat, the sand is hot.", "Beach stream?", "Sunscreen first. Chat will notice."]},
 'sl-designdistrict':{label:"Design District",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Bench","Sneaker boxes","@maya","@jordan"],
 lines:["Everything in here costs more than my car.", "Then haul it and let chat judge.", "They’ll say the bag is fake. They always say the bag is fake."]},
 'sl-edgewater':{label:"Edgewater Loft",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Couch","Cameras","@maya","@jordan"],
 lines:["The timer says forty-one hours.", "Every sub adds thirty seconds.", "So we live here now."]},
 'sl-frost':{label:"Frost Science",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Bench","Ring light","@maya","@jordan"],
 lines:["There’s a shark right behind you.", "On stream?", "Biggest jump scare of the year."]},
 'sl-grovehouse':{label:"The Grove House",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Ring light","Loungers","@maya","@jordan"],
 lines:["Six creators, one house, one pool.", "Who is filming today?", "Everyone. That’s the problem."]},
 'sl-gym':{label:"Overtown Boxing Club",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Heavy bags","Bench","@maya","@jordan"],
 lines:["Coach says three rounds before you call anyone out.", "Three rounds?", "He’s not joking. He never jokes."]},
 'sl-jungleisland':{label:"Jungle Island",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Parrot perch","Feed cart","@maya","@jordan"],
 lines:["The parrots are louder than chat.", "Get one on your shoulder.", "If it bites me live, that’s content."]},
 'sl-loandepot':{label:"loanDepot park",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Rail","@maya","@jordan"],
 lines:["The roof is open and the place is loud.", "Fight night or ball game?", "Whatever chat votes for."]},
 'sl-metromover':{label:"Metromover",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Poles","Seat","@maya","@jordan"],
 lines:["It’s free and it goes in a circle.", "Stream the whole loop?", "Every stop, every stranger, all of it."]},
 'sl-mia':{label:"Miami International",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Suitcases","Ring light","@maya","@jordan"],
 lines:["Gate D, boarding in forty.", "Airport stream?", "Until they make us put the camera away."]},
 'sl-police':{label:"The Gold Cloaks' Barracks",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Gold cloak",x:796,y:71,size:.98,flip:true,seated:false}],order:["Spear rack", "Duty table", "@maya", "@jordan"],lines:["Name, and what you were doing in Flea Bottom after curfew.", "The commander wants the paperwork before the bells.", "Write it down, then. I have nothing to hide."]},
 'sl-speedway':{label:"Homestead-Miami Speedway",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Race car","Tyres","@maya","@jordan"],
 lines:["You can hear the engines from the parking lot.", "Ride along?", "Only if chat promises not to clip me screaming."]},
 'sl-umiami':{label:"University of Miami",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Bench","Bike rack","@maya","@jordan"],
 lines:["Half the campus watches you between classes.", "Meet and greet on the quad?", "Bring merch. Bring a lot of merch."]},
 'sl-venetianpool':{label:"Venetian Pool",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Umbrella 0","Umbrella 1","@maya","@jordan"],
 lines:["It’s a pool inside an old rock quarry.", "Swim stream?", "Waterproof phone case, let’s go."]},
 'sl-versailles':{label:"Versailles",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Tables","Queue","@maya","@jordan"],
 lines:["Two cafecitos and a croqueta, please.", "Mukbang?", "At two in the morning, always."]},
 'sl-vizcaya':{label:"Vizcaya",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Urn","Photo kit","@maya","@jordan"],
 lines:["The light out here does all the work.", "Golden hour shoot?", "Twenty minutes, then security asks us to leave."]},
 'sl-worldcenter':{label:"Miami Worldcenter plaza",seats:[
  {cast:'maya',label:'You',x:502,y:71,size:.98,seated:false},
  {cast:'jordan',label:'Friend',x:796,y:71,size:.98,flip:true,seated:false},
 ],order:["Ring light","Planter","@maya","@jordan"],
 lines:["That screen is bigger than my apartment.", "Get under it and go live.", "Chat wants the whole tower in the shot."]},
 'sl-yacht':{label:"Your ship at the Grey Havens",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Mariner",x:796,y:71,size:.98,flip:true,seated:false}],order:["Swan prow", "Rope and chest", "@maya", "@jordan"],lines:["C\u00edrdan built her himself. She has never once taken on water.", "The tide turns at sunset. The Havens are quiet then.", "Then we sail with it, and let the shore watch us go."]},
 'fw-bree':{label:"Bree",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Barmaid",x:796,y:71,size:.98,flip:true,seated:false}],order:["Booth table", "Ale barrels", "@maya", "@jordan"],lines:["Wren, at your service. Barliman says your room is paid to the end of the week.", "There is a ranger in the corner who has not touched his ale.", "Let him watch. Every tale I tell starts at this bar."]},
 'fw-cairparavel':{label:"Cair Paravel",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Herald",x:796,y:71,size:.98,flip:true,seated:false}],order:["Banner stand", "Brazier", "@maya", "@jordan"],lines:["Four thrones, one hall and the whole Eastern Sea out of the arches.", "The Pevensies hold court here when the tide is up.", "Announce me, then. Loudly."]},
 'fw-castleblack':{label:"Castle Black",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Steward",x:796,y:71,size:.98,flip:true,seated:false}],order:["Mess table", "Barrels", "@maya", "@jordan"],lines:["Stew and black bread. The cook swears it is mutton.", "Samwell Tarly reads in that corner every night until the candles go out.", "Eat. The Wall does not get any warmer on an empty stomach."]},
 'fw-hobbiton':{label:"Hobbiton",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Innkeeper",x:796,y:71,size:.98,flip:true,seated:false}],order:["Table", "Barrels", "@maya", "@jordan"],lines:["A pint of the Green Dragon best, and mind the low beam.", "Bilbo Baggins paid for the whole room last birthday. Twice.", "Then the next round is on me, and the story is too."]},
 'fw-hogsmeade':{label:"Hogsmeade",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Barman",x:796,y:71,size:.98,flip:true,seated:false}],order:["Snug table", "Barrels", "@maya", "@jordan"],lines:["Two butterbeers, warm, and a seat by the fire.", "Madam Rosmerta says the snow will close the high road by nightfall.", "Good. A full pub on a snowed-in night is the best crowd there is."]},
 'fw-hogwarts':{label:"Hogwarts",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Prefect",x:796,y:71,size:.98,flip:true,seated:false}],order:["House table", "Owl lectern", "@maya", "@jordan"],lines:["The candles stay up all on their own. Do not ask how, just do not stand under one.", "Headmistress McGonagall wants the hall cleared before the feast.", "One deed in the Great Hall first. The portraits could use the gossip."]},
 'fw-kaermorhen':{label:"Kaer Morhen",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Sword master",x:796,y:71,size:.98,flip:true,seated:false}],order:["Training dummy", "Weapon rack", "@maya", "@jordan"],lines:["The logs swing faster than any drowner. Stay on your feet.", "Vesemir ran this yard for a hundred winters.", "Then a hundred and first will not hurt it. Swing the log."]},
 'fw-kingslanding':{label:"King's Landing",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Smith",x:796,y:71,size:.98,flip:true,seated:false}],order:["Armourer stall", "Anvil", "@maya", "@jordan"],lines:["Every blade on the Street of Steel is spoken for before it cools.", "Hal says the Red Keep sent for twenty swords this week alone.", "Then make the twenty-first mine, and make it sing."]},
 'fw-lanternwaste':{label:"The Lantern Waste",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Woodcutter",x:796,y:71,size:.98,flip:true,seated:false}],order:["Snowy pine", "Lamp-post", "@maya", "@jordan"],lines:["Nobody knows who lit the lamp first. It has never once gone out.", "Mr. Tumnus lives in the cave past the third fir.", "Then we walk to the lamp and tell the wood a story."]},
 'fw-minastirith':{label:"Minas Tirith",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Gate guard",x:796,y:71,size:.98,flip:true,seated:false}],order:["Stone bench", "Fountain", "@maya", "@jordan"],lines:["Corin of the Citadel guard. Speak softly in the Court of the Fountain.", "The White Tree has stood here longer than any of the kings.", "Then it has seen bigger deeds than mine. It will see one more."]},
 'fw-mountdoom':{label:"Mount Doom",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Guide",x:796,y:71,size:.98,flip:true,seated:false}],order:["Rocks left", "Rocks right", "@maya", "@jordan"],lines:["The ash is hot underfoot. Do not stop on the slope for long.", "The doorway up there is the Sammath Naur. Nobody goes in twice.", "One step at a time, then. The bards can sing the rest."]},
 'fw-rivendell':{label:"Rivendell",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Elven scribe",x:796,y:71,size:.98,flip:true,seated:false}],order:["Lectern", "Elven bench", "@maya", "@jordan"],lines:["The Hall of Fire opens at dusk. Elrond does not like the songs to start late.", "You can hear the falls from every room in the house.", "Write this one down, then. The bards will want it word for word."]},
 'fw-winterfell':{label:"Winterfell",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Master-at-arms",x:796,y:71,size:.98,flip:true,seated:false}],order:["Long table", "Weapon rack", "@maya", "@jordan"],lines:["Snow on the training yard again. The Great Hall fire has been going since dawn.", "Arya Stark had the yard to herself at sunrise. Nobody wanted a turn after her.", "Then I take a blade from the rack and give the hall something to talk about."]},
 'fw-novigrad':{label:"Novigrad",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Flower seller",x:796,y:71,size:.98,flip:true,seated:false}],order:["Fruit stall", "Notice board", "@maya", "@jordan"],lines:["Maera sells the best roses in Hierarch Square. Ask anyone.", "The notice board has three new contracts since this morning.", "Read them out loud. Half the square will follow us to see how it ends."]},
 'fw-bedchamber':{label:"A guest chamber in Maegor's Holdfast",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Chambermaid",x:796,y:71,size:.98,flip:true,seated:false}],order:["Four-poster bed", "Wardrobe", "@maya", "@jordan"],lines:["The fire is lit and fresh linen is on the bed. The queen's own guests sleep in this chamber.", "Supper will be sent up within the hour, and nobody will disturb you until the morning bells.", "Good. After the week I have had, I mean to sleep until the bells ring twice."]},
 'fw-dungeon':{label:"The Black Cells",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Gaoler",x:796,y:71,size:.98,flip:true,seated:false}],order:["Gaoler's stool", "Key board", "@maya", "@jordan"],lines:["Welcome to the black cells under the Red Keep. Nobody gets a window down here.", "Lord Varys knows you are here, which is either very good news for you or very bad.", "Then send word to him. I will not be down here long enough to learn your name."]},
 'fw-feasthall':{label:"The Feast Hall of the Red Keep",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Steward",x:796,y:71,size:.98,flip:true,seated:false}],order:["Feast table", "Wine barrels", "@maya", "@jordan"],lines:["Three hundred guests, two roast boars and the Arbor gold is already running low.", "Lady Olenna Tyrell has asked to be seated where she can see everyone who comes in.", "Then seat me where she can see me too. Tonight I want the whole hall talking about us."]},
 'fw-godswood':{label:"The godswood at Winterfell",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Old Nan",x:796,y:71,size:.98,flip:true,seated:false}],order:["Old oak", "Standing stone", "@maya", "@jordan"],lines:["The heart tree has watched over Winterfell longer than there have been Starks.", "People come here when they want to make a promise they cannot take back.", "Then this is where I will make mine, in front of the old gods and the black pool."]},
 'fw-keepsteps':{label:"The steps of the Red Keep",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Gold cloak",x:796,y:71,size:.98,flip:true,seated:false}],order:["Brazier left", "Brazier right", "@maya", "@jordan"],lines:["Half the city is crowded at the foot of the steps, waiting to hear what you have to say.", "The Hand is watching from the window above the great door, so choose your words carefully.", "Let him watch. I am going to say it once, plainly, and the whole of King's Landing will remember it."]},
 'fw-kitchen':{label:"The kitchens at Winterfell",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Cook",x:796,y:71,size:.98,flip:true,seated:false}],order:["Kitchen table", "Barrels and sacks", "@maya", "@jordan"],lines:["Gage has had the spit turning since dawn, so mind the fire and keep your hands off the bread.", "Lady Catelyn wants the feast laid out before the riders come back from the wolfswood.", "Then give me a knife and an apron. I will have the table ready before the horns sound."]},
 'fw-market':{label:"The Fishmonger's Square",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Fishwife",x:796,y:71,size:.98,flip:true,seated:false}],order:["Fishmonger's stall", "Crates and sacks", "@maya", "@jordan"],lines:["Mags has the best eels in King's Landing, and she will tell you so herself.", "Every tale in this city goes round the Fishmonger's Square before it reaches the Red Keep.", "Then this is the right place to start one. Let me buy a pie and talk to the stalls."]},
 'fw-musicroom':{label:"Dandelion's music room above The Chameleon",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Lute player",x:796,y:71,size:.98,flip:true,seated:false}],order:["Music stand", "Stool and lute", "@maya", "@jordan"],lines:["Dandelion wrote half his ballads in this room, and he made us all swear never to tell which half.", "Priscilla left her lute tuned for you. She says the new song needs a second voice.", "Then give me the first verse and we will play it until it is ready for the stage downstairs."]},
 'fw-pavilion':{label:"Your pavilion at the Tourney Grounds",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Squire",x:796,y:71,size:.98,flip:true,seated:false}],order:["Writing table", "Armour stand", "@maya", "@jordan"],lines:["Your armour is polished and your lance is waiting by the flap.", "Ser Loras Tyrell is riding in the next tilt, so the stands outside are already packed.", "Good. Strap me in. When I come out of this tent, I want them already shouting."]},
 'fw-procession':{label:"The Processional Way",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Herald",x:796,y:71,size:.98,flip:true,seated:false}],order:["Banner pole", "Torch stand", "@maya", "@jordan"],lines:["The whole of King's Landing has come out to line the road up Aegon's High Hill today.", "They have thrown petals all the way from the Mud Gate to the Red Keep, and the gold cloaks can barely hold them back.", "Then walk slowly. They came all this way to see us, so let them get a good look."]},
 'fw-royalbox':{label:"The Royal Stand",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"King's steward",x:796,y:71,size:.98,flip:true,seated:false}],order:["Herald's lectern", "Brazier", "@maya", "@jordan"],lines:["The king's seat is in the middle and every lord in the stands is watching it.", "When the herald calls your name, step up to the lectern and speak loud enough for the back rows.", "I will. Ten thousand people came to the Tourney Grounds today, and I want every one of them to hear me."]},
 'fw-stables':{label:"The King's Stables",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Stablemaster",x:796,y:71,size:.98,flip:true,seated:false}],order:["Anvil and tack", "Cart", "@maya", "@jordan"],lines:["Your horse is shod, the cart is loaded and the road east is dry for once.", "The farrier says the grey threw a shoe on the Kingsroad, but he has fixed it for you.", "Then saddle him up. I want to be through the Lion Gate before the sun is any higher."]},
 'fw-study':{label:"A maester's study at the Citadel",seats:[{cast:"maya",label:"You",x:502,y:71,size:.98,seated:false},{cast:"jordan",label:"Archmaester",x:796,y:71,size:.98,flip:true,seated:false}],order:["Reading desk", "Scroll rack", "@maya", "@jordan"],lines:["Archmaester Ebrose keeps this room. Please touch nothing with ink on your fingers.", "Every letter in the Realms is copied here before the ravens take it, and every ledger is kept in these racks.", "Then let us write this one properly. I want it on the record, signed and sealed."]},
};
