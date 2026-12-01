// Classic mode: which place actions promote a release, and Classic's own promo actions. Rules: classic-promo.js.
// No imports, so classic-star.js can build its action list from it whatever loads first.

/** The place actions that promote a release. `when`: pre (not out yet), release (its release week), post (after).
 *  `types` limits which kind of project it can promote; `song` means the action names its own song (the arena). */
export const PROMO_MOVES={
 'label.campaign':{size:'medium',when:['pre']},
 'label.vinyl':{size:'small',when:['pre','release'],types:['Album']},
 'studio.session-video':{size:'small',when:['pre']},
 'studio.listening-party':{size:'medium',when:['pre']},
 'arena.new-song':{size:'medium',when:['pre'],song:true},
 'arena.live-debut':{size:'medium',when:['post'],song:true},
 'club.dj-single':{size:'small',when:['post'],types:['Studio Recording']},
 'club.release-party':{size:'big',when:['release']},
 'club.surprise-set':{size:'small',when:['pre','post']},
 'events.premiere-video':{size:'big',when:['pre','release'],types:['Video Shoots']},
 'events.carpet-interview':{size:'small',when:['pre','post']},
 'backlot.talk-show':{size:'big',when:['pre','post']},
 'backlot.podcast':{size:'small',when:['pre','post']},
 'backlot.radio-hour':{size:'medium',when:['pre','post']},
 'backlot.sit-down':{size:'medium',when:['pre','post']},
 'yacht.toast':{size:'small',when:['pre','release']},
 'yacht.pitch':{size:'medium',when:['pre'],types:['Album']},
 'jet.livestream':{size:'medium',when:['pre']},
 'home.live':{size:'small',when:['pre','post']},
 'home.personal':{size:'small',when:['pre','post']},
 // City-only places that fit.
 'musicshow.prerecord':{size:'medium',when:['pre','release']},
 'musicshow.fansign':{size:'small',when:['pre','release'],types:['Album']},
 'ponce.listening':{size:'medium',when:['pre']},
 'eiffel.cover':{size:'medium',when:['pre'],types:['Album']},
 'radio.livelounge':{size:'small',when:['pre','post']},
 'radio.breakfast':{size:'medium',when:['pre','post']},
 'beach.video':{size:'small',when:['pre','post']},
 'baile.mic':{size:'small',when:['pre','post']},
 // Classic's own promo actions (NEW_PROMO_MOVES and the city ones in classic-cities.js). They only show while they
 // can do something for a release (`only`); `lead` is how many weeks out it has to be.
 'label.radio-run':{size:'big',when:['pre','post'],only:true},
 'label.lyric-drops':{size:'small',when:['pre'],only:true},
 'studio.early-listen':{size:'medium',when:['pre'],only:true},
 'club.test-drop':{size:'small',when:['pre'],only:true},
 'events.trailer':{size:'medium',when:['pre'],only:true},
 'backlot.tiktok-dance':{size:'medium',when:['pre','post'],only:true},
 'home.wipe':{size:'small',when:['pre'],only:true,lead:2},
 'broadway.billboard':{size:'big',when:['pre','post'],only:true},
 'musicshow.comeback':{size:'big',when:['release'],only:true},
 'radio.premiere':{size:'big',when:['release'],only:true},
};
/** One of Classic's own promo actions, in the same shape as 2.5's moves. Costs run D to S and scale like the rest. */
const promoMove=(place,key,stat,name,seen,kit,{minutes=90,restHours=48,cost=[0,0,0,0,0],opportunities=[]}={})=>({id:`${place}.${key}`,place,stat,name,seen,kit,needs:'',opportunities,restHours,minutes,cost,pay:[0,0,0,0,0],promoOnly:true});
/** Promo actions at the eleven shared places. The radio run and the Times Square billboard cost more as you rise. */
export const NEW_PROMO_MOVES=[
 promoMove('label','radio-run','fame','Book a radio promo run with the label','book that radio run','deal',{minutes:60,restHours:72,cost:[1500,10000,60000,250000,700000],opportunities:[{id:'radio-interview',chance:.25},{id:'playlist-add',chance:.1}]}),
 promoMove('label','lyric-drops','fame','Send cryptic lyric fragments to the fan accounts','drop those lyric fragments','post',{minutes:30,restHours:24,opportunities:[{id:'interview-special',chance:.1}]}),
 promoMove('studio','early-listen','fame','Let a few fans hear it early in the control room','play it early for the fans','party',{minutes:90,restHours:48,cost:[100,500,2000,8000,20000],opportunities:[{id:'playlist-add',chance:.15},{id:'remix-offer',chance:.1}]}),
 promoMove('club','test-drop','fame','Test the new song on the floor before it\'s out','test it on the floor','dj',{minutes:90,restHours:24,opportunities:[{id:'remix-offer',chance:.2},{id:'party-invite',chance:.1}]}),
 promoMove('events','trailer','fame','Run the trailer on the big screen before the main feature','run that trailer','present',{minutes:60,restHours:48,cost:[300,2000,10000,40000,120000],opportunities:[{id:'tv-appearance',chance:.15},{id:'magazine-cover',chance:.05}]}),
 promoMove('backlot','tiktok-dance','celebrity','Shoot the TikTok dance with the choreographer','shoot that TikTok dance','dance',{minutes:120,restHours:48,cost:[200,1500,8000,30000,90000],opportunities:[{id:'choreographer',chance:.2},{id:'brand-endorsement',chance:.05}]}),
 promoMove('home','wipe','celebrity','Wipe your feed and post one cryptic image','wipe your feed clean','post',{minutes:20,restHours:168,opportunities:[{id:'interview-special',chance:.15}]}),
];
