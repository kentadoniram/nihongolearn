/* js/11-build-tab.js
 * Purpose: Sentence patterns and the Build tab.
 * Defines (20): nlq, PT, bq, fm, blk, bld, lvLabel, bshPattern, bshHead, bshChosen, bshPool, bsh, sp, ...
 * Classic script: shares one global scope with the other files, so load order (see index.html) matters.
 */
const nlq = () => {
  const r = S.nl.slice(-20);
  return [r.length ? (r.reduce((a, b) => a + b, 0) / r.length).toFixed(2) : 'n/a', S.nn ? (S.nt / S.nn)
    .toFixed(2) : 'n/a']
};
const PT = 'はがをにでへとも';
let bq = null;
const fm = id => FM.find(f => f.id == id),
  open3 = x => lvOpen(x.l);
const blk = f => f.blocks.map((b, i) => `<span class="blk${i==f.blocks.length-1?' v':''}">${e(b)}</span>`)
  .join('');
function bld() {
  if (S.bm == 'type') return typ();
  S.bm = 'tile';
  if (GEN.frames && Math.random() < .6) {
    const q = gs();
    bq = { q, pool: shuffle(q.t.map((_, i) => i)), sel: [], ev: [], t0: Date.now(), fs: '', tfs: 0 };
    etStart();
    return bsh()
  }
  const pf = S.pf = S.pf || {},
    w = x => (1 + ((S.cxw || {})[x.f] || 0) * .5) / (1 + (pf[x.f] || 0) * .7) + .05,
    P = SN.filter(open3),
    c = P.length > 1 ? P.filter(x => !bq || x !== bq.q) : P;
  if (!c.length) return;
  let r = Math.random() * c.reduce((a, x) => a + w(x), 0),
    q = c[c.length - 1];
  for (const x of c) {
    r -= w(x);
    if (r <= 0) {
      q = x;
      break
    }
  }
  bq = { q, pool: shuffle(q.t.map((_, i) => i)), sel: [], ev: [], t0: Date.now(), fs: '', tfs: 0 };
  etStart();
  bsh()
}

// N-level label, unless level labels are hidden.
const lvLabel = x => S.hl ? '' : ` <span class="lv">N${x.l}</span>`;

// The pattern card above the sentence (tap for how it works).
const bshPattern = f => f ? `<div class="card pat" onclick="pat('${f.id}')"><div class="mu" style="text-align:left;margin:0">Pattern: <b>${e(f.name)}</b>${lvLabel(f)} <a class="wl">how it works</a></div><div class="blks">${blk(f)}</div></div>` :
  '';

// Header row of the sentence card: title and the two links.
const bshHead = q => `<div class="mu" style="display:flex;justify-content:space-between;margin:0"><span>Natural Japanese order${lvLabel(q)}</span>` + `<a class="wl" onclick="S.bm='type';save();typ()">Type it</a> <a class="wl" onclick="pats()">Patterns</a> <a class="wl" onclick="casual()">Casual</a> <a class="wl" onclick="lessons()">Lessons</a></div>`;

// Chosen tiles (tap one to take it back) and the pool of tiles left.
const bshChosen = (q, sel) => sel.map((k, j) => `<button class="tile on" onclick="su(${j})">${jw(q.t[k],'',1)}</button>`)
  .join('') || '<span class="mu">Tap the words in order</span>';
const bshPool = (q, pool, sel) => pool.map(k => `<button class="tile" ${sel.includes(k)?'disabled':''} onclick="sp(${k})">${jw(q.t[k],'',1)}</button>`)
  .join('');
function bsh() {
  const { q, pool, sel } = bq;
  $('#m').innerHTML = bshPattern(fm(q.f)) + `<div class="card q-bt">${bshHead(q)}<div class="mean">${e(q.en)}</div>` + `<div id="bs">${bshChosen(q,sel)}</div><div>${bshPool(q,pool,sel)}</div>` + `<button class="pri" onclick="sc()">Check</button><button class="skip" onclick="sskip()">Skip</button></div><div id="fb" role="status"></div>`
}

function sp(k) {
  bq.ev.push(['+', k, Date.now() - bq.t0]);
  bq.sel.push(k);
  if (!bq.fs && bq.sel.length == bq.q.t.length) {
    bq.fs = bq.sel.map(z => bq.q.t[z]).join(' ');
    bq.tfs = Date.now() - bq.t0
  }
  bsh()
}

function su(j) {
  bq.ev.push(['-', bq.sel[j], Date.now() - bq.t0]);
  bq.sel.splice(j, 1);
  bsh()
}

const patExample = x => `<div class="card"><p style="margin:0">${[...x[0]].map(kc).join('')}</p><p class="mu" style="text-align:left;margin:4px 0 0">${e(x[1])}</p></div>`;
function pat(id) {
  const f = fm(id);
  dv(`<h2 style="margin:8px 0">${e(f.name)}${S.hl?'':' <span class="lv">N'+f.l+'</span>'}</h2><div class="blks">${blk(f)}</div>` + `<p>${e(f.note)}</p><p class="mu" style="text-align:left">${e(f.trap)}</p>${f.ex.map(patExample).join('')}${LES.some(l=>l.id==f.id)?`<button class="sec" onclick="dvClose();lessonPage('${f.id}')">Open the lesson</button>`:''}<button class="pri" onclick="dvClose()">Try it</button>`)
}

const patRow = f => `<div class="card pat" onclick="pat('${f.id}')"><b>${e(f.name)}</b>${S.hl?'':' <span class="lv">N'+f.l+'</span>'}<div class="blks">${blk(f)}</div></div>`;
function pats() {
  dv(`<h2 style="margin:8px 0">Sentence patterns</h2>${FM.filter(open3).map(patRow).join('')}`)
}

// Feedback card after checking tiles: both answers, the reason, other orders and the pattern.
function scFeedback(q, t, f, ok, same, m) {
  const why = ok ? (same ? '' : 'Japanese lets you move these blocks around. The usual order is: ' + ej(q
      .t.join(' '))) : ej(m),
    others = ok && q.ex ? `<p class="mu" style="text-align:left">Other natural orders: ${ej(q.ex.join('   '))}</p>` :
    '',
    pat = !ok && f ? `<div class="blks">${blk(f)}</div>` : '';
  return `<div class="card fb ${ok?'':'r'}"><b>${ok?'✓ Natural Japanese, +15 XP':'✗ Not quite'}</b>${revTiles(q,t,ok)}<p>${why}</p>${others}${trioT(q)}${pat}` + `<p class="mu" style="text-align:left">${ej(q.y||(f&&f.note)||'')}</p><button class="pri" onclick="adv('b')">Next sentence</button></div>`
}

function sc() {
  const { q, sel } = bq,
    t = sel.map(k => q.t[k]),
    f = fm(q.f);
  if (t.length < q.t.length) return;
  const un = a => {
    const u = [];
    a.forEach(x => {
      if (PT.includes(x) && x.length == 1 && u.length) u[u.length - 1] += x;
      else u.push(x)
    });
    return u.sort().join('|')
  }, n = q.t.length - q.tail, tl = q.t.slice(n).join(''), tailOk = t.slice(n)
    .join('') == tl, ok = tailOk && un(t.slice(0, n)) == un(q.t.slice(0, n)), same = t.join(' ') == q
    .t.join(' ');
  let m = '';
  if (!tailOk) m = 'In Japanese the verb (the predicate) always comes last. English says “I eat sushi” (subject, verb, object). Japanese says “I sushi eat”. Move ' + tl + ' to the end.';
  else if (t.some((x, i) => PT.includes(x) && x.length == 1 && (i == 0 || PT.includes(t[i - 1])))) m = 'A particle sticks right after the word it marks (寿司 を, never を 寿司). Check which word each particle belongs to.';
  else m = 'All the pieces are there, but a particle sits next to the wrong word. Check which word each は, が, を, に or で belongs to.';
  cxTile(q, t, ok);
  tick();
  if (ok) {
    S.xp += 15;
    S.pf = S.pf || {};
    S.pf[q.f] = (S.pf[q.f] || 0) + 1;
    save()
  }
  $('#fb').innerHTML = scFeedback(q, t, f, ok, same, m);
  if (ok && S.aa !== false) {
    const b0 = bq;
    setTimeout(() => {
      if (bq === b0 && $('nav .on') && $('nav .on').dataset.v == 'b') adv('b')
    }, 2400)
  }
}
