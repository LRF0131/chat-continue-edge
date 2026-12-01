'use strict';
const $ = id => document.getElementById(id), C = ChatContinueCore;
const names = { idle:'未开始',watching:'等待回复结束',countdown:'倒计时',filling:'填入并核对', 'await-start':'确认发送','await-end':'等待本轮回复',paused:'已暂停',stopped:'已停止',done:'全部完成',preview:'仅填入测试完成' };
let tabId = null, lastState = null, persistTimer;
function error(e) { $('error').textContent = e?.message || String(e || ''); }
function draft() {
  return { text:$('text').value, delay:$('delay').value, limit:$('limit').value,
    rules:[...document.querySelectorAll('.rule')].map(el=>({ round:el.querySelector('.round').value, delay:el.querySelector('.wait').value, text:el.querySelector('textarea').value })) };
}
async function save(validate = false) {
  const value = draft(); if(validate) C.validate(value);
  await chrome.storage.local.set({ chatContinueConfig:value }); return value;
}
function addRule(rule={}) {
  const el=document.createElement('section');el.className='rule';
  el.innerHTML='<div class="grid"><label>第几轮<input class="round" type="number" min="1" max="10000"></label><label>等待秒数<input class="wait" type="number" min="1" max="3600" placeholder="默认"></label><button type="button" class="remove">移除</button></div><textarea rows="3" maxlength="100000" placeholder="本轮要输入的完整文字"></textarea>';
  el.querySelector('.round').value=rule.round??document.querySelectorAll('.rule').length+1;
  el.querySelector('.wait').value=rule.delay??'';el.querySelector('textarea').value=rule.text??'';
  el.querySelector('.remove').onclick=()=>{el.remove();scheduleSave();};$('rules').append(el);
}
function scheduleSave(){clearTimeout(persistTimer);persistTimer=setTimeout(()=>save().catch(error),300);$('count').textContent=`${$('text').value.length.toLocaleString()} / 100,000`;
}
function show(s) {
  lastState=s;$('phase').textContent=names[s.phase]||s.phase;$('reason').textContent=s.reason;
  $('progress').textContent=`已发送 ${s.sent} 轮 · 已完成 ${s.completed??0} 轮${s.limit!=null?' / '+(s.limit||'不限'):''}${s.remaining?' · 还需 '+s.remaining+' 秒':''}`;
  $('observed').textContent=s.observed?`输入框：${s.observed.composer?'已找到':'未找到'}（候选${s.observed.candidates??'?'}个${s.observed.manual?'，手动定位':''}） · 回复节点${s.observed.assistants??'?'} · 页面：${s.observed.busy?'生成中':s.observed.ready?'可确认结束':'尚未确认结束'}`:'';
  $('log').textContent=s.log.map(x=>`${x.time}  ${x.message}`).join('\n');
  const running=['watching','countdown','filling','await-start','await-end'].includes(s.phase);
  $('pick').disabled=running;$('start').disabled=$('preview').disabled=running;$('pause').disabled=!running;$('resume').disabled=!s.canResume;
}
async function send(action,config) {
  if(tabId==null)throw Error('未找到当前标签页');
  let result;try{result=await chrome.tabs.sendMessage(tabId,{namespace:'chat-continue',action,config});}
  catch{throw Error('请在 chatgpt.com 的聊天页打开扩展。首次加载扩展后，请先刷新聊天页面。');}
  if(!result?.ok)throw Error(result?.error||'页面未响应');show(result.state);
}
async function init(){
  const saved=(await chrome.storage.local.get('chatContinueConfig')).chatContinueConfig;
  if(saved){$('text').value=saved.text??'继续';$('delay').value=saved.delay??3;$('limit').value=saved.limit??5;for(const r of (saved.rules||[]).slice(0,200))addRule(r);}
  $('count').textContent=`${$('text').value.length.toLocaleString()} / 100,000`;
  tabId=(await chrome.tabs.query({active:true,currentWindow:true}))[0]?.id;
  document.addEventListener('input',scheduleSave);
  $('add').onclick=()=>{if(document.querySelectorAll('.rule').length>=200)return error('最多200条规则');addRule();scheduleSave();};
  $('save').onclick=()=>save(true).then(()=>error('配置已保存')).catch(error);
  $('pick').onclick=async()=>{try{await send('pick');window.close();}catch(e){error(e);}};
  for(const action of ['start','preview','pause','resume','stop'])$(action).onclick=async()=>{try{error('');const cfg=['start','preview'].includes(action)?await save(true):undefined;await send(action,cfg);}catch(e){error(e);}};
  await send('status');setInterval(()=>send('status').catch(error),1000);
}
init().catch(e=>{error(e);$('phase').textContent='未连接聊天页面';});
