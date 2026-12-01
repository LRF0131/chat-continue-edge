(() => {
  if(globalThis.__chatContinueTokens)return;globalThis.__chatContinueTokens=true;
  const T=globalThis.ChatTokenCore;
  let route='', chat='', known=new Map(), tail='', ready=false, entered=0, inScan=false, lastRead=0;
  let view={chat:{input:0,output:0,messages:0},daily:{},day:T.day(),error:'',coverage:'仅已观察文本，历史可能不完整',loaded:0};
  // Observe a genuine send gesture so a brand-new /c/ route can count its
  // first turn. Only a hash stays in memory; no draft text is persisted.
  let pending=null,pendingSerial=0;
  const normalize=s=>String(s||'').replace(/\s+/g,' ').trim();
  const cache=new Map();
  async function hash(value){if(cache.has(value))return cache.get(value);const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));const id=Array.from(new Uint8Array(bytes)).slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join('');if(cache.size>10000)cache.clear();cache.set(value,id);return id;}
  function visible(el){
    const target=el.closest('[data-talvt-turn-state]')||el;
    for(let p=target;p;p=p.parentElement){const c=getComputedStyle(p);if(p.hidden||p.getAttribute('aria-hidden')==='true'||c.display==='none'||c.visibility==='hidden')return false;}
    return target.getClientRects().length>0;
  }
  function rows(){
    const elements=[...document.querySelectorAll('[data-message-author-role],[data-user-message-bubble="true"],[data-chatgpt-assistant-response]')];
    const result=[],seen=new Set();let skipped=0;
    for(const el of elements){
      if(!visible(el))continue;
      const role=el.matches('[data-user-message-bubble]')||el.getAttribute('data-message-author-role')==='user'?'input':el.matches('[data-chatgpt-assistant-response]')||el.getAttribute('data-message-author-role')==='assistant'?'output':null;
      if(!role)continue;
      const carrier=el.closest('[data-chatgpt-search-message-ids]');
      const ids=(el.getAttribute('data-message-id')||(role==='output'?el.querySelector('[data-response-body]')?.getAttribute('data-response-body'):'')||carrier?.getAttribute('data-chatgpt-search-message-ids')||el.querySelector('[data-message-id]')?.getAttribute('data-message-id')||'').split(/\s+/).filter(Boolean);
      // No text-based identity: repeated '继续' must remain distinct messages.
      if(!ids.length){skipped++;continue;}
      const key=role+':'+[...new Set(ids)].sort().join(',');if(seen.has(key))continue;seen.add(key);
      let body=el;
      if(role==='output')body=el.querySelector('[data-response-body]')||el.querySelector('[data-markdown-text-style="assistant-message"]')||el;
      const clone=body.cloneNode(true);
      clone.querySelectorAll('button,script,style,[data-conversation-role],[hidden],[aria-hidden="true"],[data-markdown-copy="exclude"]').forEach(n=>n.remove());
      const text=clone.textContent||'';
      result.push({key,role,tokens:T.estimate(text),matchText:role==='input'?normalize(text):''});
    }
    return {result,skipped};
  }
  async function scan(){
    if(inScan)return;inScan=true;
    try{
      const path=location.pathname,match=path.match(/\/c\/([\w-]+)\/?$/);
      if(!match){route=path;chat='';ready=false;view={...view,chat:{input:0,output:0,messages:0},loaded:0,error:'请打开一个聊天后查看容量'};return;}
      if(path!==route){route=path;chat=await hash(match[1]);known=new Map();tail='';ready=false;entered=Date.now();view={...view,chat:{input:0,output:0,messages:0},loaded:0,error:''};}
      const scanRoute=route,scanChat=chat,{result,skipped}=rows();
      const tailIndex=result.findIndex(r=>r.key===tail), samples=[];
      let intended=-1;
      if(pending&&Date.now()-pending.at<60000){const lastInput=result.findLastIndex(r=>r.role==='input');if(lastInput>=0&&!known.has(result[lastInput].key)&&await hash(result[lastInput].matchText)===pending.hash)intended=lastInput;}
      for(let i=0;i<result.length;i++){
        const r=result[i],old=known.get(r.key);
        const fresh=old?.fresh ?? ((intended>=0&&i>=intended)||(ready&&tailIndex>=0&&i>tailIndex));
        if(!old||old.tokens!==r.tokens){samples.push({id:await hash(r.key),role:r.role,tokens:r.tokens,fresh});known.set(r.key,{tokens:r.tokens,fresh});}
      }
      if(intended>=0)pending=null;
      if(result.length){tail=result.at(-1).key;if(Date.now()-entered>=2000)ready=true;}
      view.loaded=result.length;view.coverage=skipped?'部分消息缺少稳定标识，已跳过；历史可能不完整':'已观察文本累计；历史可能不完整';
      if(samples.length||Date.now()-lastRead>10000){
        const response=await chrome.runtime.sendMessage({namespace:'chat-continue-tokens',action:samples.length?'sample':'read',chat:scanChat,samples});
        if(route!==scanRoute||location.pathname!==scanRoute)return;
        if(!response?.ok)throw Error(response?.error||'统计服务未响应');
        view={...view,...response,error:''};lastRead=Date.now();
      }
    }catch(e){view.error=e.message||'统计暂不可用';known.clear();ready=false;}
    finally{inScan=false;}
  }
  async function resetToday(){
    if(inScan)throw Error('统计正在更新，请稍后再试');
    await scan();
    if(!chat||view.error)throw Error(view.error||'请先打开聊天');
    inScan=true;
    try{
      const response=await chrome.runtime.sendMessage({namespace:'chat-continue-tokens',action:'reset-today',chat});
      if(!response?.ok)throw Error(response?.error||'重置失败');
      view={...view,...response,error:''};lastRead=Date.now();
    }finally{inScan=false;}
  }
  globalThis.ChatContinueTokens={state:()=>view,refresh:scan,resetToday};
  async function observeSend(){
    const editors=[...document.querySelectorAll('textarea#prompt-textarea,.ProseMirror[contenteditable="true"],[data-composer-markdown]')].filter(visible);
    if(editors.length!==1)return;const text=normalize(editors[0].value??editors[0].innerText??editors[0].textContent);if(!text)return;
    const serial=++pendingSerial,at=Date.now(),digest=await hash(text);if(serial===pendingSerial)pending={hash:digest,at};
  }
  document.addEventListener('click',e=>{if(e.isTrusted&&e.target instanceof Element&&e.target.closest('button[data-testid="send-button"],[data-thread-composer-backdrop] button[aria-label="发送"],[data-thread-composer-backdrop] button[aria-label="Send"]'))observeSend().catch(()=>{});},true);
  document.addEventListener('keydown',e=>{if(e.isTrusted&&e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.isComposing&&e.target instanceof Element&&e.target.closest('[contenteditable="true"],textarea'))observeSend().catch(()=>{});},true);
  setInterval(scan,2000);scan();
})();
