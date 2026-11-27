/* js/34-casual-screen.js
 * Purpose: Casual speech screen: rules, phrases and typed practice from polite to casual.
 * Defines (15): CAS_TABS, cpair, casChips, casRule, casRules, casPhrase, casPhrases, casPick, ...
 * Classic script: shares one global scope with the other files, so load order (see index.html) matters.
 */
const CAS_TABS = [['r', 'Rules'], ['p', 'Phrases'], ['t', 'Practice']],
  CAS_PK = [['', 'All'], ['office', 'At work'], ['friends', 'With friends']],
  CASP = /[。、！？?!.,\s]/g;
let cpair = null,
  cdone = false;
const casChips = (list, cur, fn) => `<div class="chips">${list.map(([k,t])=>`<a class="${cur==k?'on':''}" onclick="${fn}('${k}')">${t}</a>`).join('')}</div>`;

// One rule: the polite and the casual form, a note, and two examples that can be tapped.
const casRule = r => `<div class="card"><b>${e(r.title)}</b><p class="mu" style="text-align:left;margin:4px 0">${ej(r.formal)} → ${ej(r.casual)}</p>` + `<p style="margin:6px 0">${e(r.note)}</p>${r.ex.map(x=>`<div class="mu" style="text-align:left;margin:4px 0">${ej(x[0])} → <b>${ej(x[1])}</b> (${e(x[2])})</div>`).join('')}</div>`;
const casRules = () => CAS.rules.map(casRule).join('');

// One phrase: the casual way, the polite way, what it means and when to use it.
const casPhrase = p => `<div class="vr"><span><b>${ej(p.c)}</b> <span class="mu">(${e(p.m)})</span><br><span class="mu">Polite: ${ej(p.p)}</span><br><span class="mu">${e(p.n||'')}</span></span></div>`;
const casPhrases = () => {
  const k = S.cpk || '',
    L = CAS.phrases.filter(p => !k || (p.k || 'office') == k);
  return casChips(CAS_PK, k, 'casPk') + `<p class="mu" style="text-align:left">${L.length} phrases. Tap a kanji for its reading.</p><div class="card">${L.map(casPhrase).join('')}</div>`
};

// Next sentence to practise: not one of the last few, and one you got wrong comes back sooner.
function casPick() {
  const rc = S.crec = S.crec || [],
    miss = S.cmiss = S.cmiss || {},
    A = CAS.pairs.filter(x => !rc.includes(x.p)),
    P = A.length ? A : CAS.pairs;
  let r = Math.random() * P.reduce((a, x) => a + 1 + (miss[x.p] || 0) * 2, 0),
    q = P[P.length - 1];
  for (const x of P) {
    r -= 1 + (miss[x.p] || 0) * 2;
    if (r <= 0) {
      q = x;
      break
    }
  }
  rc.push(q.p);
  if (rc.length > 8) rc.shift();
  return q
}

const casPractice = () => {
  cdone = false;
  const q = cpair || (cpair = casPick());
  return `<div class="card q-tr"><div class="mu" style="margin:0">Say it casually, as you would to a friend</div><div class="mean">${e(q.en)}</div>` + `<p style="font-size:1.15rem;margin:6px 0">Polite: ${ej(q.p)}</p><input id="ci" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="romaji, hiragana or kanji" aria-label="the casual sentence">` + `<button class="pri" onclick="casCheck()">Check</button><button class="skip" onclick="casNext()">Skip</button></div><div id="fb" role="status"></div>` + `<p class="mu" style="text-align:center">${S.cn?S.cn.ok+' of '+S.cn.n+' right so far':''}</p>`
};

// Is the answer the casual sentence? Romaji, hiragana and the kanji sentence all count; punctuation and spaces do not.
function casOk(v, q) {
  const raw = String(v || '').replace(CASP, ''),
    kv = hira(toKana(raw.toLowerCase()));
  return !!raw && (nkana(kv) == nkana(q.r) || raw == q.c.replace(CASP, ''))
}

// Feedback: your answer next to the casual sentence with the differences marked, and the rule behind it.
function casFeedback(q, v, ok) {
  const raw = String(v || '').trim(),
    kj = K.test(raw),
    kv = [...(kj ? raw : hira(toKana(raw.toLowerCase()))).replace(CASP, '')],
    kc = [...(kj ? q.c : hira(q.r)).replace(CASP, '')],
    d = diffTok(kv, kc),
    r = CAS.rules.find(x => x.id == q.f) || CAS_FN[q.f] && null,
    same = raw.replace(CASP, '') == q.p.replace(CASP, '');
  return `<div class="card fb ${ok?'':'r'}"><b>${ok?'✓ Casual and natural':'✗ Not quite'}</b>` + (ok ?
    '' : `<div class="wa"><div><b>You wrote</b> ${e(raw||'nothing')} <span class="mu">${revMark(kv,d.a,'d')}</span></div><div><b>Casual sentence</b> ${ej(q.c)} <span class="mu">${revMark(kc,d.b,'i')}</span></div>` + `<div><b>Why it is wrong</b> ${same?'That is still the polite sentence. ':''}${r?e(r.title)+': '+e(r.note):'Compare the letters marked above with the casual sentence.'}</div></div>`) + (ok ?
    `<p>${ej(q.c)} (${e(q.en)})</p>` : '') + (r && ok ? `<p class="mu" style="text-align:left">${e(r.title)}: ${e(r.note)}</p>` :
    '') + `<button class="pri" onclick="casNext()">Next</button></div>`
}

function casCheck() {
  const q = cpair,
    v = $('#ci').value;
  if (!q || cdone) return;
  const ok = casOk(v, q),
    cn = S.cn = S.cn || { n: 0, ok: 0 },
    miss = S.cmiss = S.cmiss || {};
  cdone = true;
  cn.n++;
  if (ok) {
    cn.ok++;
    if (miss[q.p]) miss[q.p]--
  } else miss[q.p] = (miss[q.p] || 0) + 1;
  $('#fb').innerHTML = casFeedback(q, v, ok);
  save()
}

function casNext() {
  cpair = null;
  casual('t')
}

const casPk = k => {
  S.cpk = k;
  casual('p')
};
function casual(tab) {
  const t = S.ct = tab || S.ct || 'r',
    body = t == 'r' ? casRules() : t == 'p' ? casPhrases() : casPractice();
  $('#m').innerHTML = `<h2 class="sh">Casual speech</h2>${casChips(CAS_TABS,t,'casual')}` + body + `<button class="sec" onclick="go('b')">Back to Build</button>`;
  if (t == 't') {
    const i = $('#ci');
    if (i) {
      i.focus();
      i.onkeydown = ev => {
        if (ev.key == 'Enter') casCheck()
      }
    }
  }
}
