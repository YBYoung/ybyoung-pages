/* Moves through the course one scene at a time: keys, swipes, the chapter rail, saved progress keyed
   by scene id, resume, and the lite video embeds. Other scripts use window.Course. */
(function(){
  'use strict';
  var D=JSON.parse(document.getElementById('course-data').textContent);
  var scenes=[].slice.call(document.querySelectorAll('.scene'));
  var ids=scenes.map(function(s){return s.dataset.id});
  var titles={};D.scenes.forEach(function(m){titles[m.id]=m.t});
  var app=document.querySelector('.app');
  var pad=function(n){return String(n).padStart(2,'0')};
  var maxB=function(s){return Math.max.apply(null,[0].concat([].map.call(s.querySelectorAll('[data-b]'),function(e){return +e.dataset.b})))};
  var i=0,b=0;

  // ---------- saved state: this browser only, keyed by scene id so new scenes never move a saved spot ----------
  var S={pos:null,seen:[],first:{}};
  try{var raw=localStorage.getItem(D.key);if(raw){var o=JSON.parse(raw);if(o&&typeof o==='object')S=Object.assign(S,o)}}catch(e){}
  if(!Array.isArray(S.seen))S.seen=[];
  if(!S.first||typeof S.first!=='object')S.first={};
  var save=function(){try{localStorage.setItem(D.key,JSON.stringify(S))}catch(e){}};
  var savedId=(typeof S.pos==='string'&&ids.indexOf(S.pos)>0)?S.pos:null;
  var seen=function(k){return S.seen.indexOf(ids[k])>=0};

  // ---------- chapter rail: x of y per chapter, the open chapter lists its scenes ----------
  var chapEl=document.getElementById('chapters'),chaps=[];
  scenes.forEach(function(s,k){
    var c=s.dataset.chap,ch=chaps[chaps.length-1];
    if(!ch||ch.id!==c){var m=D.chapters.filter(function(x){return x.id===c})[0]||{id:c,label:c,title:c};ch={id:c,m:m,idx:[],shut:false};chaps.push(ch)}
    ch.idx.push(k);
  });
  chaps.forEach(function(ch){
    var btn=document.createElement('button');btn.type='button';btn.className='chap';btn.dataset.chap=ch.id;
    btn.innerHTML='<b></b><span></span>';btn.firstChild.textContent=ch.m.label;btn.lastChild.textContent=ch.m.title;
    btn.onclick=function(){
      if(i>=ch.idx[0]&&i<=ch.idx[ch.idx.length-1]){ch.shut=!ch.shut;updateRail();return}
      ch.shut=false;go(ch.idx[0],0);app.classList.remove('menu-open');
    };
    var note=document.createElement('div');note.className='chap-n';
    var bar=document.createElement('div');bar.className='chap-bar';bar.innerHTML='<i></i>';
    var list=document.createElement('ul');list.className='chap-list';
    ch.sc=ch.idx.map(function(k){
      var li=document.createElement('li'),sb=document.createElement('button');sb.type='button';sb.className='rsc';sb.dataset.id=ids[k];
      sb.innerHTML='<i class="mk"></i><span></span>';sb.lastChild.textContent=titles[ids[k]]||ids[k];
      sb.onclick=function(){go(k,0);app.classList.remove('menu-open')};
      li.appendChild(sb);list.appendChild(li);return sb;
    });
    [btn,note,bar,list].forEach(function(x){chapEl.appendChild(x)});
    ch.btn=btn;ch.note=note;ch.bar=bar.firstChild;ch.list=list;
  });
  function updateRail(){
    chaps.forEach(function(ch){
      var active=i>=ch.idx[0]&&i<=ch.idx[ch.idx.length-1],done=ch.idx.filter(seen).length;
      ch.btn.classList.toggle('on',active);
      ch.btn.setAttribute('aria-expanded',active&&!ch.shut?'true':'false');
      ch.note.textContent=done+' of '+ch.idx.length+' scenes';
      ch.bar.style.width=(done/ch.idx.length*100)+'%';
      ch.list.classList.toggle('open',active&&!ch.shut);
      ch.idx.forEach(function(k,n){
        var sb=ch.sc[n];sb.classList.toggle('cur',k===i);sb.classList.toggle('done',seen(k));
        if(k===i)sb.setAttribute('aria-current','step');else sb.removeAttribute('aria-current');
      });
    });
  }
  var menuBtn=document.getElementById('menuBtn'),railClose=document.getElementById('railClose');
  menuBtn.onclick=function(){app.classList.add('menu-open');railClose.focus()};
  railClose.onclick=function(){app.classList.remove('menu-open');menuBtn.focus()};

  // ---------- render + navigation ----------
  function render(){
    scenes.forEach(function(s,k){
      var on=k===i;s.classList.toggle('on',on);
      [].forEach.call(s.querySelectorAll('[data-b]'),function(e){e.classList.toggle('shown',on&&+e.dataset.b<=b)});
    });
    if(b>=maxB(scenes[i])&&!seen(i))S.seen.push(ids[i]);
    var n=scenes.length;
    document.getElementById('progBar').style.width=(n>1?(i+b/Math.max(1,maxB(scenes[i])))/(n-1)*100:100)+'%';
    document.getElementById('count').textContent=pad(i+1)+' / '+pad(n);
    document.getElementById('prev').disabled=i===0&&b===0;
    document.getElementById('next').disabled=i===n-1&&b>=maxB(scenes[i]);
    updateRail();
    try{history.replaceState(null,'','#'+ids[i])}catch(e){}
    document.dispatchEvent(new CustomEvent('course:build',{detail:{id:ids[i],b:b}}));
  }
  function go(k,bb,quiet){
    i=Math.max(0,Math.min(scenes.length-1,k));b=bb||0;scenes[i].scrollTop=0;
    if(!quiet)S.pos=ids[i];
    render();save();
  }
  function goId(id,full){var k=ids.indexOf(id);if(k<0)return false;go(k,full?maxB(scenes[k]):0);return true}
  function next(){if(b<maxB(scenes[i])){b++;render();save();revealScroll()}else if(i<scenes.length-1)go(i+1,0)}
  function prev(){if(b>0){b--;render()}else if(i>0)go(i-1,maxB(scenes[i-1]))}
  function revealScroll(){
    var s=scenes[i],last=s.querySelector('[data-b="'+b+'"]');
    if(last)setTimeout(function(){var r=last.getBoundingClientRect(),sr=s.getBoundingClientRect();if(r.top>sr.top+sr.height*.55)s.scrollBy({top:r.top-sr.top-40,behavior:'smooth'})},30);
  }
  document.getElementById('next').onclick=next;
  document.getElementById('prev').onclick=prev;
  document.addEventListener('keydown',function(e){
    if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='Escape'&&app.classList.contains('menu-open')){railClose.onclick();return}
    var t=e.target;
    if(t.closest&&t.closest('input,textarea,select,summary,iframe,[contenteditable],.tb-win'))return;
    if(['ArrowRight','PageDown',' ','Enter'].indexOf(e.key)>=0){
      if((e.key===' '||e.key==='Enter')&&t.closest&&t.closest('button,a'))return;
      e.preventDefault();next();
    }else if(['ArrowLeft','PageUp'].indexOf(e.key)>=0){e.preventDefault();prev()}
    else if(e.key==='Home'){e.preventDefault();go(0,0)}
    else if(e.key==='End'){e.preventDefault();go(scenes.length-1,0)}
  });
  var tx=null,ty=0,stage=document.getElementById('stage');
  stage.addEventListener('touchstart',function(e){
    tx=e.target.closest('.tb,textarea,input,.rt-wrap,.lbs,.yt,.mcqs')?null:e.touches[0].clientX;ty=e.touches[0].clientY;
  },{passive:true});
  stage.addEventListener('touchend',function(e){
    if(tx===null)return;var dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;tx=null;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)(dx<0?next:prev)();
  });
  document.addEventListener('click',function(e){
    var a=e.target.closest('a[data-goto]');
    if(a&&goId(a.dataset.goto)){e.preventDefault();app.classList.remove('menu-open')}
  });
  window.addEventListener('hashchange',function(){var id=decodeURIComponent(location.hash.slice(1));if(id&&id!==ids[i])goId(id)});

  // ---------- lite video: a thumbnail until pressed, then the privacy-enhanced player ----------
  document.addEventListener('click',function(e){
    var btn=e.target.closest('.yt-btn');if(!btn)return;
    var f=document.createElement('iframe');
    f.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(btn.dataset.yt)+'?autoplay=1&rel=0';
    f.setAttribute('aria-label','Video player: '+btn.dataset.label);
    f.setAttribute('allow','autoplay; encrypted-media; picture-in-picture; fullscreen');
    f.setAttribute('allowfullscreen','');
    btn.parentNode.replaceChild(f,btn);f.focus();
  });

  // ---------- resume where you left off (first scene only) ----------
  function offerResume(){
    var box=document.getElementById('resume');if(!box||!savedId)return;
    var k=ids.indexOf(savedId);
    document.getElementById('resumeText').textContent='Last time you stopped at scene '+(k+1)+' of '+ids.length+': '+(titles[savedId]||savedId)+'.';
    box.hidden=false;
    document.getElementById('resumeGo').onclick=function(){box.hidden=true;goId(savedId)};
    document.getElementById('resumeNo').onclick=function(){box.hidden=true;S.pos=ids[0];save()};
  }

  window.Course={data:D,state:S,save:save,ids:ids,titles:titles,goId:goId,next:next,prev:prev,
    current:function(){return ids[i]},step:function(){return b},updateRail:updateRail};
  var h=decodeURIComponent(location.hash.slice(1));
  if(h&&ids.indexOf(h)>=0)go(ids.indexOf(h),0);
  else{go(0,0,true);offerResume()}
})();
