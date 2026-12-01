"""Build-time translation drafts. The shipped app never sends text to a service."""
import concurrent.futures,json,pathlib,re,time,urllib.request,urllib.parse,urllib.error,html
ROOT=pathlib.Path(__file__).resolve().parents[2]; OUT=ROOT/'src/localization'
source=json.loads((OUT/'source.json').read_text())
def translate(batch,lang):
    tokens={}
    def protect(m):
        key='ZXQ'+str(len(tokens))+'QXZ'; tokens[key]=m.group();return key
    text='\n'.join('<span id="'+str(i)+'">'+html.escape(re.sub(r'\{[^{}]+\}',protect,s))+'</span>' for i,s in enumerate(batch))
    url='https://translate.googleapis.com/translate_a/single?'+urllib.parse.urlencode(dict(client='gtx',sl='en',tl=lang,dt='t',q=text))
    for attempt in range(2):
        try:
            data=json.load(urllib.request.urlopen(url,timeout=40));result=''.join(x[0] or '' for x in data[0])
            parts=re.findall(r'<span\s+id=["\'](\d+)["\']\s*>(.*?)</span>',result,flags=re.I|re.S)
            translated={}
            for id,value in parts:
                index=int(id);value=html.unescape(value).strip()
                for key,token in tokens.items():value=re.sub(key,lambda _:token,value,flags=re.I)
                if not value or '<span' in value:raise ValueError('Malformed translation container')
                original=batch[index]
                if sorted(re.findall(r'\{[^{}]+\}',original))!=sorted(re.findall(r'\{[^{}]+\}',value)):raise ValueError('Placeholder mismatch')
                translated[original]=value
            if len(translated)!=len(batch):raise ValueError('Batch boundary mismatch')
            time.sleep(1)
            return translated
        except urllib.error.HTTPError as error:
            if error.code==429:raise RuntimeError('Translation service rate limited. Stop and try again later.') from error
            raise
        except Exception:
            if attempt==1:
                if len(batch)>1:
                    mid=len(batch)//2;return translate(batch[:mid],lang)|translate(batch[mid:],lang)
                raise
            time.sleep(1+attempt)
for locale,lang in [('pt-BR','pt'),('fr','fr')]:
    dest=OUT/(locale+'.json');done=json.loads(dest.read_text()) if dest.exists() else {}
    batches=[];batch=[];size=0
    for s in source:
        if done.get(s):continue
        if size+len(s)>2400 and batch:batches.append(batch);batch=[];size=0
        batch.append(s);size+=len(s)+25
    if batch:batches.append(batch)
    with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
        jobs=[pool.submit(translate,b,lang) for b in batches]
        for n,f in enumerate(concurrent.futures.as_completed(jobs)):
            try: done.update(f.result())
            except Exception as error:
                for pending in jobs:pending.cancel()
                raise RuntimeError('Translation stopped; completed entries were saved.') from error
            dest.write_text(json.dumps(done,ensure_ascii=False,indent=2)+'\n')
            if n%10==0:print(locale,n+1,'/',len(batches),len(done),'strings',flush=True)
    print(locale,'complete',len(done),flush=True)
