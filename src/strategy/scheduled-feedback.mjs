const plans={
 meet:'Your team will arrange a private conversation.',
 fraternize:'Your team will arrange a hangout.',
 recruit:'Your team will invite them to join your circle.',
 socialEvent:'Your team will hold a social event.',
 changeLeader:'Your team will put forward a new leader.',
 community:'Your team will help out with a favor.',
 petition:'Your team will gather support for your petition.',
 press:'Your team will arrange a public announcement.',
 protest:'Your team will organize a public stand.',
 charity:'Your team will organize a charity effort.',
 concert:'Your team will work on spreading awareness.',
 dramatize:'Your team will prepare a performance to make your point.',
 symbol:'Your team will display your symbol.',
 wear:'Your team will wear your symbol.',
 funeral:'Your team will arrange a memorial.',
 fundraise:'Your team will hold a fundraiser.',
 boycott:'Your team will organize a boycott.',
 strike:'Your team will organize a strike.',
 noncooperation:'Your team will take steps to cut ties.',
 harass:'Your team will prepare a public challenge.',
 picket:'Your team will organize a picket.',
 hunger:'Your team will prepare a hunger strike.',
 train:'Your team will begin practicing.',
 rest:'Your coordinator will take time to rest.',
 hide:'Your coordinator will prepare to lay low.',
 leave:'Your coordinator will prepare to leave the country.',
 travel:'Your coordinator will prepare to travel.',
};
export function scheduledFeedback(action,currentDay){
 const days=Math.max(0,Math.ceil(action.end-currentDay));
 const timing=days===0?'Expect an update today.':`Expect an update in ${days} ${days===1?'day':'days'}.`;
 return `${plans[action.tactic]||'Your team will carry out this assignment.'} ${timing}`;
}
