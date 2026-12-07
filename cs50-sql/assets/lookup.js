/* Drives the two reference scenes: the searchable error look-up (also opened from a try box's
   error) and the cheat sheet's print button. */
(function(){
  'use strict';
  var C=window.Course;
  [].forEach.call(document.querySelectorAll('.t-lookup'),function(sc){
    var q=sc.querySelector('.lk-q'),rows=[].slice.call(sc.querySelectorAll('.lk')),count=sc.querySelector('.lk-count'),none=sc.querySelector('.lk-none');
    if(!q)return;
    var match=function(text){
      var words=text.trim().toLowerCase().split(/\s+/).filter(Boolean);
      return rows.filter(function(r){var t=r.dataset.text;return words.every(function(w){return t.indexOf(w)>=0})});
    };
    var apply=function(){
      var hit=match(q.value);
      rows.forEach(function(r){r.hidden=hit.indexOf(r)<0});
      count.textContent='Showing '+hit.length+' of '+rows.length+' errors';
      none.hidden=hit.length>0;
    };
    q.addEventListener('input',apply);apply();
    sc._lookup=function(msg){
      // the whole message first, then shorter forms: before the colon, then without the quoted name
      var tries=[msg,msg.split(':')[0],msg.replace(/["“”'][^"“”']*["“”']/g,' '),msg.split(':')[0].replace(/["“”'][^"“”']*["“”']/g,' ')];
      var pick=tries.filter(function(t){return t.trim()&&match(t).length})[0];
      q.value=(pick||msg).trim();apply();
      rows.filter(function(r){return !r.hidden}).forEach(function(r){r.classList.remove('flash');void r.offsetWidth;r.classList.add('flash')});
    };
  });
  document.addEventListener('course:lookup',function(e){
    var id=C.data.lookup,sc=document.querySelector('.scene[data-id="'+id+'"]');
    if(!sc||!C.goId(id,true))return;
    if(sc._lookup)sc._lookup(e.detail.text);
  });
  [].forEach.call(document.querySelectorAll('[data-print]'),function(bt){bt.onclick=function(){window.print()}});
})();
