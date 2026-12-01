// Shared by browser and the existing native WebView. No native module required.
export function createAudioEngine(sources, AudioClass, now = Date.now, platform = globalThis) {
 let music=null, track=null, muted=false, suspended=false, disposed=false, volume=.3, effectsVolume=1, musicSource=null, musicGain=null;
 const effects=new Map(), last=new Map(), buffers=new Map(), playing=new Map();
 // A scene's ambience loop (the club's bass through the wall, the sea): one at a time, crossfaded, under the effects.
 let ambience=null, ambienceName=null;
 let context=null;
 // Mix with other apps (Spotify, podcasts) instead of stopping them. WebKit maps 'ambient' to iOS's mixable ambient session.
 try{if(platform.navigator?.audioSession)platform.navigator.audioSession.type='ambient';}catch{}
 try{const Context=platform.AudioContext||platform.webkitAudioContext;if(Context)context=new Context({latencyHint:'interactive'});}catch{}
 const resume=()=>{if(context?.state==='suspended'&&!muted&&!suspended)context.resume().catch(()=>{});};
 const stopEffects=()=>{for(const node of playing.keys()){try{node.stop();}catch{}}playing.clear();for(const a of effects.values())stop(a);};
 // Ambience loops are decoded when a scene asks for one, and only the playing one is kept (they're long).
 async function decode(name){
  const url=sources[name];let bytes;
  if(url.startsWith('data:')){const raw=platform.atob(url.split(',')[1]);bytes=Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer;}
  else{const response=await platform.fetch(url);if(!response.ok)throw new Error('HTTP '+response.status);bytes=await response.arrayBuffer();}
  return context.decodeAudioData(bytes);
 }
 const ready=context?Promise.all(Object.entries(sources).filter(([name])=>!name.startsWith('track-')&&!name.startsWith('amb-')).map(async([name])=>{
  try{const buffer=await decode(name);if(!disposed)buffers.set(name,buffer);}catch(error){console.warn('Sound preload failed: '+name,error);}
 })).then(()=>{if(!disposed)startAmbience();}):Promise.resolve();
 const play=a=>{try{const result=a.play();if(result?.catch)result.catch(()=>{});}catch{}};
 const stop=a=>{a.pause();try{a.currentTime=0;}catch{}};
 const ambienceLevel=()=>.32*effectsVolume*effectsVolume;
 function stopAmbience(fade=.6){
  const a=ambience;ambience=null;if(!a)return;
  if(a.gain&&context){try{const t=context.currentTime;a.gain.gain.cancelScheduledValues(t);a.gain.gain.setValueAtTime(a.gain.gain.value,t);a.gain.gain.linearRampToValueAtTime(0,t+fade);a.node.stop(t+fade+.05);}catch{try{a.node.stop();}catch{}}a.node.onended=()=>{a.node.disconnect();a.gain.disconnect();};}
  else if(a.audio)stop(a.audio);
 }
 function startAmbience(){
  if(ambience||!ambienceName||muted||suspended||effectsVolume===0)return;
  if(context){
   const buffer=buffers.get(ambienceName);if(!buffer)return;
   const node=context.createBufferSource(), gain=context.createGain();node.buffer=buffer;node.loop=true;
   gain.gain.value=0;node.connect(gain);gain.connect(context.destination);node.start(0);
   try{const t=context.currentTime;gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(ambienceLevel(),t+1.2);}catch{gain.gain.value=ambienceLevel();}
   ambience={node,gain,name:ambienceName};return;
  }
  if(!sources[ambienceName])return;
  const audio=new AudioClass(sources[ambienceName]);audio.loop=true;audio.volume=ambienceLevel();play(audio);ambience={audio,name:ambienceName};
 }
 function sync(){if(!music)return;if(musicGain){music.volume=1;musicGain.gain.value=volume*volume*.5;}else music.volume=volume*volume*.5;if(muted||suspended||volume===0)music.pause();else play(music);}
 // Streamer Life's own soundtrack: every 'track-' source, in the order audio-assets lists them, one after another.
 const playlist=Object.keys(sources).filter(name=>name.startsWith('track-'));
 function select(name){
  if(music){music.onended=null;stop(music);}
  musicSource?.disconnect();musicGain?.disconnect();musicSource=null;musicGain=null;
  track=name;music=sources[track]?new AudioClass(sources[track]):null;
  if(music){if(context?.createMediaElementSource){try{musicSource=context.createMediaElementSource(music);musicGain=context.createGain();musicSource.connect(musicGain);musicGain.connect(context.destination);}catch{musicSource=null;musicGain=null;}}music.loop=false;music.preload='auto';music.onended=()=>{if(!disposed){select(playlist[(playlist.indexOf(track)+1)%playlist.length]||track);sync();}};}
 }
 return {
  ready,
  command(c){
   if(disposed)return;
   if(c.type==='music'){
    if(!music)select(playlist[0]||c.name);
    sync();
   }else if(c.type==='mute'||c.type==='suspend'){
    if(c.type==='mute')muted=c.value;else suspended=c.value;
    if(muted||suspended){stopEffects();if(context)context.suspend().catch(()=>{});else stopAmbience(0);}else{resume();startAmbience();}sync();
   }else if(c.type==='volume'){volume=Math.max(0,Math.min(1,Number(c.volume)||0));sync();
   }else if(c.type==='effects-volume'){effectsVolume=Math.max(0,Math.min(1,Number(c.volume)||0));for(const gain of playing.values())gain.gain.value=.45*effectsVolume*effectsVolume;for(const a of effects.values())a.volume=.45*effectsVolume*effectsVolume;
    if(effectsVolume===0)stopAmbience(.2);else if(ambience?.gain)ambience.gain.gain.value=ambienceLevel();else if(ambience?.audio)ambience.audio.volume=ambienceLevel();else startAmbience();
   }else if(c.type==='unlock'){resume();startAmbience();sync();}
   else if(c.type==='ambience'){
    const name=c.name&&sources[c.name]?c.name:null;
    if(name===ambienceName&&ambience)return;
    ambienceName=name;stopAmbience();
    for(const key of [...buffers.keys()])if(key.startsWith('amb-')&&key!==name)buffers.delete(key);
    if(name&&context&&!buffers.has(name))decode(name).then(buffer=>{if(disposed)return;buffers.set(name,buffer);if(ambienceName===name)startAmbience();else buffers.delete(name);}).catch(error=>console.warn('Ambience failed: '+name,error));
    else startAmbience();
   }
   else if(c.type==='effect'){
    if(muted||suspended||effectsVolume===0||!sources[c.name])return;resume();
    const t=now();if(t-(last.get(c.name)??-Infinity)<70)return;last.set(c.name,t);
    if(context){
     const buffer=buffers.get(c.name);if(!buffer)return;
     const node=context.createBufferSource(), gain=context.createGain();node.buffer=buffer;gain.gain.value=.45*effectsVolume*effectsVolume;node.connect(gain);gain.connect(context.destination);
     node.onended=()=>{playing.delete(node);node.disconnect();gain.disconnect();};playing.set(node,gain);node.start(0);return;
    }
    let a=effects.get(c.name);if(!a){a=new AudioClass(sources[c.name]);effects.set(c.name,a);}stop(a);a.volume=.45*effectsVolume*effectsVolume;play(a);
   }
  },
  dispose(){disposed=true;stopAmbience(0);if(music){music.onended=null;stop(music);}musicSource?.disconnect();musicGain?.disconnect();stopEffects();effects.clear();buffers.clear();if(context)context.close().catch(()=>{});}
 };
}
