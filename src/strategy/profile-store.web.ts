export async function loadProfile(){return JSON.parse(localStorage.getItem('annual-profile')||'null');}
export async function saveProfile(value:unknown){localStorage.setItem('annual-profile',JSON.stringify(value));}
