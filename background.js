'use strict';
if(typeof importScripts==='function')importScripts('token-core.js','token-worker.js','notification-worker.js');
// A per-tab alarm supplements throttled background-page timers. Does not keep
// discarded tabs alive, reopen pages or resume stopped runs.
const PREFIX='chat-continue:';
chrome.runtime.onMessage.addListener((message,sender)=>{
  if(message?.namespace!=='chat-continue-worker' || !Number.isInteger(sender.tab?.id))return;
  const name=PREFIX+sender.tab.id;
  if(message.active) chrome.alarms.create(name,{periodInMinutes:0.5});
  else chrome.alarms.clear(name);
});
chrome.alarms.onAlarm.addListener(async alarm=>{
  if(!alarm.name.startsWith(PREFIX))return;
  const tabId=Number(alarm.name.slice(PREFIX.length));
  try{
    const r=await chrome.tabs.sendMessage(tabId,{namespace:'chat-continue',action:'pulse'});
    if(!r?.active)await chrome.alarms.clear(alarm.name);
  }catch{await chrome.alarms.clear(alarm.name);}
});
chrome.tabs.onRemoved.addListener(id=>chrome.alarms.clear(PREFIX+id));
chrome.runtime.onStartup.addListener(async()=>{
  for(const alarm of await chrome.alarms.getAll())if(alarm.name.startsWith(PREFIX))await chrome.alarms.clear(alarm.name);
});
