import test from 'node:test';
import assert from 'node:assert/strict';
import { slopScan } from '../mcp/slop.mjs';

const BAD = `<h1 class="bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent font-extrabold">Welcome back, Sam! 👋</h1>
<p>Supercharge your workflow with seamless AI-powered magic!</p><div class="shadow-purple-500/50 animate-pulse transition-all mt-[13px]">Loved by 10,000+ teams</div>`;
const GOOD = `<h1 class="text-2xl font-medium">October 2026</h1><p>Revenue is up 12% vs last month.</p><button class="px-4 py-2">Export report</button>`;

test('flags a sloppy page', () => {
  const r = slopScan(BAD);
  const ids = r.findings.map(f => f.rule);
  for (const id of ['hue-gradient', 'gradient-text', 'glow', 'emoji', 'hype-words', 'transition-all', 'loop-motion', 'greeting-headline', 'unverified-claim', 'off-grid', 'exclamation']) assert.ok(ids.includes(id), id);
  assert.match(r.verdict, /heavy/);
});

test('passes a clean page', () => {
  const r = slopScan(GOOD);
  assert.equal(r.findings.length, 0);
  assert.equal(r.score, 100);
});

test('ignores script and style text when looking for words', () => {
  const r = slopScan('<style>.a{}</style><script>const s="seamless!";</script><p>Plain text</p>');
  assert.equal(r.findings.filter(f => f.rule === 'hype-words').length, 0);
});
