'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{loadApp}=require('../helpers/app-loader.helper.js');
test('casual speech screen and typed practice',async t=>{
 const app=await loadApp({seed:91}),txt=h=>h.replace(/<span class="kj"[^>]*>(.)<\/span>/g,'$1').replace(/<ruby>([^<]*)<rt>[^<]*<\/rt><\/ruby>/g,'$1').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').replace(/([^\x00-\x7f]) (?=[^\x00-\x7f])/g,'$1');
 const scr=c=>app.run(`(()=>{${c};return $('#m').innerHTML})()`),pr=(id,v)=>app.run(`(()=>{cpair=CAS.pairs.find(x=>x.f=='${id}');casual('t');$('#ci').value=${JSON.stringify(v)};casCheck();return $('#fb').innerHTML})()`);
 await t.test('should have 17 rules, 70 phrases and 40 or more polite-to-casual sentences',()=>{
  assert.ok(app.run(`CAS.rules.length`)>=17);assert.ok(app.run(`CAS.phrases.length`)>=70);assert.ok(app.run(`CAS.pairs.length`)>=40)});
 await t.test('should give every rule a note, an example and a casual form that differs from the polite one',()=>{
  assert.deepEqual([...app.run(`CAS.rules.filter(r=>!(r.title&&r.formal&&r.casual&&r.note&&r.ex.length>=1&&r.ex.every(x=>x[0]&&x[1]&&x[2]&&x[0]!=x[1]))).map(r=>r.id)`)],[])});
 await t.test('should show the rules, with their examples, on the rules tab',()=>{
  const h=scr(`casual('r')`);assert.match(h,/<h2 class="sh">Casual speech<\/h2>/);assert.equal((h.match(/class="card"/g)||[]).length,app.run(`CAS.rules.length`));assert.match(txt(h),/ではありません ?→ ?じゃない/);assert.match(txt(h),/一人で食べられます。 ?→ ?一人で食べれる。/)});
 await t.test('should list the phrases and filter them for work and for friends',()=>{
  const all=app.run(`(()=>{S.cpk='';casual('p');return $('#m').innerHTML})()`),w=app.run(`(()=>{casPk('office');return $('#m').innerHTML})()`),f=app.run(`(()=>{casPk('friends');return $('#m').innerHTML})()`);
  const n=h=>(h.match(/class="vr"/g)||[]).length;assert.ok(n(all)>=70);assert.equal(n(w)+n(f),n(all));assert.ok(n(w)>=10&&n(f)>=30);assert.match(txt(w),/お疲れ.*good work/);assert.match(txt(f),/わかんない.*I don't know/)});
 await t.test('should accept the casual sentence in romaji, hiragana and kanji, and refuse the polite one',()=>{
  assert.equal(app.run(`CAS.pairs.filter(q=>!casOk(q.c,q)||!casOk(q.r,q)||casOk(q.p,q)).length`),0);
  assert.equal(app.run(`casOk('ame ga furu kamo',CAS.pairs.find(x=>x.f=='kamo'))`),true);assert.equal(app.run(`casOk('雨が降るかも',CAS.pairs.find(x=>x.f=='kamo'))`),true);assert.equal(app.run(`casOk('',CAS.pairs.find(x=>x.f=='kamo'))`),false)});
 await t.test('should praise a right answer and name the rule behind it',()=>{
  const x=txt(pr('kamo','ame ga furu kamo'));assert.match(x,/✓ Casual and natural/);assert.match(x,/かもしれない ?→ ?かも/)});
 await t.test('should mark the differences of a wrong answer and explain it with the rule',()=>{
  const h=pr('nda','dooshite yasunda no desu ka'),x=txt(h);assert.match(x,/✗ Not quite/);assert.match(x,/You wrote/);assert.match(x,/Casual sentence どうして休んだの/);assert.match(x,/のです ?→ ?んだ/);assert.match(h,/<mark class="d">/);assert.match(h,/<mark class="i">/)});
 await t.test('should say when the answer is still the polite sentence',()=>{
  assert.match(txt(pr('janai','私は学生ではありません。')),/still the polite sentence/)});
 await t.test('should count answers and bring wrong ones back sooner',()=>{
  app.run(`S.cn=null;S.cmiss={};S.crec=[]`);pr('kamo','ame ga furu kamo');pr('nda','xx');
  assert.deepEqual(JSON.parse(app.run(`JSON.stringify(S.cn)`)),{n:2,ok:1});assert.equal(app.run(`S.cmiss['どうして休んだのですか。']`),1);
  const w=app.run(`(()=>{S.crec=[];S.cmiss={};S.cmiss['どうして休んだのですか。']=9;let k=0;for(let i=0;i<300;i++){S.crec=[];if(casPick().p=='どうして休んだのですか。')k++}return k})()`);assert.ok(w>60,w)});
 await t.test('should not count the same answer twice',()=>{
  app.run(`S.cn=null`);app.run(`(()=>{cpair=CAS.pairs[0];casual('t');$('#ci').value='x';casCheck();casCheck()})()`);assert.equal(app.run(`S.cn.n`),1)});
 await t.test('should be reached from the Build tab and the Progress screen',()=>{
  assert.match(app.run(`bshHead({l:5})`),/onclick="casual\(\)">Casual<\/a>/);assert.match(app.run(`progLinks()`),/onclick="casual\(\)">Casual speech/)});
 await t.test('should turn the new rules into questions where a verb can be changed, and keep the others for the reference screen',()=>{
  const k=app.run(`labItems().filter(x=>x.k=='r').map(x=>x.r.id)`);assert.ok(k.includes('teku')&&k.includes('ranuki')&&k.includes('shimau'));assert.ok(!k.includes('drop')&&!k.includes('ending'));
  assert.equal(app.run(`(()=>{const d=W().find(w=>w.w=='食べる');return CAS_FN.ranuki(d).c})()`),'食べれる');assert.equal(app.run(`(()=>{const d=W().find(w=>w.w=='持つ');return CAS_FN.teku(d).c})()`),'持ってく');
  assert.equal(app.run(`CAS_OK.ranuki(W().find(w=>w.w=='書く'))`),false)});
});
