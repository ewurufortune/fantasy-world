// Presentation only: one simulation fund represents $1,000. Never rescale saves.
export function formatFunds(value,{signed=false}={}){
 const amount=Number(value)||0,absolute=Math.abs(amount);
 const sign=amount<0?'−':signed&&amount>0?'+':'';
 if(absolute>0&&absolute<1)return `${sign}$${(absolute*1000).toLocaleString('en-US',{maximumFractionDigits:2})}`;
 return `${sign}$${absolute.toLocaleString('en-US',{maximumFractionDigits:2})}K`;
}
// Older saved reports still contain numeric amounts followed by "funds".
export function fundsText(text){return text.replace(/([+−-]?\d[\d,]*(?:\.\d+)?)\s+(?:funds?|fundos?|fonds)\b/gi,(_,amount)=>formatFunds(Number(amount.replaceAll(',','').replace('−','-')),{signed:amount.startsWith('+')}));}
