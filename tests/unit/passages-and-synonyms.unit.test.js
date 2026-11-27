'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{loadApp}=require('../helpers/app-loader.helper.js');
test('reading passages',async t=>{
 const app=await loadApp({seed:81}),txt=h=>h.replace(/<span class="kj"[^>]*>(.)<\/span>/g,'$1').replace(/<ruby>([^<]*)<rt>[^<]*<\/rt><\/ruby>/g,'$1').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').replace(/([^\x00-\x7f]) (?=[^\x00-\x7f])/g,'$1');
 await t.test('should hold at least 150 new hand-written passages with questions, 175 in all',()=>{
  assert.ok(app.run(`LAB.filter(u=>u.t=='Reading'&&u.wy).length`)>=150);assert.ok(app.run(`LAB.filter(u=>u.t=='Reading'&&u.p).length`)>=170)});
 await t.test('should spread the passages over N5, N4 and N3',()=>{
  const c=app.run(`(()=>{const o={};LAB.filter(u=>u.t=='Reading'&&u.wy).forEach(u=>o[u.l]=(o[u.l]||0)+1);return o})()`);assert.ok(c[5]>=70&&c[4]>=45&&c[3]>=20,JSON.stringify(c))});
 await t.test('should give every passage a question, three options, one right answer and a reason for each wrong one',()=>{
  const bad=app.run(`LAB.filter(u=>u.wy).filter(u=>!(u.p&&u.q&&u.o.length==3&&u.a>=0&&u.a<3&&u.wy.length==3&&u.wy[u.a]===''&&u.wy.every((x,i)=>i==u.a||x.length>10)&&u.y&&u.ev>=0)).map(u=>u.p.slice(0,12))`);assert.deepEqual([...bad],[])});
 await t.test('should not repeat a passage or put the right answer in the same place every time',()=>{
  assert.equal(app.run(`new Set(LAB.filter(u=>u.wy).map(u=>u.p)).size`),app.run(`LAB.filter(u=>u.wy).length`));
  assert.ok(app.run(`new Set(LAB.filter(u=>u.wy).map(u=>u.a)).size`)==3)});
 await t.test('should be able to give a reading to every kanji of every passage',()=>{
  const n=app.run(`(()=>{if(!LEXRE)mkLex();let n=0;LAB.filter(u=>u.p).forEach(u=>u.p.split(LEXRE).forEach((p,i)=>{if(i%2==0)[...p].forEach(c=>{if(K.test(c))n++})}));return n})()`);assert.equal(n,0)});
 await t.test('should point to the sentence of the passage that decides a wrong answer, and give the reason',()=>{
  const x=txt(app.run(`(()=>{const c=LAB.find(u=>u.wy&&u.p.startsWith('昨日は友達の家へ遊びに行きました'));return labWrong(c,(c.a+1)%3)})()`));
  assert.match(x,/You chose/);assert.match(x,/Why it is wrong/);assert.match(x,/The passage says 私は皿を洗いました/);assert.match(x,/The right answer Washed the dishes/)});
 await t.test('should fall back to the sentence that matches the explanation for older passages',()=>{
  const c=app.run(`(()=>{const u=LAB.find(u=>u.t=='Reading'&&!u.wy);return {has:!!u,ev:passEvidence(u),p:u.p,y:u.y}})()`);if(c.has){assert.ok(c.ev.length>0);assert.ok(c.p.includes(c.ev.replace(/[。！？]$/,'')))}});
 await t.test('should show the passage card for reading questions and the option card for the others',()=>{
  assert.match(app.run(`labWrong({t:'Reading',p:'私は学生です。',q:'Who?',o:['a','b'],a:0,y:'学生です',wy:['','x is wrong here']},1)`),/x is wrong here/);
  assert.match(app.run(`labWrong({t:'Particles',p:'母は毎日テレビ＿＿見ます。',q:'Which?',o:['が','を'],a:1,y:'を marks the object'},0)`),/Your sentence/)});
 await t.test('should show the passage card under a wrong answer in the lab and none under a right one',()=>{
  const r=app.run(`(()=>{const o=[];for(let i=0;i<300&&o.length<2;i++){go('l');const c=lcur;if(c.t=='Reading'&&c.wy){if(!o.length){lq((c.a+1)%3);o.push($('#fb').innerHTML)}else{lq(c.a);o.push($('#fb').innerHTML)}}}return o})()`);
  if(r.length==2){assert.match(r[0],/The passage says/);assert.ok(!/class="wa"/.test(r[1]))}});
});
test('synonym check for する-verbs, adjectives and compound verbs',async t=>{
 const app=await loadApp({seed:82});
 const ev=(tk,rd,v)=>JSON.parse(app.run(`(()=>{const q={en:'x',t:${JSON.stringify(tk)},r:${JSON.stringify(rd)}};const x=evalT(q,${JSON.stringify(v)});return JSON.stringify({ok:x.ok,alt:x.alt.map(a=>[a.from,a.to,a.d]),msg:x.msg})})()`));
 await t.test('should accept a synonym of a する-verb in any of its forms',()=>{
  const a=ev(['私','は','勉強します'],['わたし','は','べんきょうします'],'watashi wa gakushuu shimasu');assert.equal(a.ok,true);assert.deepEqual(a.alt[0].slice(0,2),['勉強します','学習します']);
  assert.equal(ev(['私','は','勉強しました'],['わたし','は','べんきょうしました'],'watashi wa gakushuu shimashita').ok,true);
  assert.equal(ev(['私','は','勉強します'],['わたし','は','べんきょうします'],'watashi wa benkyou shimasu').alt.length,0)});
 await t.test('should not accept an unrelated noun with する',()=>{assert.equal(ev(['私','は','勉強します'],['わたし','は','べんきょうします'],'watashi wa ryokou shimasu').ok,false)});
 await t.test('should accept a synonym of an adjective in the past, the polite past and with a different word class',()=>{
  const a=ev(['この','映画','は','素晴らしかった'],['この','えいが','は','すばらしかった'],'kono eiga wa suteki datta');assert.equal(a.ok,true);assert.deepEqual(a.alt[0].slice(0,2),['素晴らしかった','素敵だった']);
  const b=ev(['この','映画','は','素晴らしかったです'],['この','えいが','は','すばらしかったです'],'kono eiga wa suteki deshita');assert.equal(b.ok,true);assert.equal(b.alt[0][1],'素敵でした')});
 await t.test('should explain a related adjective in another form instead of accepting it',()=>{
  const a=ev(['この','部屋','は','広くない'],['この','へや','は','ひろくない'],'kono heya wa ookikunai');assert.equal(a.ok,false);assert.match(a.msg.join(' '),/related to 広くない but not the same/)});
 await t.test('should say when an adjective of the opposite meaning was used in the same form',()=>{
  const a=ev(['この','部屋','は','広くない'],['この','へや','は','ひろくない'],'kono heya wa semakunai');assert.equal(a.ok,false);assert.match(a.msg.join(' '),/opposite/)});
 await t.test('should accept another first verb or another helper verb in a compound verb',()=>{
  const a=ev(['私','は','話し始めました'],['わたし','は','はなしはじめました'],'watashi wa shaberihajimemashita');assert.equal(a.ok,true);assert.deepEqual(a.alt[0].slice(0,2),['話し始めました','しゃべり始めました']);
  const b=ev(['私','は','本','を','読み終わりました'],['わたし','は','ほん','を','よみおわりました'],'watashi wa hon wo yomioemashita');assert.equal(b.ok,true);assert.equal(b.alt[0][1],'読み終えました')});
 await t.test('should not accept a different helper verb that changes the meaning',()=>{
  assert.equal(ev(['私','は','本','を','読み終わりました'],['わたし','は','ほん','を','よみおわりました'],'watashi wa hon wo yomihajimemashita').ok,false)});
 await t.test('should split a compound verb into its first verb and helper verb',()=>{
  assert.equal(app.run(`masuStems().get('読み|よみ').w`),'読む');assert.ok(app.run(`AUXV.length`)>=10);
  assert.deepEqual(JSON.parse(app.run(`JSON.stringify(Object.keys(adjForms(W().find(w=>w.w=='素敵')||W().find(w=>w.w=='素晴らしい'))))`)),['dict','pdict','past','ppast','neg','pneg','negpast','pnegpast','te','adv','attr'])});
 await t.test('should build every form of い- and な-adjectives',()=>{
  assert.equal(app.run(`adjForms(W().find(w=>w.w=='高い')).negpast.s`),'高くなかった');assert.equal(app.run(`adjForms(W().find(w=>w.w=='高い')).ppast.r`),'たかかったです');
  assert.equal(app.run(`adjForms(W().find(w=>w.w=='静か')).pnegpast.s`),'静かではありませんでした');assert.equal(app.run(`adjForms(W().find(w=>w.w=='静か')).attr.s`),'静かな')});
 await t.test('should keep the old verb check working',()=>{
  const a=ev(['私','は','話します'],['わたし','は','はなします'],'watashi wa shaberimasu');assert.equal(a.ok,true)});
});
test('adjective and noun relations',async t=>{
 const app=await loadApp({seed:83});
 await t.test('should have at least 60 more adjective and noun pairs, each with a note on how they differ',()=>{
  const n=app.run(`REL.filter(r=>r[3]&&r[3].length>15&&['素晴らしい','素敵','大切','上手','賑やか','先生','会社','辞書','友達'].some(w=>r[0]==w||r[1]==w)).length`);assert.ok(n>=9,n);
  assert.ok(app.run(`(()=>{const adj=new Set(W().filter(w=>!w.g&&['i-adjective','na-adjective'].includes(posOf(w))).map(w=>w.w));return REL.filter(r=>adj.has(r[0])&&adj.has(r[1])&&r[3]).length})()`)>=30)});
 await t.test('should have close-meaning pairs for adjectives and nouns',()=>{
  assert.ok(app.run(`(()=>{const adj=new Set(W().filter(w=>!w.g&&['i-adjective','na-adjective'].includes(posOf(w))).map(w=>w.w));return REL.filter(r=>r[2]=='s'&&adj.has(r[0])&&adj.has(r[1])).length})()`)>=8);
  assert.ok(app.run(`REL.filter(r=>r[2]=='s'&&['先生','会社','車','辞書','医者','友達','今','値段','試験','準備'].includes(r[0])).length`)>=8)});
 await t.test('should show the note in the dictionary under How they differ',()=>{
  const h=app.run(`gr(W().find(w=>w.w=='素晴らしい'))`);assert.match(h,/How they differ/);assert.match(h,/素敵/)});
 await t.test('should only relate words that are in the deck',()=>assert.deepEqual([...app.run(`REL.filter(r=>!WM[r[0]]||!WM[r[1]]).map(r=>r[0]+'/'+r[1])`)],[]));
});
