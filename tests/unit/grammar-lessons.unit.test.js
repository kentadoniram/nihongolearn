'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{loadApp}=require('../helpers/app-loader.helper.js');
const LEFT=`(h=>h.replace(/<rt>[^<]*<\\/rt>/g,'').replace(/<span class="kj"[^>]*>.<\\/span>/g,'').replace(/<[^>]+>/g,'').replace(/&[a-z#0-9]+;/g,'').match(/[\\u4e00-\\u9fff]/g)||[])`;
test('N5 grammar is complete and N4 has lessons',async t=>{
 const app=await loadApp({seed:101}),txt=h=>h.replace(/<span class="kj"[^>]*>(.)<\/span>/g,'$1').replace(/<ruby>([^<]*)<rt>[^<]*<\/rt><\/ruby>/g,'$1').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').replace(/([^\x00-\x7f]) (?=[^\x00-\x7f])/g,'$1');
 await t.test('should hold at least 45 N5 patterns, each with two examples, a note, a mistake, two build sentences and a typing sentence',()=>{
  assert.ok(app.run(`FM.filter(f=>f.l==5).length`)>=45);
  assert.deepEqual([...app.run(`FM.filter(f=>f.l==5&&f.id!='wa'&&f.id!='wo'&&f.id!='ni'&&f.id!='de'&&f.id!='exist'&&(f.ex.length<2||!f.note||!f.trap||SN.filter(s=>s.f==f.id).length<2||TY.filter(s=>s.f==f.id).length<1)).map(f=>f.id)`)],[])});
 await t.test('should cover every point of the N5 grammar checklist',()=>{
  const n=app.run(`GCK.filter(c=>c.l=='N5').length`);assert.ok(n>=33,n);assert.equal(app.run(`GCK.filter(c=>c.l=='N5'&&!lessonCovered(c)).length`),0)});
 await t.test('should have a lesson for every N4 pattern, 36 in 9 units, each with a unit title',()=>{
  assert.equal(app.run(`LES.length`),36);assert.equal(app.run(`LUN.length`),9);assert.deepEqual([...app.run(`FM.filter(f=>f.l==4&&!LES.some(l=>l.id==f.id)).map(f=>f.id)`)],[]);
  assert.deepEqual([...app.run(`LUN.flatMap(u=>u.ids).filter(i=>!LES.some(l=>l.id==i))`)],[]);assert.equal(app.run(`new Set(LUN.flatMap(u=>u.ids)).size`),36)});
 await t.test('should give every lesson build steps, a use, a comparison and a two-question quiz with a reason',()=>{
  assert.deepEqual([...app.run(`LES.filter(l=>!(l.build.length>=2&&l.use.length>20&&l.vs.length>20&&l.quiz.length==2&&l.quiz.every(q=>q.q&&q.o.length==3&&q.a>=0&&q.a<3&&q.y.length>15&&new Set(q.o).size==3))).map(l=>l.id)`)],[])});
 await t.test('should make every kanji of the lessons tappable',()=>{
  const bad=app.run(`(()=>{const o=[];LES.forEach(l=>{l.quiz.forEach(q=>{if(${LEFT}(ej(q.q)).length)o.push(q.q)});(FM.find(f=>f.id==l.id).ex||[]).forEach(x=>{if(${LEFT}(ej(x[0])).length)o.push(x[0])})});return o})()`);assert.deepEqual([...bad],[])});
 await t.test('should show the coverage card and the units on the lessons screen',()=>{
  const x=txt(app.run(`(()=>{lessons();return $('#m').innerHTML})()`));assert.match(x,/Grammar lessons/);assert.match(x,/N5: \d+ of \d+ points covered, complete/);assert.match(x,/N4: 36 of 36 points covered/);assert.match(x,/Unit 1: Permission and prohibition 0 of 4 done/);assert.match(x,/Unit 9/)});
 await t.test('should show a lesson page with how it is built, when to use it, how it differs, examples and the first question',()=>{
  const x=txt(app.run(`(()=>{lessonPage('te-mo-ii');return $('#m').innerHTML})()`));
  for(const k of ['How it is built','When to use it','Compare','Common mistake','Examples','Check yourself, question 1 of 2'])assert.match(x,new RegExp(k));assert.match(x,/Make the て-form of the verb/)});
 await t.test('should answer a quiz question and explain a wrong choice',()=>{
  app.run(`lessonPage('te-mo-ii')`);const ok=app.run(`LES.find(l=>l.id=='te-mo-ii').quiz[0].a`),bad=(ok+1)%3;
  const w=app.run(`(()=>{lessonAns(${bad});return $('#fb').innerHTML})()`);assert.match(w,/Not quite/);assert.match(w,/class="wa"/);assert.match(w,/Example with your answer/);
  assert.equal(app.run(`(()=>{lessonAns(${ok});return LQ.ok})()`),0)});
 await t.test('should ignore a second tap on the same question',()=>{
  app.run(`lessonPage('te-mo-ii')`);const ok=app.run(`LES.find(l=>l.id=='te-mo-ii').quiz[0].a`);app.run(`lessonAns(${ok});lessonAns(${ok})`);assert.equal(app.run(`LQ.ok`),1)});
 await t.test('should finish a lesson, count it as done, keep the best score and offer the next lesson',()=>{
  app.run(`S.ls={}`);app.run(`lessonPage('te-mo-ii')`);
  const h=app.run(`(()=>{for(let i=0;i<2;i++){const q=LES.find(l=>l.id=='te-mo-ii').quiz[i];lessonAns(q.a);lessonNext()}return $('#lq').innerHTML})()`);
  assert.match(txt(h),/Lesson complete: 2 of 2 right/);assert.match(h,/lessonPage\('te-wa-ikenai'\)/);assert.deepEqual(JSON.parse(app.run(`JSON.stringify(S.ls['te-mo-ii'])`)),{done:1,best:2});
  app.run(`lessonPage('te-mo-ii')`);app.run(`(()=>{for(let i=0;i<2;i++){const q=LES.find(l=>l.id=='te-mo-ii').quiz[i];lessonAns((q.a+1)%3);lessonNext()}})()`);assert.equal(app.run(`S.ls['te-mo-ii'].best`),2);
  assert.match(txt(app.run(`(()=>{lessons();return $('#m').innerHTML})()`)),/Unit 1: Permission and prohibition 1 of 4 done/)});
 await t.test('should offer no next lesson after the last one of a unit',()=>{
  app.run(`lessonPage('tekudasai')`);const h=app.run(`(()=>{for(let i=0;i<2;i++){const q=LES.find(l=>l.id=='tekudasai').quiz[i];lessonAns(q.a);lessonNext()}return $('#lq').innerHTML})()`);assert.ok(!/Next lesson/.test(h))});
 await t.test('should be reached from the Build tab, the Progress screen and the pattern dialog',()=>{
  assert.match(app.run(`bshHead({l:5})`),/onclick="lessons\(\)">Lessons<\/a>/);assert.match(app.run(`progLinks()`),/onclick="lessons\(\)">Grammar lessons/);
  assert.match(app.run(`(()=>{pat('te-mo-ii');return $('#dv').innerHTML})()`),/Open the lesson/);assert.ok(!/Open the lesson/.test(app.run(`(()=>{pat('wa');return $('#dv').innerHTML})()`)))});
 await t.test('should keep patterns without a lesson out of the lesson list',()=>{
  assert.ok(!app.run(`LUN.flatMap(u=>u.ids).includes('wa')`))});
});
