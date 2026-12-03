(() => {
  'use strict';
  if (globalThis.__chatContinueInstalled) return;
  globalThis.__chatContinueInstalled = true;
  const C = globalThis.ChatContinueCore;
  const active = new Set(['watching', 'countdown', 'filling', 'await-start', 'await-end']);
  let phase = 'idle', reason = '未开始', config = null, sent = 0, bound = '', generation = 0;
  let stableAt = 0, stableKey = '', due = 0, lastTick = Date.now(), expected = null;
  let currentSnapshot = null, countAtSend = null, sendAt = 0, confirmedBusy = false, inTick = false;
  let fillOnly = false, resumePhase = null, userTouched = false, applyingInput = false;
  let manualEditor = null, manualRoute = '', picking = false, pickBanner = null;
  let acknowledgedUser = null;
  let completed = 0;
  const log = [];
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const route = () => location.origin + location.pathname;
  function record(message) {
    log.push({ time: new Date().toLocaleTimeString(), message });
    if (log.length > 30) log.shift();
  }
  function change(next, why) { phase = next; reason = why; record(why);
    try { chrome.runtime.sendMessage({namespace:'chat-continue-worker',active:active.has(next)}).catch(()=>{}); } catch {}
  }
  function pause(why, keepResume = false) {
    if (active.has(phase)) resumePhase = phase === 'countdown' ? 'watching' : phase;
    if (!keepResume) resumePhase = null;
    generation++; due = 0; stableAt = 0; stableKey = ''; change('paused', why);
  }
  function shown(el) {
    if (!el?.isConnected) return false;
    for (let p = el; p; p = p.parentElement) {
      const css = getComputedStyle(p);
      if (p.hidden || p.getAttribute('aria-hidden') === 'true' || css.display === 'none' || css.visibility === 'hidden') return false;
    }
    return el.getClientRects().length > 0 || [...el.children].some(c => c.getClientRects().length > 0);
  }
  function editable(el) {
    return !!el && !el.disabled && !el.readOnly && (el instanceof HTMLTextAreaElement || el.isContentEditable);
  }
  function editorCandidates() {
    // ChatGPT has used a textarea, an editable div, and a wrapper containing a
    // ProseMirror editor. Resolve the actual editing surface, not its wrapper.
    const groups = [
      '#prompt-textarea, #prompt-textarea textarea, #prompt-textarea [contenteditable="true"]',
      '[data-testid="composer"] textarea,[data-testid="composer"] [contenteditable="true"],#thread-bottom-container textarea,#thread-bottom-container [contenteditable="true"]',
      '.ProseMirror[contenteditable="true"],[contenteditable="true"][role="textbox"],textarea[placeholder*="ChatGPT"],textarea[aria-label*="ChatGPT"]'
    ];
    for (const selector of groups) {
      const items = [...new Set(document.querySelectorAll(selector))].filter(el => editable(el) && shown(el));
      // Only retain the outer editable root when a contenteditable descendant
      // is redundantly marked editable; never arbitrarily pick one of two boxes.
      const roots = items.filter(el => !items.some(parent => parent !== el && parent.contains(el)));
      if (roots.length) return roots;
    }
    return [];
  }
  function resolveEditor() {
    if (manualEditor && manualRoute === route()) return editable(manualEditor) && shown(manualEditor) ? manualEditor : null;
    const items = editorCandidates(); return items.length === 1 ? items[0] : null;
  }
  function pickInput() {
    if (active.has(phase)) throw Error('请先停止循环再定位');
    picking = true;pickBanner?.remove();
    pickBanner=document.createElement('div');
    pickBanner.style.cssText='position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;background:#17334f;color:white;padding:14px 20px;border:1px solid #73baff;border-radius:10px;font:15px sans-serif;box-shadow:0 4px 20px #0008';
    pickBanner.textContent='自动续聊：请点击下方真正的聊天文字输入框（Esc取消）。不会填字或发送。';document.body.append(pickBanner);
    reason='等待你点击聊天输入框';
  }
  document.addEventListener('pointerdown', e => {
    if (!picking || !e.isTrusted) return;
    const path=e.composedPath();let chosen=path.find(el=>el instanceof Element && editable(el));
    if (!chosen || !shown(chosen)) return;
    if(path.some(el=>el?.id==='chat-continue-floating')||chosen.getRootNode()?.host?.id==='chat-continue-floating')return;
    while(editable(chosen.parentElement))chosen=chosen.parentElement;
    manualEditor=chosen;manualRoute=route();picking=false;pickBanner?.remove();pickBanner=null;
    currentSnapshot=snapshot();reason='已手动定位输入框；可打开浮窗设置做仅填入测试，再开始循环';record(reason);
  },true);
  document.addEventListener('keydown',e=>{if(picking&&e.key==='Escape'){picking=false;pickBanner?.remove();pickBanner=null;reason='已取消手动定位';}},true);
  function unique(selector) {
    const items = [...document.querySelectorAll(selector)].filter(shown);
    return items.length === 1 ? items[0] : null;
  }
  // Chromium renders paragraph boundaries as double newlines in innerText.
  // Read plain editor paragraphs structurally; preserve actual blank lines/spaces.
  function readEditor(el) {
    if ('value' in el) return C.normalize(el.value);
    const inline = node => {
      if (node.nodeType === Node.TEXT_NODE) return node.nodeValue;
      if (node.nodeType !== Node.ELEMENT_NODE) return '';
      if (node.matches('br.ProseMirror-trailingBreak')) return '';
      if (node.matches('br')) return '\n';
      return [...node.childNodes].map(inline).join('');
    };
    const nodes=[...el.childNodes];
    if(nodes.length && nodes.every(n=>n.nodeType===Node.ELEMENT_NODE && n.matches('p,div') && !n.querySelector('p,div,ul,ol,table,pre,[contenteditable="false"]'))){
      return C.normalize(nodes.map(n=>n.childNodes.length===1&&n.firstChild.nodeType===Node.ELEMENT_NODE&&n.firstChild.matches('br')?'':inline(n)).join('\n'));
    }
    return C.normalize(el.innerText);
  }
  const sameText=(actual,planned)=>C.normalize(actual).replace(/\u00a0/g,' ')===C.normalize(planned).replace(/\u00a0/g,' ');
  function readUserMessage(el) {
    // Prefer the actual text bubble over an outer message wrapper with controls.
    const bubble=el.matches('[data-user-message-bubble="true"]')?el:el.querySelector('[data-user-message-bubble="true"]')||el;
    if(!bubble.querySelector('p,div,ul,ol,table,pre')){
      const clone=bubble.cloneNode(true);
      clone.querySelectorAll('br').forEach(br=>br.replaceWith('\n'));
      return C.normalize(clone.textContent);
    }
    return readEditor(bubble);
  }
  function snapshot() {
    const editor = resolveEditor();
    const stops = [...document.querySelectorAll('button[data-testid="stop-button"],button[aria-label="Stop streaming"],button[aria-label="停止生成"],[data-thread-composer-backdrop] button[aria-label="停止"],[data-thread-composer-backdrop] button[aria-label="Stop"]')].filter(shown);
    const send = unique('button[data-testid="send-button"],[data-thread-composer-backdrop] button[aria-label="发送"],[data-thread-composer-backdrop] button[aria-label="Send"]');
    const currentMessage = el => shown(el.closest('[data-talvt-turn-state]') || el);
    const users = [...document.querySelectorAll('[data-message-author-role="user"],[data-user-message-bubble="true"]')].filter(currentMessage).filter(el=>!el.querySelector('[data-message-author-role="user"],[data-user-message-bubble="true"]'));
    const assistants = [...document.querySelectorAll('[data-message-author-role="assistant"],[data-chatgpt-assistant-response]')].filter(currentMessage);
    const last = assistants.at(-1);
    const afterUser = !!last && (!users.length || !!(users.at(-1).compareDocumentPosition(last) & Node.DOCUMENT_POSITION_FOLLOWING));
    const turn = last?.closest('[data-talvt-turn-state],article,[data-testid^="conversation-turn-"]');
    const turnState = turn?.getAttribute('data-talvt-turn-state');
    const done = (turnState == null || turnState === 'complete') && !!turn?.querySelector('[data-testid="copy-turn-action-button"],button[aria-label="Copy"],button[aria-label="复制"]');
    const streaming = stops.length > 0 || [...document.querySelectorAll('[data-is-streaming="true"],[data-talvt-turn-state="in_progress"]')].some(shown);
    const blocked = [...document.querySelectorAll('[role="alert"]')].filter(shown).some(el => /error|limit|try again|出错|错误|上限|重试/i.test(el.textContent || ''));
    const ready = !!editor && !streaming && !blocked && !!last && afterUser && done;
    const identity = el => el?.getAttribute('data-message-id') || el?.closest('[data-chatgpt-search-message-ids]')?.getAttribute('data-chatgpt-search-message-ids') || el;
    return { editor, send, streaming, ready, blocked, users: users.length, assistants: assistants.length,
      userIds: users.map(identity), lastUserId: identity(users.at(-1)), lastAssistantId: identity(last),
      lastUser: users.at(-1), lastAssistant: last, key: `${users.length}:${assistants.length}:${last?.textContent?.length || 0}` };
  }
  function publicState() {
    return { phase, reason, sent, completed, nextRound: sent + 1, limit: config?.limit ?? null,
      remaining: due ? Math.max(0, Math.ceil((due - Date.now()) / 1000)) : 0,
      canResume: phase === 'paused' && !!resumePhase,
      observed: currentSnapshot ? { busy: currentSnapshot.streaming, ready: currentSnapshot.ready, composer: !!currentSnapshot.editor,
        candidates:editorCandidates().length, users:currentSnapshot.users, assistants:currentSnapshot.assistants, manual:!!manualEditor && manualRoute===route() } : null,
      log: log.slice(-12) };
  }
  function guards(s) {
    if (route() !== bound) throw Error('聊天地址变化，已停止；请在新聊天中重新点击开始');
    if (!s.editor) throw Error(`未找到唯一可编辑输入框（自动候选${editorCandidates().length}个）。请点击“手动定位输入框”，再点击页面底部输入框`);
    if (s.blocked) throw Error('页面出现错误或额度提示，请先手动处理');
  }
  function fillEditor(editor, text) {
    editor.focus({ preventScroll: true });
    if (editor instanceof HTMLTextAreaElement || editor instanceof HTMLInputElement) {
      const proto = editor instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(editor, text);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (editor.isContentEditable) {
      const selection = getSelection(), range = document.createRange();
      range.selectNodeContents(editor); selection.removeAllRanges(); selection.addRange(range);
      // Use the editor's native edit pathway (including React/ProseMirror input handlers).
      if (!document.execCommand('insertText', false, text)) throw Error('网页未接受文本输入；未发送');
    } else throw Error('输入框不支持编辑');
  }
  async function enterRound(s) {
    const token = generation, planned = C.forRound(config, sent + 1).text;
    guards(s);
    if (readEditor(s.editor) !== '') throw Error('输入框已有内容，未覆盖、未发送');
    if (!s.ready) throw Error('输入前页面不再处于结束状态');
    change('filling', `正在填入第${sent + 1}轮并核对全文`);
    userTouched = false;
    applyingInput = true;
    try { fillEditor(s.editor, planned); } finally { applyingInput = false; }
    // Browser/edit framework needs time to apply native changes. No retry on mismatch.
    await sleep(350);
    if (token !== generation || phase !== 'filling') return;
    let now = snapshot(); guards(now);
    if(userTouched)throw Error('填入期间检测到人工编辑，已暂停；未发送');
    if(now.editor!==s.editor)throw Error('网页更换了输入框，已暂停；未发送');
    if(!sameText(readEditor(now.editor),planned))throw Error(`输入内容与预设不一致（预设 ${planned.length} 字符，读取 ${readEditor(now.editor).length} 字符），已暂停；不回车、不补输`);
    if (fillOnly) { resumePhase = null; change('preview', '文字核对一致：仅填入测试完成，未发送；请自行处理草稿'); return; }
    if (now.streaming || !now.ready) throw Error('核对后页面状态变化，未发送');
    // Re-query after rendering and require exactly the named send action.
    if (!now.send || now.send.disabled || now.send.getAttribute('aria-disabled') === 'true') throw Error('发送按钮不可用或不唯一，未发送');
    if (!sameText(readEditor(now.editor),planned)) throw Error('发送前文字发生变化，未发送');
    expected = planned; countAtSend = { users: now.users, assistants: now.assistants, userIds: new Set(now.userIds), lastAssistantId: now.lastAssistantId };
    acknowledgedUser = null;
    sendAt = Date.now(); confirmedBusy = false; due = 0;
    change('await-start', `第${sent + 1}轮已点击发送，等待页面确认`);
    now.send.click();
  }
  function stable(s, now) {
    if (!s.ready) { stableAt = 0; stableKey = ''; return false; }
    if (s.key !== stableKey) { stableKey = s.key; stableAt = now; return false; }
    return now - stableAt >= 2000;
  }
  async function tick() {
    if (inTick) return;
    inTick = true;
    try {
      const now = Date.now(), gap = now - lastTick; lastTick = now;
      if (!active.has(phase)) return;
      if (gap > 60000 || gap < 0) { pause('检测到休眠或长时间调度中断，请手动恢复并重新核对', true); return; }
      const s = snapshot(); currentSnapshot = s; guards(s);
      if (phase === 'filling') return;
      if (phase === 'await-start') {
        const newUsers = s.userIds.filter(id => !countAtSend.userIds.has(id));
        const userConfirmed = newUsers.length === 1 && newUsers[0] === s.lastUserId;
        if (userConfirmed && !sameText(readUserMessage(s.lastUser),expected)) throw Error(`页面新增的用户消息与本轮预设不一致（预设 ${expected.length} 字符，消息 ${readUserMessage(s.lastUser).length} 字符），已暂停；不重复发送`);
        if (newUsers.length > 1) throw Error('出现额外用户消息，已暂停，避免轮次错位');
        if (userConfirmed && (s.streaming || (s.lastAssistantId !== countAtSend.lastAssistantId && s.ready))) {
          acknowledgedUser = s.lastUserId;
          sent++; expected = null; confirmedBusy = s.streaming; stableAt = 0; stableKey = '';
          change('await-end', `第${sent}轮已确认发送，等待回复结束`); return;
        }
        if (now - sendAt > 20000) throw Error('发送后20秒未确认新一轮生成，已暂停，不重复发送');
        return;
      }
      if (phase === 'await-end') {
        if (s.lastUserId !== acknowledgedUser) throw Error('回复期间最新用户消息变化，已暂停');
        if (s.streaming) confirmedBusy = true;
        if (s.lastAssistantId === countAtSend.lastAssistantId || !stable(s, now)) return;
        completed = sent;
        if (config.limit && sent >= config.limit) { resumePhase = null; change('done', `已完成${sent}轮，最后一轮回复已结束`); return; }
        change('watching', `第${sent}轮结束，准备下一轮`);
      }
      if (phase === 'watching') {
        if (readEditor(s.editor) !== '') throw Error('输入框存在草稿，已暂停，不覆盖');
        if (!stable(s, now)) { reason = s.streaming ? '正在生成，等待结束' : '等待可确认的回复结束状态（回复操作栏）'; return; }
        due = now + C.forRound(config, sent + 1).delay * 1000;
        change('countdown', `第${sent + 1}轮等待中`); return;
      }
      if (phase === 'countdown') {
        if (!s.ready || s.key !== stableKey) { due = 0; stableAt = 0; change('watching', '页面状态变化，重新等待稳定结束'); return; }
        if (readEditor(s.editor) !== '') throw Error('倒计时中出现草稿，已暂停');
        if (now >= due) await enterRound(s);
      }
    } catch (e) { pause(e.message || '无法确认页面状态，已暂停'); }
    finally { inTick = false; }
  }
  function handle(message) {
    if (message?.namespace !== 'chat-continue') return null;
    if (message.action === 'status') { if (!active.has(phase)) currentSnapshot = snapshot(); return publicState(); }
    if (message.action === 'pick') { pickInput(); return publicState(); }
    if (message.action === 'stop') { generation++; resumePhase = null; due = 0; change('stopped', '已停止；重新开始会从第1轮计数'); return publicState(); }
    if (message.action === 'pause') { pause('已手动暂停', true); return publicState(); }
    if (message.action === 'resume') {
      if (!resumePhase || phase !== 'paused') throw Error('本次停止不支持自动恢复，请检查页面后重新开始');
      const s = snapshot(); guards(s);
      if (resumePhase === 'filling') throw Error('填入中断，请先检查草稿，不自动继续发送');
      if (resumePhase !== 'await-start' && readEditor(s.editor) !== '') throw Error('输入框有草稿，请先处理');
      const next = resumePhase; resumePhase = null; generation++; stableAt = 0; stableKey = ''; lastTick = Date.now();
      change(next, '已恢复，重新核对页面状态'); return publicState();
    }
    if (message.action === 'start' || message.action === 'preview') {
      if (active.has(phase)) throw Error('本标签页正在运行，请先停止');
      if (!/^\/c\/[\w-]+\/?$/.test(location.pathname) && !/^\/g\/[^/]+\/c\/[\w-]+\/?$/.test(location.pathname)) throw Error('请先打开一个已有回复的ChatGPT聊天，再启用续聊');
      const nextConfig = C.validate(message.config), s = snapshot();
      bound = route(); guards(s);
      if (readEditor(s.editor) !== '') throw Error('输入框有草稿，请先处理，扩展不会覆盖');
      config = nextConfig; sent = 0; completed = 0; generation++; expected = null; resumePhase = null; due = 0;
      fillOnly = message.action === 'preview'; stableAt = 0; stableKey = ''; lastTick = Date.now();
      change('watching', fillOnly ? '仅填入测试已启动，不会发送' : '本标签页已启用续聊'); return publicState();
    }
    throw Error('未知操作');
  }
  // This bridge exists only in the extension's isolated world.
  globalThis.ChatContinueUIBridge = {
    action: (action, config) => handle({namespace:'chat-continue', action, config}),
    status: () => publicState()
  };
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (message?.namespace !== 'chat-continue') return;
    if (message.action === 'pulse') { tick().then(()=>reply({active:active.has(phase)})); return true; }
    try { reply({ ok: true, state: handle(message) }); } catch (e) { reply({ ok: false, error: e.message }); }
  });
  document.addEventListener('input', e => {
    const editor=resolveEditor();
    if (!applyingInput && e.isTrusted && editor && (e.target===editor || editor.contains(e.target))) {
      userTouched = true;
      if (active.has(phase)) pause('检测到你手动编辑输入框，已暂停');
    }
  }, true);
  addEventListener('pagehide', () => { if (active.has(phase)) pause('页面已离开或刷新，需手动重新开始'); });
  document.addEventListener('freeze', () => { if (active.has(phase)) pause('标签页休眠，恢复后请手动继续', true); });
  setInterval(tick, 500);
  // DOM changes provide an additional wake-up when background timers are throttled.
  let mutationPending = false;
  new MutationObserver(() => {
    if (!active.has(phase) || mutationPending) return;
    mutationPending = true;
    setTimeout(() => { mutationPending = false; tick(); }, 200);
  }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'data-is-streaming'] });
})();
