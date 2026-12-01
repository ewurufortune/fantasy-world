import {chapterComplete} from './threads.mjs';
// Describe demonstrated story events, not invented follower counts or future rewards.
const steps={
 fame:[
  ['fame-09','Your first paid booking','A few listeners are coming back and bringing friends.'],
  ['fame-08','Booked under your own name','Your first paid audience outside The Lantern is waiting.'],
  ['fame-05','A few familiar faces','Some people recognise you from a show. Most still need an introduction.'],
  ['unwanted-favorite-04','A local performer','You’ve been asked back to The Lantern. Your audience is still small.'],
  ['unwanted-favorite-02','Your first audience','People from one venue have heard you. You’re still introducing yourself.'],
 ],
 celebrity:[
  ['celebrity-03','People in the circle are watching','Party guests and mutual friends discuss you. This is still a small social world.'],
  ['celebrity-02','A familiar face at gatherings','You get invitations, and other guests notice who you sit with.'],
  ['celebrity-01','Someone wants to know you','You’re forming personal connections beyond your uncle.'],
 ],
 craft:[
  ['star-quality-03','You recovered under pressure','You finished after a difficult start. Performing still takes practice.'],
  ['star-quality-02','You earned another audition','Kelly heard something worth bringing you back for.'],
  ['star-quality-01','Finding your own voice','You finished the verse without copying Bodak.'],
 ],
};
const beginnings={fame:['New in town','Your name is new to the people here.'],celebrity:['Outside the circle','You’re only beginning to meet people.'],craft:['Finding your feet','You haven’t yet shown these people what you can do.']};
export function journeyStatus(s,thread){
 const step=steps[thread]?.find(([id])=>chapterComplete(s,id));
 const [title,detail]=step?step.slice(1):beginnings[thread]||['',''];
 return {title,detail};
}
