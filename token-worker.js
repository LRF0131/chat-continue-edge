/* Single writer for cross-tab accounting; stores hashes/counts, never text. */
(() => {
  let queue=Promise.resolve();
  const dailyKey='cc-token-daily-v1';
  async function process(m,sender){
    const url=new URL(sender.url||'https://invalid/');
    if(url.origin!=='https://chatgpt.com'||!sender.tab||!url.pathname.includes('/c/'))throw Error('统计仅用于当前聊天网页');
    if(!/^[a-f0-9]{32}$/.test(m.chat))throw Error('无效聊天标识');
    const chatKey='cc-token-chat-'+m.chat;
    const data=await chrome.storage.local.get([chatKey,dailyKey]);
    let chat=data[chatKey]||{messages:{},input:0,output:0},daily=data[dailyKey]||{};
    if(m.action==='sample'){
      if(!Array.isArray(m.samples)||m.samples.length>3000)throw Error('统计批次过大');
      const merged=ChatTokenCore.merge(chat,daily,m.samples,ChatTokenCore.day());
      chat=merged.chat;daily=merged.daily;
      if(merged.changed)await chrome.storage.local.set({[chatKey]:chat,[dailyKey]:daily});
    }else if(m.action==='reset-today'){
      daily[ChatTokenCore.day()]={input:0,output:0};
      await chrome.storage.local.set({[dailyKey]:daily});
    }else if(m.action!=='read')throw Error('未知统计操作');
    return {ok:true,chat:{input:chat.input,output:chat.output,messages:Object.keys(chat.messages).length},daily,day:ChatTokenCore.day()};
  }
  chrome.runtime.onMessage.addListener((m,sender,reply)=>{
    if(m?.namespace!=='chat-continue-tokens')return;
    const job=queue.then(()=>process(m,sender));queue=job.catch(()=>{});
    job.then(reply,e=>reply({ok:false,error:e.message||'本机统计存储失败'}));return true;
  });
})();
