/* Independent, read-only observer: never invokes the loop, composer or send. */
(() => {
  if(globalThis.__chatContinueNotify)return;globalThis.__chatContinueNotify=true;
  let enabled=false,armed=false,route='',cycle='',stable='',since=0,pending=false,cancelled=false;
  const visible=el=>{if(!el?.isConnected)return false;for(let p=el;p;p=p.parentElement){const c=getComputedStyle(p);if(p.hidden||p.getAttribute('aria-hidden')==='true'||c.display==='none'||c.visibility==='hidden')return false;}return el.getClientRects().length>0;};
  const send=m=>chrome.runtime.sendMessage({namespace:'chat-continue-notify',...m}).catch(()=>null);
  const stop=()=>{armed=false;stable='';since=0;send({action:'watch',active:false});};
  function check(){
    if(!enabled)return;
    const nowRoute=location.origin+location.pathname;
    if(route!==nowRoute){stop();route=nowRoute;return;}
    const busy=[...document.querySelectorAll('button[data-testid="stop-button"],button[aria-label="Stop streaming"],button[aria-label="停止生成"],[data-thread-composer-backdrop] button[aria-label="停止"],[data-thread-composer-backdrop] button[aria-label="Stop"],[data-is-streaming="true"],[data-talvt-turn-state="in_progress"]')].some(visible);
    if(cancelled){if(!busy)cancelled=false;return;}
    if(busy){if(!armed){armed=true;cycle=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);send({action:'watch',active:true});}stable='';since=0;return;}
    if(!armed)return;
    if([...document.querySelectorAll('[role="alert"]')].filter(visible).some(e=>/error|limit|try again|出错|错误|上限|重试/i.test(e.textContent||''))){stop();return;}
    const messages=[...document.querySelectorAll('[data-message-author-role="assistant"],[data-chatgpt-assistant-response]')].filter(visible),last=messages.at(-1);
    const turn=last?.closest('[data-talvt-turn-state],article,[data-testid^="conversation-turn-"]');
    const state=turn?.getAttribute('data-talvt-turn-state');
    const lastUser=[...document.querySelectorAll('[data-message-author-role="user"],[data-user-message-bubble="true"]')].filter(visible).at(-1);
    const afterUser=!!last&&(!lastUser||!!(lastUser.compareDocumentPosition(last)&Node.DOCUMENT_POSITION_FOLLOWING));
    const done=last&&afterUser&&(state==null||state==='complete')&&turn?.querySelector('[data-testid="copy-turn-action-button"],button[aria-label="Copy"],button[aria-label="复制"]');
    if(!done){stable='';since=0;return;}
    const key=(last.getAttribute('data-message-id')||'')+':'+messages.length+':'+(last.textContent?.length||0);
    if(stable!==key){stable=key;since=Date.now();return;}
    if(Date.now()-since<1500)return;
    const event=cycle;stop();send({action:'finished',event});
  }
  chrome.storage.local.get('chatContinueNotify').then(r=>{enabled=r.chatContinueNotify?.enabled!==false;route=location.origin+location.pathname;check();});
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.chatContinueNotify){stop();enabled=changes.chatContinueNotify.newValue?.enabled!==false;route=location.origin+location.pathname;check();}});
  chrome.runtime.onMessage.addListener((m,sender,reply)=>{if(m?.namespace==='chat-continue-notify-poll'){check();reply({watching:enabled&&armed});}});
  new MutationObserver(()=>{if(pending||!enabled)return;pending=true;setTimeout(()=>{pending=false;check();},250);}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['data-is-streaming','data-talvt-turn-state','disabled']});
  setInterval(check,1000);
  // A manual stop is not a completed response.
  document.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.composedPath().some(el=>el?.matches?.('button[data-testid="stop-button"],button[aria-label="Stop streaming"],button[aria-label="停止生成"]'))){cancelled=true;stop();}},true);
})();
