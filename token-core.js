/* Local visible-text heuristic, NOT a model tokenizer or billing meter. */
globalThis.ChatTokenCore = (() => {
  function estimate(text) {
    let weight=0;
    for(const c of String(text||'')) {
      const n=c.codePointAt(0);
      weight += n<=127 ? 0.25 : /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(c) ? 1.5 : 2;
    }
    return Math.ceil(weight);
  }
  function day(date=new Date()) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
  function merge(chat, daily, samples, date) {
    chat ||= {messages:{},input:0,output:0}; daily ||= {};
    let changed=false;
    for(const s of samples) {
      if(!/^[a-f0-9]{32}$/.test(s.id)||!['input','output'].includes(s.role)||!Number.isSafeInteger(s.tokens)||s.tokens<0||s.tokens>10000000)continue;
      const old=chat.messages[s.id];
      if(old && old.role!==s.role)continue;
      // Keep a high-water mark: rerenders, duplicate tabs and virtualized DOM
      // removal cannot charge the same text again or decrease a recorded total.
      const previous=old?.tokens||0, delta=Math.max(0,s.tokens-previous);
      if(!old || delta) {
        chat.messages[s.id]={role:s.role,tokens:Math.max(previous,s.tokens)};
        chat[s.role]+=delta;changed=true;
        // Baseline/history observations never count as today's new usage.
        if(s.fresh===true && delta){daily[date] ||= {input:0,output:0};daily[date][s.role]+=delta;}
      }
    }
    return {chat,daily,changed};
  }
  return {estimate,day,merge};
})();
