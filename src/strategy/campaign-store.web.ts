const key='essential-popstar-industry-v2';
export async function loadCampaign(){return JSON.parse(localStorage.getItem(key)||'null');}
export async function saveCampaign(value:unknown){localStorage.setItem(key,JSON.stringify(value));}
