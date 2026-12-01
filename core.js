/* Shared validation; no network, page instructions or model output execution. */
globalThis.ChatContinueCore = (() => {
  const normalize = text => String(text ?? '').replace(/\r\n?/g, '\n');
  function integer(value, min, max, label) {
    const n = Number(value);
    if (!Number.isInteger(n) || n < min || n > max) throw Error(`${label}须为 ${min}～${max} 的整数`);
    return n;
  }
  function text(value) {
    const s = normalize(value);
    if (!s.trim() || s.length > 100000) throw Error('每段文字须为 1～100,000 字符，不能全为空白');
    return s;
  }
  function validate(raw) {
    const result = {
      text: text(raw.text), delay: integer(raw.delay, 1, 3600, '等待秒数'),
      limit: integer(raw.limit, 0, 10000, '轮数'), rules: []
    };
    if (!Array.isArray(raw.rules) || raw.rules.length > 200) throw Error('最多设置200条轮次规则');
    const seen = new Set();
    for (const rule of raw.rules) {
      const round = integer(rule.round, 1, 10000, '轮次');
      if (seen.has(round)) throw Error(`第${round}轮重复设置`);
      if (result.limit && round > result.limit) throw Error(`第${round}轮超出总轮数`);
      seen.add(round);
      const delay = rule.delay === '' || rule.delay == null ? result.delay : integer(rule.delay, 1, 3600, '单轮等待');
      result.rules.push({ round, delay, text: text(rule.text) });
    }
    return result;
  }
  function forRound(config, round) {
    return config.rules.find(r => r.round === round) || { round, text: config.text, delay: config.delay };
  }
  return { normalize, validate, forRound };
})();
