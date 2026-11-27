/* js/35-grammar-lessons.js
 * Purpose: Grammar lessons: N5 coverage check, N4 units, one page per grammar point with a short quiz.
 * Defines (11): LQ, lessonDone, lessonCovered, lessonCoverage, lessonRow, unitCard, lessons, ...
 * Classic script: shares one global scope with the other files, so load order (see index.html) matters.
 */
let LQ = null;
const lessonDone = id => !!((S.ls || {})[id] && S.ls[id].done);

// Is a grammar point of the checklist covered: every pattern exists and has practice sentences?
const lessonCovered = c => c.ids.every(i => FM.some(f => f.id == i) && ppCount(FM.find(f => f.id == i)) >= 1);

// How much of the N5 and N4 grammar the app covers, with the full list under a fold.
function lessonCoverage() {
  const part = l => GCK.filter(c => c.l == l),
    n5 = part('N5'),
    n4 = part('N4'),
    c5 = n5.filter(lessonCovered).length,
    c4 = n4.filter(lessonCovered).length,
    row = c => `<div class="stat"><span>${e(c.point)}</span><span class="mu">${lessonCovered(c)?'✓ covered':'missing'}</span></div>`;
  return `<div class="card"><b>Grammar coverage</b><p style="margin:6px 0">N5: ${c5} of ${n5.length} points covered${c5==n5.length?', complete':''}.<br>N4: ${c4} of ${n4.length} points covered, each with a lesson.</p>` + `<details><summary class="mu">Show the N5 points</summary>${n5.map(row).join('')}</details></div>`
}

const lessonRow = id => {
  const f = FM.find(x => x.id == id);
  return f ? `<div class="vr" onclick="lessonPage('${id}')" style="cursor:pointer"><span><b>${e(f.name)}</b>${S.hl?'':' <span class="lv">N'+f.l+'</span>'}</span>` + `<span class="pill ${lessonDone(id)?'s':''}">${lessonDone(id)?'✓ done':'start'}</span></div>` :
    ''
};
const unitCard = u => `<div class="card"><b>Unit ${u.n}: ${e(u.title)}</b> <span class="mu">${u.ids.filter(lessonDone).length} of ${u.ids.length} done</span>${u.ids.map(lessonRow).join('')}</div>`;
function lessons() {
  $('#m').innerHTML = '<h2 class="sh">Grammar lessons</h2>' + lessonCoverage() + `<p class="mu" style="text-align:left">N4 lessons. Each one shows how the pattern is built, when to use it and a short quiz.</p>` + LUN
    .map(unitCard).join('') + `<button class="sec" onclick="go('b')">Back to Build</button>`
}

// A lesson page: how it is built, when to use it, how it differs, examples, then the quiz.
function lessonPage(id) {
  const L = LES.find(x => x.id == id),
    f = FM.find(x => x.id == id);
  if (!L || !f) return;
  LQ = { id, i: 0, ok: 0, locked: false };
  $('#m').innerHTML = `<h2 class="sh">${e(f.name)}</h2><div class="card"><div class="blks">${blk(f)}</div><p><b>How it is built</b></p><ol style="margin:4px 0 8px;padding-left:20px">${L.build.map(x=>`<li>${e(x)}</li>`).join('')}</ol>` + `<p style="margin:6px 0"><b>When to use it</b><br>${e(L.use)}</p><p style="margin:6px 0"><b>Compare</b><br>${e(L.vs)}</p><p class="mu" style="text-align:left;margin:6px 0"><b>Common mistake</b> ${e(f.trap)}</p></div>` + `<div class="card"><b>Examples</b>${f.ex.map(x=>`<p style="margin:6px 0">${ej(x[0])}<br><span class="mu">${e(x[1])}</span></p>`).join('')}</div><div id="lq">${lessonQ()}</div>` + `<div class="card"><button class="sec" onclick="S.bm='tile';save();go('b')">Practise building sentences</button><button class="sec" onclick="typ()">Practise typing sentences</button><button class="sec" onclick="lessons()">All lessons</button></div>`
}

const lessonQ = () => {
  const L = LES.find(x => x.id == LQ.id),
    q = L.quiz[LQ.i];
  return `<div class="card"><div class="mu" style="margin:0">Check yourself, question ${LQ.i+1} of ${L.quiz.length}</div><p style="font-size:1.2rem;margin:8px 0">${ej(q.q)}</p>` + `<div id="lo">${q.o.map((o,j)=>`<button class="opt" onclick="lessonAns(${j})">${e(o)}</button>`).join('')}</div><div id="fb" role="status"></div></div>`
};
function lessonAns(j) {
  if (!LQ || LQ.locked) return;
  LQ.locked = true;
  const L = LES.find(x => x.id == LQ.id),
    q = L.quiz[LQ.i],
    ok = j == q.a;
  document.querySelectorAll('#lo button').forEach((b, i) => {
    if (i == q.a) b.classList.add('ok');
    else if (i == j) b.classList.add('bad')
  });
  if (ok) LQ.ok++;
  $('#fb').innerHTML = `<div class="card fb ${ok?'':'r'}"><b>${ok?'✓ Correct':'✗ Not quite'}</b>${ok?'':waCard(q.o[j],q.o[q.a],q.q)}<p>${e(q.y)}</p>` + `<button class="pri" onclick="lessonNext()">${LQ.i+1<L.quiz.length?'Next question':'Finish the lesson'}</button></div>`
}

// Next question, or the result: the lesson counts as done and the next lesson of the unit is offered.
function lessonNext() {
  const L = LES.find(x => x.id == LQ.id);
  if (LQ.i + 1 < L.quiz.length) {
    LQ.i++;
    LQ.locked = false;
    $('#lq').innerHTML = lessonQ();
    return
  }
  const ls = S.ls = S.ls || {},
    prev = ls[LQ.id] || { best: 0 },
    u = LUN.find(x => x.ids.includes(LQ.id)),
    nx = u && u.ids[u.ids.indexOf(LQ.id) + 1];
  ls[LQ.id] = { done: 1, best: Math.max(prev.best, LQ.ok) };
  save();
  $('#lq').innerHTML = `<div class="card fb"><b>Lesson complete: ${LQ.ok} of ${L.quiz.length} right</b>` + (LQ
    .ok < L.quiz.length ? '<p class="mu" style="text-align:left">Read the compare section again and try the practice below.</p>' :
    '') + (nx ? `<button class="pri" onclick="lessonPage('${nx}')">Next lesson</button>` : '') + `<button class="sec" onclick="lessons()">All lessons</button></div>`
}
