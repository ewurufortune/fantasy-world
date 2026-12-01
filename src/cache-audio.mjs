// Stage downloads before publishing them so a failed request cannot poison the cache.
export async function cacheAudio(fs, asset, destination) {
 const existing=await fs.getInfoAsync(destination);
 if(existing.exists && existing.size>0)return;
 const temporary=destination+'.partial';
 try {
  const from=asset.localUri??asset.uri;
  if(from.startsWith('file:'))await fs.copyAsync({from,to:temporary});
  else {
   const result=await fs.downloadAsync(from,temporary,{sessionType:fs.FileSystemSessionType.FOREGROUND});
   if(result.status<200||result.status>=300)throw new Error('Audio download HTTP '+result.status);
  }
  const downloaded=await fs.getInfoAsync(temporary);
  if(!downloaded.exists||!downloaded.size)throw new Error('Audio download was empty');
  await fs.moveAsync({from:temporary,to:destination});
 } catch(error) {
  await fs.deleteAsync(temporary,{idempotent:true}).catch(()=>{});
  throw error;
 }
}
