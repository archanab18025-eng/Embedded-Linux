/* ===== App logic: rendering, search, bookmarks, progress, flashcards, quiz ===== */
(function(){
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let done=load('done',{}), bm=load('bm',{}), mist=load('mist',[]), stats=load('stats',{best:0,badges:[]});
const units=window.DATA.units, M=window.META;
document.title=M.title; $('#title').textContent=M.title+' · '+M.code+' · '+M.sem;

/* ---- render notes ---- */
const main=$('#content'), toc=$('#toc');
units.forEach(u=>{
  let h=`<section class="unit" id="${u.id}" style="--accent:${u.color}"><h2>${u.title}</h2>`;
  u.topics.forEach(t=>{h+=`<article class="page" id="${t.id}" data-id="${t.id}"><header><h3>${t.title}</h3>
   <button class="bm" title="Bookmark">☆</button><label><input type="checkbox" class="dn"> done</label></header>${t.html}</article>`});
  h+=`<article class="page" id="${u.id}-quick"><h3>⚡ Quick Revision</h3>${u.quick}</article>`;
  h+=`<article class="page qb" id="${u.id}-qb"><h3>Question Bank Answers</h3>`+u.qbank.map(q=>
    `<details><summary><span class="mk">${q.marks} marks</span>${q.q}</summary>${q.a}</details>`).join('')+`</article></section>`;
  main.insertAdjacentHTML('beforeend',h);
  toc.insertAdjacentHTML('beforeend',`<div class="u">${u.title}</div>`+u.topics.map(t=>`<a href="#${t.id}" data-t="${t.id}">${t.title}</a>`).join('')+
   `<a href="#${u.id}-quick">⚡ Quick revision</a><a href="#${u.id}-qb">Question bank</a>`);
});
toc.insertAdjacentHTML('beforeend','<div class="u">Fun zone</div><a href="#zone">Flashcards &amp; quiz</a>');

/* ---- progress, bookmarks, completion ---- */
const all=$$('.page[data-id]');
function refresh(){
  all.forEach(p=>{const id=p.dataset.id;$('.dn',p).checked=!!done[id];$('.bm',p).textContent=bm[id]?'★':'☆';
    const l=$(`#toc [data-t="${id}"]`);l&&l.classList.toggle('done',!!done[id])});
  $('#barfill').style.width=(Object.values(done).filter(Boolean).length/all.length*100)+'%';
}
main.addEventListener('change',e=>{if(e.target.classList.contains('dn')){done[e.target.closest('.page').dataset.id]=e.target.checked;save('done',done);refresh()}});
main.addEventListener('click',e=>{if(e.target.classList.contains('bm')){const id=e.target.closest('.page').dataset.id;bm[id]=!bm[id];save('bm',bm);refresh()}});
let bmOnly=false;$('#bmview').onclick=()=>{bmOnly=!bmOnly;filter()};

/* ---- search + bookmark filter ---- */
function filter(){
  const q=$('#search').value.trim().toLowerCase();
  all.forEach(p=>p.classList.toggle('hide',(q&&!p.textContent.toLowerCase().includes(q))||(bmOnly&&!bm[p.dataset.id])));
}
$('#search').oninput=filter;

/* ---- theme + menu ---- */
const root=document.documentElement;root.dataset.theme=load('theme','light');
$('#theme').onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';save('theme',root.dataset.theme)};
$('#menu').onclick=()=>toc.classList.toggle('open');toc.onclick=e=>{if(e.target.tagName==='A')toc.classList.remove('open')};
refresh();

/* ---- fun zone ---- */
const cards=units.flatMap(u=>u.cards), mcq=units.flatMap(u=>u.mcq);
main.insertAdjacentHTML('beforeend',`<section class="zone" id="zone"><h3>🎮 Fun Learning Zone</h3>
 <h4>Flashcards <small id="fcn"></small></h4><div class="fc" id="fc"><div class="front"></div><div class="back"></div></div>
 <button id="fp">◀ Prev</button> <button id="fn">Next ▶</button> <button id="fs">Shuffle</button>
 <h4>Timed quiz (20 s per question)</h4><div id="quiz"><button id="qs">Start quiz</button> <button id="qm">Review my mistakes</button></div></section>`);
let ci=0;const fc=$('#fc');
function showCard(){fc.classList.remove('flip');$('.front',fc).textContent=cards[ci][0];$('.back',fc).textContent=cards[ci][1];$('#fcn').textContent=`(${ci+1}/${cards.length})`}
fc.onclick=()=>fc.classList.toggle('flip');
$('#fp').onclick=()=>{ci=(ci+cards.length-1)%cards.length;showCard()};$('#fn').onclick=()=>{ci=(ci+1)%cards.length;showCard()};
$('#fs').onclick=()=>{cards.sort(()=>Math.random()-.5);ci=0;showCard()};showCard();

let qi,score,streak,timer,left,qset;
const qz=$('#quiz');
function startQuiz(set){qset=set.slice().sort(()=>Math.random()-.5);qi=0;score=0;streak=0;ask()}
function ask(){
  clearInterval(timer);if(qi>=qset.length)return end();
  const q=qset[qi];left=20;
  qz.innerHTML=`<p><b>Q${qi+1}/${qset.length}</b> · ⏱ <span id="tm">${left}</span>s · Score ${score} · 🔥 ${streak}</p><p>${q.q}</p>`+
    q.o.map((o,i)=>`<button class="opt" data-i="${i}">${o}</button>`).join('')+'<div id="ex"></div>';
  timer=setInterval(()=>{left--;$('#tm').textContent=left;if(left<=0)pick(-1)},1000);
  $$('.opt',qz).forEach(b=>b.onclick=()=>pick(+b.dataset.i));
}
function pick(i){
  clearInterval(timer);const q=qset[qi],ok=i===q.a;
  $$('.opt',qz).forEach((b,j)=>{b.disabled=true;if(j===q.a)b.classList.add('ok');else if(j===i)b.classList.add('bad')});
  if(ok){score++;streak++}else{streak=0;if(!mist.some(m=>m.q===q.q)){mist.push(q);save('mist',mist)}}
  $('#ex').innerHTML=`<p>${ok?'✅ Correct.':(i<0?'⏰ Time up.':'❌ Not quite.')} ${q.e}</p><button id="nx">Next</button>`;
  $('#nx').onclick=()=>{qi++;ask()};
}
function end(){
  const pct=Math.round(score/qset.length*100),b=[];
  if(pct===100)b.push('🏆 Perfect');else if(pct>=70)b.push('🥈 Solid');if(!b.length)b.push('📚 Keep going');
  stats.best=Math.max(stats.best,pct);save('stats',stats);
  qz.innerHTML=`<p><b>Score: ${score}/${qset.length} (${pct}%)</b> · Best: ${stats.best}% · ${b.join(' ')}</p><button id="qs">Play again</button> <button id="qm">Review my mistakes (${mist.length})</button>`;
  bind();
}
function bind(){$('#qs').onclick=()=>startQuiz(mcq);$('#qm').onclick=()=>{if(mist.length){startQuiz(mist)}else alert('No mistakes saved yet.')}}
bind();
})();
