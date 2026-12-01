// Classic mode: how a game week reads to the player. Every date the player sees is a week of a month,
// "1st week of January", "2nd week of January" ... "4th week of January", "1st week of February", never "Week 9".
// Weeks follow the save's own calendar (s.date moves on seven days each Next Week), so the month here always agrees
// with the release dates, chart dates, birthdays and year-end Wrapped. A month's 29th to 31st is its "last week".
// Nothing to import, so any module or screen can use it without a load cycle. Use these for all new copy.

export const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
export const SHORT_MONTHS=MONTHS.map(m=>m.slice(0,3));
export const SHORT_DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const ORDINALS=['1st','2nd','3rd','4th','last'];

const valid=d=>d instanceof Date&&Number.isFinite(d.getTime());
/** The calendar date of game week `week` (s.week is "now", on s.date). */
export function weekDate(s,week=s?.week){
 const d=new Date(s?.date);if(!valid(d))return null;
 d.setUTCDate(d.getUTCDate()+((week??s.week)-s.week)*7);return d;
}
/** {month, nth, year} for a date: nth is 1 to 4, or 5 for the last few days of the month. */
export function monthWeekOfDate(date){
 const d=date instanceof Date?date:new Date(date);if(!valid(d))return null;
 return {month:d.getUTCMonth(),nth:Math.min(5,Math.ceil(d.getUTCDate()/7)),year:d.getUTCFullYear()};
}
export const monthWeek=(s,week)=>monthWeekOfDate(weekDate(s,week));

/** "2nd week of March" for a date. `year`: true always adds it, false never, a number adds it when it differs.
 * @param {Date|string} date @param {{year?:boolean|number,short?:boolean}} [opts] */
export function dateWeekLabel(date,{year=false,short=false}={}){
 const m=monthWeekOfDate(date);if(!m)return '';
 const y=year===true||(typeof year==='number'&&year!==m.year)?` ${m.year}`:'';
 return short?`${ORDINALS[m.nth-1]} wk ${SHORT_MONTHS[m.month]}${y}`:`${ORDINALS[m.nth-1]} week of ${MONTHS[m.month]}${y}`;
}
/** "2nd week of March" for game week `week`. The year shows when it isn't this year (or with year:true).
 * short:true gives "2nd wk Mar" for tight spots. A save with no date falls back to "Week N".
 * @param {any} s @param {number} [week] @param {{year?:boolean|number,short?:boolean}} [opts] @returns {string} */
export function weekLabel(s,week=s?.week,{year,short=false}={}){
 const d=weekDate(s,week);if(!d)return `Week ${(week??0)+1}`;
 const now=weekDate(s,s.week);
 return dateWeekLabel(d,{year:year??now.getUTCFullYear(),short});
}
/** The same with a capital first letter, for the start of a line: "Last week of March".
 * @type {(s:any,week?:number,opts?:{year?:boolean|number,short?:boolean})=>string} */
export const WeekLabel=(s,week,opts)=>{const t=weekLabel(s,week,opts);return t[0].toUpperCase()+t.slice(1);};
/** A night in a week: "Sat, 2nd week of March". `day` is 0 (Monday) to 6 (Sunday).
 * @type {(s:any,week:number,day:number,opts?:{year?:boolean|number,short?:boolean})=>string} */
export const nightLabel=(s,week,day,opts)=>`${SHORT_DAYS[day]??'?'}, ${weekLabel(s,week,opts)}`;
