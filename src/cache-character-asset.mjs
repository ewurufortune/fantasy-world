// Android packaged resources must be resolved by Expo Asset before copying.
// Publish only complete files so a failed attempt cannot poison the next load.
export async function cacheCharacterAsset(fs, asset, destination) {
 const existing=await fs.getInfoAsync(destination);
 if(existing.exists&&existing.size>0)return;
 const temporary=destination+'.partial';
 try {
  let from=asset.localUri??asset.uri;
  if(!/^https?:/.test(from)&&(!from.startsWith('file:')||from.startsWith('file:///android_res/'))){
   await asset.downloadAsync();
   from=asset.localUri;
   if(!from?.startsWith('file:')||from.startsWith('file:///android_res/'))throw new Error('Could not resolve bundled character asset: '+asset.name);
  }
  if(from.startsWith('file:'))await fs.copyAsync({from,to:temporary});
  else {
   const result=await fs.downloadAsync(from,temporary,{sessionType:fs.FileSystemSessionType.FOREGROUND});
   if(result.status<200||result.status>=300)throw new Error('Character asset download HTTP '+result.status);
  }
  const copied=await fs.getInfoAsync(temporary);
  if(!copied.exists||!copied.size)throw new Error('Character asset is empty: '+asset.name);
  await fs.moveAsync({from:temporary,to:destination});
 }catch(error){
  await fs.deleteAsync(temporary,{idempotent:true}).catch(()=>{});
  throw error;
 }
}
