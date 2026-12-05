const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2728}]/gu;
const HYPE = /\b(supercharge[ds]?|seamless(?:ly)?|unlock(?:s|ed)?|magic(?:al)?|revolutioni[sz]e[sd]?|game-?chang(?:er|ing)|cutting-edge|next-gen(?:eration)?|effortless(?:ly)?|10x|blazing[- ]fast|AI-powered)\b/gi;
const PLACEHOLDER = /(lorem ipsum|\[X\]|123,456|john doe|jane doe|your (?:company|name) here)/gi;
const COLOR_WORDS = '(?:purple|violet|indigo|fuchsia|pink)';

const RULES = [
  { id: 'hue-gradient', sev: 'high', test: s => s.match(new RegExp(`(?:from|via|to)-${COLOR_WORDS}-\\d+|linear-gradient\\([^)]*(?:#(?:8b5cf6|7c3aed|6366f1|a855f7|c026d3|ec4899)|purple|violet|indigo)`, 'gi')), msg: 'Violet/purple/pink hue gradient' },
  { id: 'gradient-text', sev: 'high', test: s => s.match(/bg-clip-text|background-clip:\s*text|-webkit-background-clip:\s*text/gi), msg: 'Gradient or clipped text' },
  { id: 'glow', sev: 'medium', test: s => s.match(new RegExp(`shadow-${COLOR_WORDS}|blur-3xl|drop-shadow-\\[[^\\]]*(?:rgba|#)|box-shadow:[^;]*0 0 \\d{2,}px`, 'gi')), msg: 'Coloured glow or large blur' },
  { id: 'transition-all', sev: 'medium', test: s => s.match(/transition-all|transition:\s*all\b/gi), msg: 'transition: all' },
  { id: 'loop-motion', sev: 'medium', test: s => s.match(/animate-(?:pulse|ping|bounce|spin)\b|animation:[^;]*infinite/gi), msg: 'Looping motion (check it is a live indicator)' },
  { id: 'heavy-weight', sev: 'low', test: s => s.match(/font-(?:bold|extrabold|black)\b|font-weight:\s*[789]00/gi), msg: 'Weight 700 to 900 (use 400 and 500, 600 rarely)' },
  { id: 'tracked-caps', sev: 'low', test: s => s.match(/uppercase[^"']*tracking-(?:wide|wider|widest)|tracking-(?:wide|wider|widest)[^"']*uppercase|text-transform:\s*uppercase/gi), msg: 'Uppercase tracked label (use sentence case)' },
  { id: 'off-grid', sev: 'low', test: s => (s.match(/\b(?:m|p|mt|mb|ml|mr|mx|my|pt|pb|pl|pr|px|py|gap|space-x|space-y)-\[(\d+)px\]/g) || []).filter(m => Number(m.match(/\[(\d+)px/)[1]) % 4 !== 0), msg: 'Spacing value off the 4px grid' },
  { id: 'placeholder', sev: 'high', test: s => s.match(PLACEHOLDER), msg: 'Placeholder content' },
];

function visibleText(html) {
  return html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
}

export function slopScan(source) {
  const text = visibleText(source);
  const findings = [];
  for (const r of RULES) {
    const hits = r.test(source);
    if (hits && hits.length) findings.push({ rule: r.id, severity: r.sev, count: hits.length, message: r.msg, sample: String(hits[0]).slice(0, 80) });
  }
  const emoji = text.match(EMOJI);
  if (emoji) findings.push({ rule: 'emoji', severity: 'high', count: emoji.length, message: 'Emoji in interface text (use one icon set)', sample: emoji.slice(0, 5).join(' ') });
  const hype = text.match(HYPE);
  if (hype) findings.push({ rule: 'hype-words', severity: 'medium', count: hype.length, message: 'Hype wording', sample: [...new Set(hype.map(h => h.toLowerCase()))].join(', ') });
  const bangs = text.match(/!(?=\s|$)/g);
  if (bangs && bangs.length) findings.push({ rule: 'exclamation', severity: 'low', count: bangs.length, message: 'Exclamation marks in interface text', sample: '!' });
  if (/welcome back,?\s+\w+/i.test(text)) findings.push({ rule: 'greeting-headline', severity: 'low', count: 1, message: 'Greeting headline (name the context instead)', sample: 'Welcome back' });
  if (/(?:loved by|trusted by)\s+[\d,]+\+?/i.test(text)) findings.push({ rule: 'unverified-claim', severity: 'medium', count: 1, message: 'Social-proof claim: confirm it is true or remove', sample: (text.match(/(?:loved by|trusted by)\s+[\d,]+\+?[^.]{0,30}/i) || [''])[0].trim() });
  const weight = { high: 3, medium: 2, low: 1 };
  const penalty = findings.reduce((a, f) => a + weight[f.severity] * Math.min(f.count, 5), 0);
  return { score: Math.max(0, 100 - penalty), verdict: penalty === 0 ? 'no slop signs found' : penalty < 12 ? 'light slop: polish only' : 'heavy slop: run the nine passes', findings };
}
