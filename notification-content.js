/* Independent, read-only observer: never invokes the loop, composer or send. */
(() => {
  if(globalThis.__chatContinueNotify)return;globalThis.__chatContinueNotify=true;
  let enabled=false,armed=false,route='',cycle='',stable='',since=0,pending=false,cancelled=false;
  const visible=el=>{if(!el?.isConnected)return false;for(let p=el;p;p=p.parentElement){const c=getComputedStyle(p);if(p.hidden||p.getAttribute('aria-hidden')==='true'||c.display==='none'||c.visibility==='hidden')return false;}return el.getClientRects().length>0;};
  const send=m=>chrome.runtime.sendMessage({namespace:'chat-continue-notify',...m}).catch(()=>null);
  const stop=()=>{armed=false;stable='';since=0;send({action:'watch',active:false});};
  const stopSelector='button[data-testid="stop-button"],button[data-testid="composer-stop-button"],button[aria-label="Stop streaming"],button[aria-label="Stop generating"],button[aria-label="停止生成"],button[aria-label="停止响应"],[data-thread-composer-backdrop] button[aria-label="停止"],[data-thread-composer-backdrop] button[aria-label="Stop"]';
  const runningSelector='[data-is-streaming="true"],[data-talvt-turn-state="in_progress"],[data-is-thinking="true"],[data-tool-status="running"],[data-tool-status="in_progress"]';
  function composerReady(){
    const editors=[...document.querySelectorAll('#prompt-textarea,#prompt-textarea textarea,#prompt-textarea [contenteditable="true"],[data-testid="composer"] textarea,[data-testid="composer"] [contenteditable="true"],#thread-bottom-container textarea,#thread-bottom-container [contenteditable="true"]')].filter(e=>visible(e)&&!e.disabled&&!e.readOnly&&e.getAttribute('aria-disabled')!=='true'&&!e.closest('[inert],[aria-busy="true"]')&&(e.tagName==='TEXTAREA'||e.getAttribute('contenteditable')==='true'));
    if(!editors.length)return false;
    const sendButtons=[...document.querySelectorAll('button[data-testid="send-button"],[data-thread-composer-backdrop] button[aria-label="发送"],[data-thread-composer-backdrop] button[aria-label="Send"]')].filter(visible);
    // An empty idle composer normally has a disabled send button or a voice button.
    const empty=editors.some(e=>!(e.value??e.textContent??'').trim());
    if(sendButtons.some(e=>!e.disabled&&e.getAttribute('aria-disabled')!=='true'))return true;
    return empty&&(sendButtons.length>0||[...document.querySelectorAll('button[data-testid="composer-speech-button"],button[data-testid="voice-mode-button"],button[aria-label="Start Voice mode"],button[aria-label="开始语音对话"],button[aria-label="Use voice mode"]')].some(visible));
  }
  const fingerprint=text=>{let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return h>>>0;};
  function check(){
    if(!enabled)return;
    const nowRoute=location.origin+location.pathname;
    if(route!==nowRoute){stop();route=nowRoute;return;}
    const busy=[...document.querySelectorAll(stopSelector+','+runningSelector)].some(visible);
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
    const turnBusy=turn&&(turn.getAttribute('aria-busy')==='true'||[...turn.querySelectorAll('[aria-busy="true"],[data-status="running"],[data-status="in_progress"]')].some(visible));
    if(!done||turnBusy||!composerReady()){stable='';since=0;return;}
    const key=(last.getAttribute('data-message-id')||'')+':'+messages.length+':'+fingerprint(last.textContent||'');
    if(stable!==key){stable=key;since=Date.now();return;}
    if(Date.now()-since<4000)return;
    const event=cycle;stop();send({action:'finished',event});
  }
  chrome.storage.local.get('chatContinueNotify').then(r=>{enabled=r.chatContinueNotify?.enabled!==false;route=location.origin+location.pathname;check();});
  chrome.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&changes.chatContinueNotify){stop();enabled=changes.chatContinueNotify.newValue?.enabled!==false;route=location.origin+location.pathname;check();}});
  chrome.runtime.onMessage.addListener((m,sender,reply)=>{if(m?.namespace==='chat-continue-notify-poll'){check();reply({watching:enabled&&armed});}});
  new MutationObserver(()=>{if(pending||!enabled)return;pending=true;setTimeout(()=>{pending=false;check();},250);}).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-is-streaming','data-talvt-turn-state','data-is-thinking','data-tool-status','data-status','aria-busy','disabled','aria-disabled']});
  setInterval(check,1000);
  // A manual stop is not a completed response.
  document.addEventListener('pointerdown',e=>{if(e.isTrusted&&e.composedPath().some(el=>el?.matches?.(stopSelector))){cancelled=true;stop();}},true);
})();
