import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../classic-market.js';
import * as C from '../classic.js';
import * as A from '../classic-apps.js';

const game=()=>{const s=C.createClassicGame({name:'Nova',seed:21,startDate:'2026-01-05T12:00:00Z'});s.player.money=10000000;return s;};
const hit=s=>{const t=C.createTrack(s,'Signal');C.releaseTrack(s,t.id);return t;};

test('a tweet grows X followers by 0.03% of reach and hypes your latest release',()=>{
 const s=game(),t=hit(s);M.setAudience(s,1000000);
 const hype=t.hype,r=A.postTweet(s,'Thank you all, I love this song so much! 🎉🎉');
 assert.equal(r.followers,300);assert.equal(s.x.followers,300);
 assert.ok(r.hype>0);assert.equal(t.hype,hype+r.hype);
 assert.equal(s.social.tweets[0].isPlayer,true);
 assert.throws(()=>A.postTweet(s,'  '),/Write/);
});

test('followed accounts react to the tone of your tweets',()=>{
 const s=game(),n=s.npcs[0];A.follow(s,n.id);
 A.postTweet(s,'You are all amazing');
 assert.equal(n.relationship.at(-1).change,'positive');
 A.postTweet(s,'This industry is terrible');
 assert.equal(n.relationship.at(-1).change,'negative');
 A.unfollow(s,n.id);assert.deepEqual(s.x.following,[]);
});

test('likes, reposts, quotes and replies',()=>{
 const s=game();M.setAudience(s,100000);A.postTweet(s,'hello');
 const t=s.social.tweets[0],likes=t.likes;
 A.likeTweet(s,t.id);assert.equal(t.likes,likes+3000);
 A.likeTweet(s,t.id);assert.equal(t.likes,likes+3000);
 A.retweet(s,t.id);assert.equal(s.social.tweets[0].retweetedBy,'You');
 assert.throws(()=>A.retweet(s,t.id),/already/);
 A.retweet(s,t.id,'still true');assert.equal(s.social.tweets[0].quoted.content,'hello');
 A.commentOnTweet(s,t.id,'me again');assert.equal(s.x.comments[t.id].length,1);
 assert.deepEqual(A.fanComments(s,t.id),A.fanComments(s,t.id));
});

test('DM replies get warmer as the relationship grows',()=>{
 const s=game(),n=s.npcs[2];
 A.sendMessage(s,n.id,'hey');
 const cold=s.x.messages.at(-1);assert.equal(cold.from,'npc');
 assert.ok(['Noted.','Received.','I have no time for letters.','Hm.','Understood.','Don’t write again unless it matters.','Very well.'].includes(cold.content));
 n.relationship=Array.from({length:8},()=>({text:'x',change:'positive'}));
 A.sendMessage(s,n.id,'hey again');
 assert.ok(s.x.messages.filter(m=>m.from==='npc').length>=2);
 assert.equal(A.chats(s)[0].unread>0,true);A.readChat(s,n.id);assert.equal(A.chats(s)[0].unread,0);
});

test('artist beefs start and end with tweets from both sides',()=>{
 const s=game();s.star??={};s.star.city='poppywood';
 for(let i=0;i<40&&!s.x.beefs.length;i++)C.nextWeek(s);
 assert.ok(s.x.beefs.length>0);
 const b=s.x.beefs[0],names=[b.a,b.b].map(id=>C.findNPC(s,id).name);
 assert.ok(names.every(n=>s.social.tweets.some(t=>t.author===n)));
});

test('in Vice City, the feeds are Vice City people and beefs, not the music industry',async()=>{
 const {VICE_PEOPLE}=await import('../classic-data/vice-city.js');
 const names=new Set(VICE_PEOPLE.map(c=>c.name));
 const s=game();
 for(let i=0;i<60&&!s.viceSocial?.beefs?.length;i++)C.nextWeek(s);
 assert.ok(s.viceSocial.beefs.length>0,'a beef started');
 const b=s.viceSocial.beefs[0],who=[b.a,b.b].map(id=>VICE_PEOPLE.find(c=>c.id===id).name);
 assert.ok(who.every(n=>s.social.tweets.some(t=>t.author===n)));
 const feed=A.instagramFeed(s);
 assert.ok(feed.length>=8);
 for(const p of feed.filter(p=>!p.isPlayerPackage))assert.ok(names.has(A.postCreator(s,p).name),p.name);
 assert.equal(s.x.beefs.length,0,'no music beefs');
 assert.doesNotMatch(JSON.stringify(feed.map(p=>p.name)),/#(Singer|Producer|NewMusic|Studio|Musician)|album|song/i);
});

test('TikTok posts cost 10 energy and the campaign fee and add hype within the cap',()=>{
 const s=game(),t=hit(s);M.setAudience(s,100000);M.setAudience(s,50000);
 const money=s.player.money,energy=s.energy.current,hype=t.hype;
 const r=A.postTikTok(s,t.id,'ugc');
 assert.equal(s.player.money,money-10000);assert.equal(s.energy.current,energy-10);
 assert.ok(r.hype<=(r.viral?400:200)*1.5);assert.equal(t.hype,hype+r.hype);
 assert.ok(s.tiktok.followers>100);
 s.energy.current=5;assert.throws(()=>A.postTikTok(s,t.id,'organic'),/energy/);
});

test('a celebrity feature costs 2% of their fans',()=>{
 const s=game(),t=C.createTrack(s,'Duet'),star=s.npcs.find(n=>n.role==='Artiste');
 t.collaborators.push({id:star.id,name:star.name,role:'Artiste',fans:star.fans});
 const c=A.tiktokCampaigns(s,t.id).find(x=>x.id===`celebrity_${star.id}`);
 assert.equal(c.cost,Math.floor(star.fans*.02));
});

test('Instagram posts are released content that sells as likes',()=>{
 const s=game(),e=s.energy.current,p=A.createPost(s,'');
 assert.equal(s.energy.current,e-5);assert.ok(p.name.length>0);assert.equal(p.isReleased,true);
 C.nextWeek(s);
 assert.ok(A.instagramFeed(s).some(x=>x.id===p.id));
 assert.equal(p.weeklySales.length,1);
});

test('Spotify listeners, country spillover and playlists follow EP1',()=>{
 const s=game();
 const top=A.topArtists(s)[0];
 assert.equal(top.listeners,A.monthlyListeners(s,top.id));
 const us=A.countryChart(s,'us'),song=us[0];
 assert.ok(song.streams>0,'country charts show Spotify streams');
 const pop=A.genrePlaylist(s,'Pop');
 for(let i=1;i<pop.length;i++)assert.ok(pop[i-1].lastWeek>=pop[i].lastWeek);
 const prof=A.artistProfile(s,top.id);assert.equal(prof.rank,1);
 assert.throws(()=>A.setCountry(s,'Mars'),/country/);A.setCountry(s,'Nigeria');assert.equal(s.player.country,'Nigeria');
});

test('old saves drop the removed My Website merch store and it no longer pays',()=>{
 const s=game();M.setAudience(s,5000000);
 s.website={items:[{id:'mi1',title:'Tour Tee',price:10.99,weeklySales:0,weeklyRevenue:0,totalSales:0,totalRevenue:0}]};
 A.ensureApps(s);assert.equal(s.website,undefined);
 s.website={items:[{id:'mi2',title:'Hoodie',price:40,weeklySales:0,weeklyRevenue:0,totalSales:0,totalRevenue:0}]};
 const r=C.nextWeek(s);
 assert.equal(r.merch,undefined);assert.equal(s.website,undefined);
 assert.equal(A.addMerch,undefined);assert.equal(A.merchSales,undefined);
});

test('Ticket Master lists every tour with dates, uses the player tour sales and keeps NPC dates stable',()=>{
 const s=game();for(let i=0;i<4;i++)C.nextWeek(s);s.energy.current=s.energy.max;
 const t=C.createTour(s,{name:'Mirror Tour',venueIds:['na_1','na_2'],ticketPrice:80,intensity:1});C.launchTour(s,t.id);C.nextWeek(s);
 const events=A.ticketMasterEvents(s),mine=events.find(e=>e.id===t.id);
 assert.ok(mine.isPlayer);assert.equal(mine.shows.length,2);
 assert.deepEqual(mine.shows.map(x=>x.sold),t.sales.shows.map(x=>x.sold));
 const npc=events.find(e=>!e.isPlayer);assert.ok(npc,'an NPC tour is on sale');
 assert.ok(npc.shows.length>=4);assert.deepEqual(A.ticketMasterEvents(s).find(e=>e.id===npc.id).shows,npc.shows);
 for(const x of npc.shows){assert.ok(x.sold>=0&&x.sold<=x.capacity);assert.ok(!Number.isNaN(new Date(x.date).getTime()));}
});
test('seat tiers sell front first and add up to the show',()=>{
 for(const capacity of [500,5000,20000,60000])for(const sold of [0,.3,.8,1].map(f=>Math.round(capacity*f))){
  const {tiers}=A.showTiers({capacity,sold,price:60,status:'on sale'}),rooms=tiers.filter(x=>!x.vip);
  assert.ok(Math.abs(rooms.reduce((n,x)=>n+x.seats,0)-capacity)<=2);
  assert.ok(Math.abs(rooms.reduce((n,x)=>n+x.seats-x.left,0)-sold)<=Math.max(3,capacity*.01),`${capacity} ${sold}`);
  for(let i=1;i<rooms.length;i++)assert.ok(rooms[i-1].fill>=rooms[i].fill-1e-9);
 }
 assert.ok(A.showTiers({capacity:20000,sold:0,price:60,status:'played'}).tiers.every(x=>x.left===0));
});
test('buying tickets charges the player with fees and fills the wallet, but not for their own or past shows',()=>{
 const s=game();for(let i=0;i<4;i++)C.nextWeek(s);s.energy.current=s.energy.max;
 const t=C.createTour(s,{name:'Mirror Tour',venueIds:['na_1'],ticketPrice:80,intensity:1});C.launchTour(s,t.id);
 const events=A.ticketMasterEvents(s),e=events.find(x=>!x.isPlayer&&x.next),show=e.next,tier=A.showTiers(show).tiers.find(x=>x.left>=2);
 const before=s.player.money,ticket=A.buyTickets(s,{tourId:e.id,showId:show.id,tierId:tier.id,qty:2});
 assert.equal(ticket.total,A.ticketTotal(tier.price,2).total);assert.equal(s.player.money,before-ticket.total);
 assert.equal(A.ticketWallet(s)[0].status,'upcoming');
 const own=A.ticketMasterEvents(s).find(x=>x.isPlayer);
 assert.throws(()=>A.buyTickets(s,{tourId:own.id,showId:own.shows[0].id,tierId:'vip',qty:1}),/headlining/);
 assert.throws(()=>A.buyTickets(s,{tourId:e.id,showId:show.id,tierId:tier.id,qty:9}),/1 to 8/);
 s.player.money=0;assert.throws(()=>A.buyTickets(s,{tourId:e.id,showId:show.id,tierId:tier.id,qty:1}),/You need/);
 for(let i=0;i<30;i++)C.nextWeek(s);
 assert.equal(A.ticketWallet(s)[0].status,'attended');
});

test('your music video shows on your YouTube channel with the sales engine\'s views, and the channel counts only YouTube plays',()=>{
 const s=game();M.setAudience(s,2000000);s.energy.current=s.energy.max;
 const t=hit(s),v=C.createVideo(s,t.id);C.releaseVideo(s,v.id);
 for(let i=0;i<3;i++)C.nextWeek(s);
 const views=v.sales.totals.views;assert.ok(views>0,'the engine gives the video views');
 assert.equal(A.videoViewsOf(v),views);
 const ch=A.youTubeChannel(s,'player');
 assert.equal(ch.videoViews,views);
 const yt=t.sales.totals.streams.youtube,inSong=t.sales.weeks.reduce((n,w)=>n+(w.videoViews||0),0);
 assert.equal(ch.songPlays,yt-inSong,'song plays leave out the video views the song already counts');
 assert.equal(ch.total,ch.videoViews+ch.songPlays);
 assert.ok(ch.songs.some(x=>x.id===t.id));
 // Song chart points and tour money never leak into the channel total.
 const everything=s.packages.released.reduce((n,p)=>n+p.weeklySales.reduce((a,b)=>a+b,0),0);
 assert.notEqual(ch.total,everything);
});

test('A Music reads your A Music listeners and streams, not Spotify\'s',()=>{
 const s=game();M.setAudience(s,2000000);hit(s);C.nextWeek(s);
 const L=s.sales.listeners.byPlatform;
 assert.equal(A.monthlyListeners(s,'player',undefined,'amusic'),L.aMusic);
 assert.equal(A.monthlyListeners(s,'player'),L.spotify);
 assert.equal(A.artistProfile(s,'player','amusic').listeners,L.aMusic);
 const row=A.globalChart(s,'amusic').find(r=>r.isPlayer),p=s.packages.released.find(x=>x.id===row.id);
 assert.equal(row.streams,p.sales.weeks.at(-1).streams.aMusic);
});

test('your Instagram likes and followers come from your audience and Celebrity',()=>{
 const s=game();M.setAudience(s,1000000);
 const low=A.instagramFollowers(s);assert.ok(low>0);
 s.star.xp.celebrity=50*9*8;assert.ok(A.instagramFollowers(s)>low,'Celebrity grows followers');
 const p=A.createPost(s,'');C.nextWeek(s);const first=p.weeklySales[0];
 assert.ok(first>0);C.nextWeek(s);assert.ok(p.weeklySales[1]<first,'posts fade after their first week');
});

test('YouTube Studio analytics add up your channel and chart its recent weeks',()=>{
 const s=game();M.setAudience(s,2000000);s.energy.current=s.energy.max;
 const t=hit(s),v=C.createVideo(s,t.id);C.releaseVideo(s,v.id);
 for(let i=0;i<4;i++)C.nextWeek(s);
 const a=A.youTubeAnalytics(s),ch=A.youTubeChannel(s,'player');
 assert.equal(a.views,ch.total);
 assert.equal(a.subscribers,A.youTubeSubscribers(ch.total));
 assert.equal(a.recent.length,7);
 assert.ok(a.recentTotal>0&&a.recentTotal<=a.views,'recent weeks come from the same views');
 assert.ok(a.likes>0&&a.likes<a.views&&a.comments<a.likes);
 assert.equal(a.latest.id,v.id);
 assert.deepEqual(A.youTubeEngagement(v.id,1000),A.youTubeEngagement(v.id,1000),'engagement is stable');
});
