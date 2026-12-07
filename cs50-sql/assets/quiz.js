/* Runs the quick checks, the final quiz with its results screen, and the course-wide results scene.
   Only a question's first try counts; it is kept in Course.state.first. */
(function(){
  'use strict';
  var C=window.Course,Q=C.data.quiz||{},first=C.state.first;
  var record=function(id,ok){if(!(id in first)){first[id]=ok;C.save()}};
  var TICK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6"/></svg>',CROSS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var shuffle=function(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a};
  var esc=function(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')};
  var label=function(id){return C.titles[id]||id};

  function renderMCQ(el,id,final,kicker,onDone){
    var d=Q[id];if(!d){el.innerHTML='<p class="quiet">Question '+esc(id)+' is missing.</p>';return}
    el.innerHTML='<p class="mk label">'+(kicker||'Question')+'</p><h3>'+d.q+'</h3><div class="opts" role="group" aria-label="Answers">'+
      shuffle(d.o.map(function(t,k){return k})).map(function(k,pos){
        return '<button type="button" class="opt" data-k="'+k+'"><span class="ol">'+'ABCD'[pos]+'</span><span>'+d.o[k]+'</span>'+(k===d.a?TICK:CROSS)+'</button>';
      }).join('')+'</div><div class="why" role="status" aria-live="polite"><div><p></p></div></div>';
    var opts=[].slice.call(el.querySelectorAll('.opt')),why=el.querySelector('.why'),p=why.querySelector('p');
    opts.forEach(function(bt){bt.onclick=function(){
      var k=+bt.dataset.k,ok=k===d.a;
      record(id,ok);
      bt.classList.add(ok?'right':'wrong');bt.disabled=true;
      p.innerHTML=d.w[k]+(!ok&&final?' The answer: '+d.o[d.a]:(!ok?' Try another answer.':''));
      why.className='why open '+(ok?'ok':'no');
      if(ok||final){
        opts.forEach(function(x){x.disabled=true;if(final&&+x.dataset.k===d.a)x.classList.add('right');else if(x!==bt)x.classList.add('dim')});
        if(onDone)onDone(ok);
      }
      document.dispatchEvent(new CustomEvent('course:answer',{detail:{id:id,ok:ok}}));
    }});
  }
  [].forEach.call(document.querySelectorAll('.mcq[data-q]'),function(el){renderMCQ(el,el.dataset.q,false,'Quick check')});

  function ring(score,total){
    var C2=2*Math.PI*52;
    return '<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="bg"/><circle cx="60" cy="60" r="52" class="fg" style="stroke-dasharray:'+C2+';stroke-dashoffset:'+C2+'" data-to="'+(C2*(1-(total?score/total:0)))+'"/></svg>'+
      '<div class="sc"><b class="num">'+score+'</b><span class="label">of '+total+'</span></div></div>';
  }
  function animateRing(host){
    var fg=host.querySelector('.fg');if(fg)requestAnimationFrame(function(){requestAnimationFrame(function(){fg.style.strokeDashoffset=fg.dataset.to})});
  }
  function revisitButtons(refs){
    if(!refs.length)return '';
    return '<p class="label">Worth revisiting</p><div class="revisit">'+refs.map(function(r){
      return '<button type="button" class="btn btn-secondary" data-go="'+esc(r)+'">'+esc(label(r))+' &rarr;</button>';
    }).join('')+'</div>';
  }
  function wireGo(host){[].forEach.call(host.querySelectorAll('[data-go]'),function(bt){bt.onclick=function(){C.goId(bt.dataset.go,true)}})}
  function missedRefs(qids){
    var refs=[];qids.forEach(function(id){if(first[id]===false&&Q[id]&&C.ids.indexOf(Q[id].ref)>=0&&refs.indexOf(Q[id].ref)<0)refs.push(Q[id].ref)});return refs;
  }

  // ---------- final quiz: one try each, then the results screen ----------
  var fbox=document.getElementById('final');
  if(fbox){
    var FQ=fbox.dataset.fq?fbox.dataset.fq.split(','):[],fi=0;
    var renderFinal=function(){
      if(fi>=FQ.length)return renderResults();
      fbox.innerHTML='<div class="fq-top" aria-hidden="true">'+FQ.map(function(id,k){return '<i class="'+(k<fi?(first[id]?'ok':'no'):k===fi?'cur':'')+'"></i>'}).join('')+'</div>'+
        '<div class="mcq fq-card"></div><div class="fq-nav"><button type="button" class="btn btn-primary" id="fqNext" hidden>'+(fi===FQ.length-1?'See my results':'Next question')+' &rarr;</button></div>';
      renderMCQ(fbox.querySelector('.fq-card'),FQ[fi],true,'Question '+(fi+1)+' of '+FQ.length,function(ok){
        fbox.querySelector('.fq-top i.cur').className=ok?'ok':'no';
        var n=document.getElementById('fqNext');n.hidden=false;n.focus({preventScroll:true});
      });
      document.getElementById('fqNext').onclick=function(){fi++;renderFinal()};
    };
    var renderResults=function(){
      var score=FQ.filter(function(id){return first[id]}).length,n=FQ.length,pct=n?score/n:0;
      var msg=pct===1?'Perfect score.':pct>=.75?'Solid. The scenes below close the gaps.':'Worth another pass. Revisit the scenes below, then retake the quiz.';
      fbox.innerHTML='<div class="results">'+ring(score,n)+'<div><p class="label">Your results</p><h3>'+msg+'</h3>'+
        '<div class="tally"><span>Final quiz: <b>'+score+' of '+n+'</b>, right on the one try.</span></div>'+revisitButtons(missedRefs(FQ))+
        '<div class="btn-row"><button type="button" class="btn btn-secondary" id="retake">Retake the quiz</button></div>'+
        '<p class="quiet" style="margin-top:12px;font-size:15px">Your score stays in this browser only.</p></div></div>';
      animateRing(fbox);wireGo(fbox);
      document.getElementById('retake').onclick=function(){FQ.forEach(function(id){delete first[id]});C.save();fi=0;renderFinal()};
    };
    if(FQ.length&&FQ.every(function(id){return id in first}))fi=FQ.length;
    renderFinal();
  }

  // ---------- results scene: every chapter's quick checks, first tries only ----------
  function renderSummary(host){
    var byChap={},order=[];
    Object.keys(Q).forEach(function(id){
      if(Q[id].final)return;
      var sc=document.querySelector('.scene[data-id="'+Q[id].scene+'"]'),ch=sc?sc.dataset.chap:'?';
      if(!byChap[ch]){byChap[ch]=[];order.push(ch)}byChap[ch].push(id);
    });
    var chapName=function(c){var m=C.data.chapters.filter(function(x){return x.id===c})[0];return m?m.label+': '+m.title:c};
    var all=Object.keys(Q).filter(function(id){return !Q[id].final}),right=all.filter(function(id){return first[id]}).length,tried=all.filter(function(id){return id in first}).length;
    var fq=Object.keys(Q).filter(function(id){return Q[id].final}),fdone=fq.length&&fq.every(function(id){return id in first});
    var rows=order.map(function(c){
      var q=byChap[c],r=q.filter(function(id){return first[id]}).length;
      return '<li><span>'+esc(chapName(c))+'</span><span class="chk-bar"><i data-w="'+(r/q.length*100)+'"></i></span><span class="num">'+r+' / '+q.length+'</span></li>';
    }).join('');
    host.innerHTML='<div class="results">'+ring(right,all.length)+'<div><p class="label">Quick checks, right on the first try</p>'+
      '<h3>'+(tried<all.length?(all.length-tried)+' of '+all.length+' questions not tried yet.':'Every quick check tried.')+'</h3>'+
      '<div class="tally"><span>Final quiz: <b>'+(fdone?fq.filter(function(id){return first[id]}).length+' of '+fq.length:'not taken yet')+'</b></span></div>'+
      (rows?'<ul class="chk-rows">'+rows+'</ul>':'')+revisitButtons(missedRefs(Object.keys(Q)))+'</div></div>';
    animateRing(host);wireGo(host);
    requestAnimationFrame(function(){[].forEach.call(host.querySelectorAll('.chk-bar i'),function(x){x.style.width=x.dataset.w+'%'})});
  }
  document.addEventListener('course:build',function(e){
    var sc=document.querySelector('.scene[data-id="'+e.detail.id+'"]');
    var host=sc&&sc.querySelector('.results-host');if(host&&e.detail.b===0)renderSummary(host);
  });
  var cur=document.querySelector('.scene.on .results-host');if(cur)renderSummary(cur);
})();
