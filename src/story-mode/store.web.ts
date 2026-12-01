export async function loadStory(){return JSON.parse(localStorage.getItem('story-mode-v2')||'null');}
export async function saveStory(value:unknown){localStorage.setItem('story-mode-v2',JSON.stringify(value));}
