/* js/33-synonym-forms.js
 * Purpose: Synonym check for する-verbs, adjectives in any form and compound verbs in typed sentences.
 * Defines (13): SUF_V, adjClass, adjForms, _am, adjMap, _ms, masuStems, synHit, synOf, suruAlt, adjAlt, ...
 * Classic script: shares one global scope with the other files, so load order (see index.html) matters.
 */

// Forms checked for verbs, and the helper verbs that make compound verbs (読み + 終わる = 読み終わる).
const SUF_V = ['dict', 'masu', 'mase', 'mashita', 'te', 'ta', 'nai', 'nakatta'],
  AUXV = [['始める', 'はじめる'], ['終わる', 'おわる'], ['終える', 'おえる'], ['続ける', 'つづける'], ['出す', 'だす'], ['込む', 'こむ'],
  ['直す', 'なおす'], ['合う', 'あう'], ['忘れる', 'わすれる'], ['過ぎる', 'すぎる']];
const adjClass = d => ({ 'i-adjective': 'i', 'na-adjective': 'na' })[posOf(d)] || null;

// Every form of an adjective by name: dict, pdict (polite), past, ppast, neg, pneg, negpast, pnegpast, te, adv, attr (before a noun).
function adjForms(d) {
  const c = adjClass(d),
    o = {},
    put = (k, s, r) => o[k] = { s, r };
  if (c == 'i' && d.w.length > 1 && d.w.endsWith('い')) {
    const s = d.w.slice(0, -1),
      r = d.r == 'いい' ? 'よ' : d.r.slice(0, -1);
    [['dict', 'い'], ['pdict', 'いです'], ['past', 'かった'], ['ppast', 'かったです'], ['neg', 'くない'], ['pneg', 'くないです'],
      ['negpast', 'くなかった'], ['pnegpast', 'くなかったです'], ['te', 'くて'], ['adv', 'く'], ['attr', 'い']].forEach(([k,
          t]) => put(k, s + t, r + t))
  } else if (c == 'na') {
    [['dict', 'だ'], ['pdict', 'です'], ['past', 'だった'], ['ppast', 'でした'], ['neg', 'ではない'], ['pneg', 'ではありません'],
      ['negpast', 'ではなかった'], ['pnegpast', 'ではありませんでした'], ['te', 'で'], ['adv', 'に'], ['attr', 'な']].forEach(([k,
          t]) => put(k, d.w + t, d.r + t))
  }
  return o
}

// Written form and reading of every adjective form of every adjective in the deck.
let _am = null,
  _an = -1;
function adjMap() {
  if (_am && _an == V.length) return _am;
  _an = V.length;
  _am = new Map();
  V.forEach(d => {
    if (d.g || d.t || !adjClass(d)) return;
    Object.entries(adjForms(d)).forEach(([f, x]) => {
      if (!_am.has(x.s + '|' + x.r)) _am.set(x.s + '|' + x.r, { d, f })
    })
  });
  return _am
}

// The masu-stem of every verb (読み, 食べ) with its reading, for splitting compound verbs.
let _ms = null,
  _mn = -1;
function masuStems() {
  if (_ms && _mn == V.length) return _ms;
  _mn = V.length;
  _ms = new Map();
  V.forEach(d => {
    if (d.g || d.t || posOf(d) != 'verb' || !vclass(d)) return;
    const x = conj(d, 'masu');
    if (x && x.s.length > 2 && !_ms.has(x.s.slice(0, -2) + '|' + x.r.slice(0, -2))) _ms.set(x.s.slice(0,
        -2) + '|' + x.r.slice(0, -2), d)
  });
  return _ms
}

// The result shape of verbAlt: a synonym found in the answer (alt) or an opposite (op).
const synHit = (t, to, c, rd) => ({ alt: { from: t, to, d: c.d, n: c.n, m: c.w.m, hit: rd } });

// Synonyms of a word, nearest first.
const synOf = w => near(w, 2).sort((a, b) => a.d - b.d);

// する-verbs written as noun + する: 勉強します can be answered with 学習します.
function suruAlt(t, rc, u2) {
  for (const f of SUF_V) {
    const x = conj({ w: 'する', r: 'する' }, f);
    if (!x || t.length <= x.s.length || !t.endsWith(x.s) || !rc.endsWith(x.r)) continue;
    const n = t.slice(0, t.length - x.s.length),
      wn = WM[n];
    if (!wn) continue;
    for (const c of synOf(n)) {
      const rd = nkana(c.w.r + x.r);
      if (u2.includes(rd)) return synHit(t, c.w.w + x.s, c, rd)
    }
    for (const c of oppOf(n)) {
      const rd = nkana(c.r + x.r);
      if (u2.includes(rd)) return { op: `${c.w}${x.s} (${c.m}) means the opposite of ${t} (${wn.m}), so the meaning is reversed.` }
    }
    return null
  }
  return null
}

// Adjectives in any form: 素晴らしかったです can be answered with 素敵でした.
function adjAlt(t, rc, u2) {
  const h = adjMap().get(t + '|' + rc);
  if (!h) return null;
  const { d, f } = h;
  for (const c of synOf(d.w)) {
    const x = adjClass(c.w) && adjForms(c.w)[f];
    if (x && u2.includes(nkana(x.r))) return synHit(t, x.s, c, nkana(x.r))
  }
  for (const c of oppOf(d.w)) {
    const x = adjClass(c) && adjForms(c)[f];
    if (x && u2.includes(nkana(x.r))) return { op: `${x.s} (${c.m}) means the opposite of ${t} (${d.m}), so the meaning is reversed.` }
  }
  return null
}

// Compound verbs: 話し始める can be answered with しゃべり始める (another first verb) or 読み終わる with 読み終える (another helper verb).
function compAlt(t, rc, u2) {
  for (const a of AUXV) {
    for (const f of SUF_V) {
      const x = conj({ w: a[0], r: a[1] }, f);
      if (!x || t.length <= x.s.length || !t.endsWith(x.s) || !rc.endsWith(x.r)) continue;
      const st = t.slice(0, t.length - x.s.length),
        sr = rc.slice(0, rc.length - x.r.length),
        d = masuStems().get(st + '|' + sr);
      if (!d) continue;
      for (const c of synOf(d.w)) {
        const m = posOf(c.w) == 'verb' && conj(c.w, 'masu');
        if (!m) continue;
        const rd = nkana(m.r.slice(0, -2) + x.r);
        if (u2.includes(rd)) return synHit(t, m.s.slice(0, -2) + x.s, c, rd)
      }
      if (WM[a[0]]) {
        for (const c of synOf(a[0])) {
          const xx = posOf(c.w) == 'verb' && conj(c.w, f);
          if (xx && u2.includes(nkana(sr + xx.r))) return synHit(t, st + xx.s, c, nkana(sr + xx.r))
        }
      }
      return null
    }
  }
  return null
}

// Synonym of a conjugated or compound word in an answer: plain verbs, する-verbs, adjectives, then compound verbs.
function formAlt(t, rc, u2) {
  const v = verbAlt(t, rc, u2);
  if (v.alt || v.op) return v;
  return suruAlt(t, rc, u2) || adjAlt(t, rc, u2) || compAlt(t, rc, u2) || {}
}
