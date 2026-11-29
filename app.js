/* ===== Study Notebook app: hash router + views (home, unit, topic, practice, saved, about) ===== */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s);
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const U=window.DATA.units, M=window.META;
const T=U.flatMap(u=>u.topics.map(t=>Object.assign({},t,{u:u})));   // flat topic list
let done=load('done',{}), bm=load('bm',{}), mist=load('mist',[]), stats=load('stats',{best:0}), last=load('last',null);
const view=$('#view');
const unit=id=>U.find(u=>u.id===id), topic=id=>T.find(t=>t.id===id);
const pct=a=>a.length?Math.round(a.filter(t=>done[t.id]).length/a.length*100):0;
const wrap=h=>h.replace(/<table/g,'<div class="scroll"><table').replace(/<\/table>/g,'</table></div>');
const plain=h=>h.replace(/<[^>]+>/g,' ').replace(/&[a-z]+;/g,' ').replace(/\s+/g,' ');
T.forEach(t=>t.text=(t.title+' '+plain(t.html)).toLowerCase());

/* ---- theme ---- */
const root=document.documentElement; root.dataset.theme=load('theme','light');
$('#theme').onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';save('theme',root.dataset.theme)};
$('#brand').textContent=M.subject;

/* ---- sidebar ---- */
function nav(r,a){
  let h=`<a href="#/home" class="${r==='home'?'on':''}">🏠 Home</a>`;
  U.forEach(u=>{
    h+=`<div class="grp" style="color:${u.color}">${u.title}</div><a href="#/unit/${u.id}" class="${r==='unit'&&a===u.id?'on':''}">Unit overview</a>`;
    if((r==='unit'&&a===u.id)||(r==='topic'&&topic(a)&&topic(a).u.id===u.id))
      h+='<div class="sub">'+u.topics.map(t=>`<a href="#/topic/${t.id}" class="${a===t.id?'on':''} ${done[t.id]?'ok':''}">${t.title}</a>`).join('')+'</div>';
  });
  h+=`<div class="grp">Tools</div><a href="#/practice" class="${r==='practice'?'on':''}">🎮 Practice zone</a><a href="#/saved" class="${r==='saved'?'on':''}">★ Saved topics</a><a href="#/about" class="${r==='about'?'on':''}">ℹ️ About</a>`;
  $('#nav').innerHTML=h;
}
function progress(){$('#barfill').style.width=pct(T)+'%'}
$('#menu').onclick=()=>document.body.classList.toggle('open');
$('#scrim').onclick=()=>document.body.classList.remove('open');

/* ---- views ---- */
const topicRow=t=>`<a class="tl" style="--c:${t.u.color}" href="#/topic/${t.id}"><span>${t.title}</span>${bm[t.id]?'★':''}${done[t.id]?'<b style="color:#2e8b57">✓</b>':''}</a>`;
const qb=u=>u.qbank.map(q=>`<details><summary><span class="mk">${q.marks} marks</span>${q.q}</summary>${wrap(q.a)}</details>`).join('');
const pageBox=t=>`<article class="page" id="${t.id}"><h3>${t.title}</h3>${wrap(t.html)}</article>`;

function home(){
  const c=last&&topic(last);
  return `<section class="hero"><h1>${M.title}</h1><p>${M.college} · ${M.code} · ${M.sem}<br>Revision notes, exam-ready answers and practice games for Units 3, 4 and 5.</p>
  ${c?`<a class="btn" href="#/topic/${c.id}">▶ Continue: ${c.title}</a>`:`<a class="btn" href="#/unit/${U[0].id}">Start reading</a>`}<a class="btn alt" href="#/practice">Practice now</a></section>
  <h2 class="sec">Your units</h2><div class="grid">`+U.map(u=>`<a class="card" style="--c:${u.color}" href="#/unit/${u.id}"><small>${u.topics.length} topics · ${u.qbank.length} exam answers</small><h3>${u.title}</h3><div class="meter"><i style="width:${pct(u.topics)}%"></i></div><small>${pct(u.topics)}% complete</small></a>`).join('')+`</div>
  <h2 class="sec">Quick access</h2><div class="grid"><a class="card" href="#/practice"><h3>🎮 Practice zone</h3><small>Flashcards and a timed quiz</small></a><a class="card" href="#/saved"><h3>★ Saved topics</h3><small>${Object.values(bm).filter(Boolean).length} bookmarked</small></a><a class="card" href="#/about"><h3>ℹ️ About</h3><small>How to use this notebook</small></a></div>`;
}
function unitView(id,all){
  const u=unit(id); if(!u) return notFound();
  return `<p class="crumb"><a href="#/home">Home</a> › ${u.title}</p><div class="head" style="--accent:${u.color}"><h1 style="color:${u.color}">${u.title}</h1><button class="btn2 noprint" onclick="window.print()">🖨 Print</button><a class="chip ${all?'on':''}" href="#/unit/${id}${all?'':'/all'}">${all?'Show topic list':'Read full unit'}</a></div>
  <div class="meter" style="--c:${u.color}"><i style="width:${pct(u.topics)}%"></i></div>
  ${all?u.topics.map(pageBox).join(''):'<h2 class="sec">Topics</h2>'+u.topics.map(t=>topicRow(Object.assign({},t,{u:u}))).join('')}
  <h2 class="sec">⚡ Quick revision</h2><div class="page">${wrap(u.quick)}</div><h2 class="sec">Question bank answers</h2>${qb(u)}`;
}
function topicView(id){
  const t=topic(id); if(!t) return notFound(); last=id; save('last',id);
  const i=T.indexOf(t),p=T[i-1],n=T[i+1];
  return `<div style="--accent:${t.u.color}"><p class="crumb"><a href="#/home">Home</a> › <a href="#/unit/${t.u.id}">${t.u.title}</a></p>
  <div class="head"><h1>${t.title}</h1><button class="chip ${bm[id]?'on':''}" data-a="bm" data-id="${id}">${bm[id]?'★ Saved':'☆ Save'}</button><button class="chip ${done[id]?'on':''}" data-a="done" data-id="${id}">${done[id]?'✓ Done':'Mark done'}</button></div>
  <article class="page">${wrap(t.html)}</article>
  <div class="row noprint">${p?`<a class="btn2" href="#/topic/${p.id}">← ${p.title}</a>`:'<span></span>'}${n?`<a class="btn2 p" href="#/topic/${n.id}">${n.title} →</a>`:`<a class="btn2 p" href="#/unit/${t.u.id}">Unit summary →</a>`}</div></div>`;
}
function saved(){
  const l=T.filter(t=>bm[t.id]);
  return `<div class="head"><h1>★ Saved topics</h1></div>`+(l.length?l.map(topicRow).join(''):'<p>Nothing saved yet. Open a topic and tap <b>☆ Save</b> to collect it here.</p>');
}
function about(){
  return `<div class="head"><h1>About this notebook</h1></div><div class="page"><p>A static revision site for <b>${M.subject}</b> (${M.code}, ${M.sem}) at ${M.college}. Notes follow your lecture slides unit by unit, expanded into exam-ready explanations with diagrams, tables and model answers to the CIE-2 question bank.</p>
  <h4>How to use</h4><ul><li>Read a unit, tick <b>Mark done</b> and watch the progress bar fill.</li><li>Press <kbd>Ctrl</kbd>+<kbd>K</kbd> or <kbd>/</kbd> to search every topic.</li><li>Save topics with ☆ and find them under Saved.</li><li>Open <b>Read full unit</b> then Print / Save as PDF for offline notes.</li><li>Use the Practice zone for flashcards and the timed quiz. Wrong answers are saved for review.</li></ul>
  <h4>Coverage</h4><ul>${U.map(u=>`<li>${u.title}: ${u.topics.length} topics, ${u.qbank.length} question-bank answers, ${u.cards.length} flashcards, ${u.mcq.length} quiz questions</li>`).join('')}</ul>
  <div class="note warn">Some model answers (marked with a "Note" box) are written from general knowledge where the slides had no code. Cross-check them with your textbook.</div>
  <h4>Edit it</h4><p>Change your details in <code>data/meta.js</code>. Notes live in <code>data/unit3.js</code>, <code>unit4.js</code> and <code>unit5.js</code>.</p></div>`;
}
function notFound(){return '<div class="head"><h1>Page not found</h1></div><a class="btn2 p" href="#/home">Go home</a>'}

/* ---- practice zone ---- */
let pf='all',tab='cards',cards=[],ci=0,qset,qi,score,streak,timer,left;
const poolC=()=>U.filter(u=>pf==='all'||u.id===pf).flatMap(u=>u.cards);
const poolQ=()=>U.filter(u=>pf==='all'||u.id===pf).flatMap(u=>u.mcq);
function practice(){
  return `<div class="head"><h1>🎮 Practice zone</h1></div><div class="noprint"><span class="chip ${pf==='all'?'on':''}" data-a="pf" data-id="all">All units</span> `+U.map(u=>`<span class="chip ${pf===u.id?'on':''}" data-a="pf" data-id="${u.id}">${u.title.split(' · ')[0]}</span>`).join(' ')+`</div>
  <div style="margin:1rem 0"><button class="btn2 ${tab==='cards'?'p':''}" data-a="tab" data-id="cards">Flashcards</button> <button class="btn2 ${tab==='quiz'?'p':''}" data-a="tab" data-id="quiz">Timed quiz</button></div><div id="pz"></div>`;
}
function drawCards(){
  const z=$('#pz'); if(!cards.length){cards=poolC().slice();ci=0}
  z.innerHTML=`<small>Card ${ci+1} of ${cards.length} · tap to flip</small><div class="fc" id="fc"><div class="front">${cards[ci][0]}</div><div class="back">${cards[ci][1]}</div></div><button class="btn2" data-a="prev">← Prev</button> <button class="btn2 p" data-a="next">Next →</button> <button class="btn2" data-a="shuf">Shuffle</button>`;
  $('#fc').onclick=e=>e.currentTarget.classList.toggle('flip');
}
function drawQuizStart(){
  $('#pz').innerHTML=`<div class="page"><p>${poolQ().length} questions · 20 seconds each · best score ${stats.best}%</p><button class="btn2 p" data-a="qstart">Start quiz</button> <button class="btn2" data-a="qmist">Review my mistakes (${mist.length})</button></div>`;
}
function ask(){
  clearInterval(timer); if(qi>=qset.length) return finish();
  const q=qset[qi]; left=20;
  $('#pz').innerHTML=`<div class="page"><p><b>Q${qi+1}/${qset.length}</b> · ⏱ <span id="tm">${left}</span>s · Score ${score} · 🔥 ${streak}</p><p>${q.q}</p>`+q.o.map((o,i)=>`<button class="opt" data-a="pick" data-id="${i}">${o}</button>`).join('')+'<div id="ex"></div></div>';
  timer=setInterval(()=>{left--;const e=$('#tm');if(e)e.textContent=left;if(left<=0)pick(-1)},1000);
}
function pick(i){
  clearInterval(timer); const q=qset[qi], ok=i===q.a;
  document.querySelectorAll('.opt').forEach((b,j)=>{b.disabled=true;if(j===q.a)b.classList.add('ok');else if(j===i)b.classList.add('bad')});
  if(ok){score++;streak++}else{streak=0;if(!mist.some(m=>m.q===q.q)){mist.push(q);save('mist',mist)}}
  $('#ex').innerHTML=`<p>${ok?'✅ Correct.':(i<0?'⏰ Time up.':'❌ Not quite.')} ${q.e}</p><button class="btn2 p" data-a="nx">Next</button>`;
}
function finish(){
  const p=Math.round(score/qset.length*100); stats.best=Math.max(stats.best,p); save('stats',stats);
  $('#pz').innerHTML=`<div class="page"><h3>Score ${score}/${qset.length} (${p}%)</h3><p>${p===100?'🏆 Perfect':p>=70?'🥈 Solid work':'📚 Keep revising'} · best ${stats.best}%</p><button class="btn2 p" data-a="qstart">Play again</button> <button class="btn2" data-a="qmist">Review my mistakes (${mist.length})</button></div>`;
}
const start=set=>{qset=set.slice().sort(()=>Math.random()-.5);qi=0;score=0;streak=0;ask()};
function drawPractice(){ tab==='cards'?drawCards():drawQuizStart() }

/* ---- one delegated click handler for every data-a action ---- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]'); if(!b) return; const a=b.dataset.a,id=b.dataset.id;
  if(a==='bm'){bm[id]=!bm[id];save('bm',bm);render(true)}
  else if(a==='done'){done[id]=!done[id];save('done',done);render(true)}
  else if(a==='pf'){pf=id;cards=[];render(true)}
  else if(a==='tab'){tab=id;clearInterval(timer);render(true)}
  else if(a==='prev'){ci=(ci+cards.length-1)%cards.length;drawCards()}
  else if(a==='next'){ci=(ci+1)%cards.length;drawCards()}
  else if(a==='shuf'){cards.sort(()=>Math.random()-.5);ci=0;drawCards()}
  else if(a==='qstart') start(poolQ());
  else if(a==='qmist'){mist.length?start(mist):alert('No mistakes saved yet.')}
  else if(a==='pick') pick(+id);
  else if(a==='nx'){qi++;ask()}
});

/* ---- router ---- */
function render(keepScroll){
  clearInterval(timer);
  const [r,a,b]=(location.hash.replace(/^#\/?/,'')||'home').split('/');
  let h; const route=r==='topic'?'unit':r;
  if(r==='home') h=home(); else if(r==='unit') h=unitView(a,b==='all'); else if(r==='topic') h=topicView(a);
  else if(r==='practice') h=practice(); else if(r==='saved') h=saved(); else if(r==='about') h=about(); else h=notFound();
  view.innerHTML='<div class="in">'+h+'</div>';
  if(r==='practice') drawPractice();
  nav(r,a); progress(); document.body.classList.remove('open');
  document.querySelectorAll('.tabbar a').forEach(x=>x.classList.toggle('on',x.dataset.r===route));
  document.title=M.title;
  if(!keepScroll) window.scrollTo(0,0);
}
window.addEventListener('hashchange',()=>render(false));   // new page: scroll to top

/* ---- search (Ctrl+K or /) ---- */
const sm=$('#sm'),sq=$('#sq'),sr=$('#sr');
function openSearch(){sm.showModal();sq.value='';results('');sq.focus()}
function results(q){
  q=q.trim().toLowerCase(); const l=(q?T.filter(t=>t.text.includes(q)):T).slice(0,12);
  sr.innerHTML=l.length?l.map(t=>`<li><a href="#/topic/${t.id}">${t.title}<br><small>${t.u.title}</small></a></li>`).join(''):'<li><small>No topics match.</small></li>';
}
sq.oninput=()=>results(sq.value); sr.onclick=e=>{if(e.target.closest('a'))sm.close()};
sm.addEventListener('click',e=>{if(e.target===sm)sm.close()});
$('#searchbtn').onclick=openSearch;
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}
  else if(e.key==='/'&&!/INPUT|TEXTAREA/.test(document.activeElement.tagName)&&!sm.open){e.preventDefault();openSearch()}
});
render(false);
})();
