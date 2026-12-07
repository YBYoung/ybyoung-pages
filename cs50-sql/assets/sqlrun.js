/* Runs SQL in the browser with sql.js: loads SQLite and each database lazily, gives every run a fresh
   copy, draws result tables, and checks a learner's result against the reference query. */
(function(){
  'use strict';
  var C=window.Course,CFG=C.data.sqljs,CAP=50,sqlP=null,files={};
  var esc=function(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')};
  var kb=function(n){return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB'};

  function loadSQL(say){
    if(!sqlP){
      say('Loading SQLite...');
      sqlP=new Promise(function(res,rej){
        var s=document.createElement('script');
        s.src=CFG.src;s.integrity=CFG.sri;s.crossOrigin='anonymous';
        s.onload=function(){window.initSqlJs({locateFile:function(f){return CFG.base+f}}).then(res,rej)};
        s.onerror=function(){rej(new Error('Could not load SQLite from cdnjs. Check your connection, then press Run again.'))};
        document.head.appendChild(s);
      });
      sqlP.catch(function(){sqlP=null});
    }
    return sqlP;
  }
  function loadDb(box,say){
    var f=box.dataset.file;
    if(!files[f]){
      say('Loading '+box.dataset.db+(+box.dataset.bytes?' ('+kb(+box.dataset.bytes)+')':'')+'...');
      files[f]=fetch(f).then(function(r){if(!r.ok)throw new Error('Could not load the database '+box.dataset.db+' ('+r.status+').');return r.arrayBuffer()})
        .then(function(b){return new Uint8Array(b)});
      files[f].catch(function(){delete files[f]});
    }
    return files[f];
  }

  // one script on a fresh copy: the last statement that has columns is the result (as gen/truth.py does)
  function exec(SQL,u8,sql,verify){
    var db=new SQL.Database(u8),last=null;
    try{
      [sql,verify].forEach(function(src,n){
        if(!src)return;if(n===1)last=null;
        var it=db.iterateStatements(src),r;
        while(!(r=it.next()).done){
          var st=r.value,cols=st.getColumnNames(),rows=[];
          while(st.step())rows.push(st.get());
          if(cols.length)last={cols:cols,rows:rows};
        }
      });
      var ch=db.exec('SELECT total_changes()')[0].values[0][0];
      return last?{cols:last.cols,rows:last.rows,changes:ch}:{cols:[],rows:[],changes:ch};
    }catch(e){return {error:String(e&&e.message||e)}}
    finally{db.close()}
  }
  function cell(v){
    if(v===null||v===undefined)return ['NULL','null'];
    if(typeof v==='number')return [String(v),'num'];
    if(v instanceof Uint8Array)return ['[blob, '+v.length+' bytes]','blob'];
    return [String(v),'text'];
  }
  function countLine(r){
    if(!r.cols.length)return r.changes?'The statement ran: '+r.changes+' row'+(r.changes===1?'':'s')+' changed.':'The statement ran and returned no rows.';
    var n=r.rows.length;return n>CAP?'Showing '+CAP+' of '+n+' rows':n+' row'+(n===1?'':'s');
  }
  function table(r){
    if(!r.cols.length)return '<p class="rt-count">'+esc(countLine(r))+'</p>';
    return '<div class="rt-wrap"><table class="rt"><thead><tr>'+r.cols.map(function(c){return '<th scope="col">'+esc(c)+'</th>'}).join('')+
      '</tr></thead><tbody>'+r.rows.slice(0,CAP).map(function(row){return '<tr>'+row.map(function(v){var c=cell(v);return '<td class="k-'+c[1]+'">'+esc(c[0])+'</td>'}).join('')+'</tr>'}).join('')+
      '</tbody></table></div><p class="rt-count">'+esc(countLine(r))+'</p>';
  }

  // ---------- the answer check: columns, then rows (in order only when the reference sorts) ----------
  var norm=function(row){return JSON.stringify(row.map(function(v){
    if(typeof v==='number'&&!Number.isInteger(v))return Math.round(v*1e6)/1e6;
    if(v instanceof Uint8Array)return 'blob:'+v.length;return v;
  }))};
  var plural=function(n,w){return n+' '+w+(n===1?'':'s')};
  function compare(me,ref,ordered){
    if(me.cols.length!==ref.cols.length)return 'You have '+plural(me.cols.length,'column')+', the answer has '+ref.cols.length+'.';
    if(!ref.cols.length)return me.changes===ref.changes?null:'Your statements changed '+plural(me.changes,'row')+', the answer changes '+ref.changes+'.';
    if(me.rows.length!==ref.rows.length)return 'You have '+plural(me.rows.length,'row')+', the answer has '+ref.rows.length+'.';
    var a=me.rows.map(norm),b=ref.rows.map(norm),sa=a.slice().sort(),sb=b.slice().sort();
    var same=sa.every(function(x,k){return x===sb[k]});
    if(ordered&&same){for(var k=0;k<a.length;k++)if(a[k]!==b[k])return 'Right rows, different order: the answer sorts them, starting from row '+(k+1)+'.';return null}
    if(same)return null;
    var pool={},miss=0;b.forEach(function(x){pool[x]=(pool[x]||0)+1});
    a.forEach(function(x){if(pool[x])pool[x]--;else miss++});
    return 'Same number of rows, but '+plural(miss,'row')+' of yours '+(miss===1?'is':'are')+' not in the answer.';
  }

  function errorHtml(msg){
    var lk=C.data.lookup;
    return '<p class="tb-err">Error: '+esc(msg)+'</p>'+(lk?'<p class="tb-err-help">Stuck? <button type="button" data-lookup="'+esc(msg)+'">Look this error up</button> in the error look-up.</p>':'');
  }
  function run(box){
    var ed=box.querySelector('.tb-ed'),out=box.querySelector('.tb-out'),lines=[];
    var say=function(t){lines.push(t);out.innerHTML='<p class="tb-load">'+lines.map(esc).join(' ')+'</p>'};
    box.classList.add('busy');
    return loadSQL(say).then(function(SQL){return loadDb(box,say).then(function(u8){
      var me=exec(SQL,u8,ed.value,box.dataset.verify),ref=box.dataset.ref,html='';
      if(me.error){out.innerHTML=errorHtml(me.error);return me}
      if(ref!==undefined&&box.classList.contains('is-try')&&box.dataset.task){
        var want=exec(SQL,u8,ref,box.dataset.verify),why=want.error?'The reference query failed here: '+want.error:compare(me,want,box.dataset.ordered==='1');
        html='<p class="tb-verdict '+(why?'no':'ok')+'">'+(why?'Not yet. <span>'+esc(why)+'</span>':'Matches the answer.')+'</p>';
        var baked=box.querySelector('.tb-baked');if(baked)baked.hidden=false;
      }
      out.innerHTML=html+table(me);return me;
    })}).catch(function(e){out.innerHTML=errorHtml(e.message);return {error:e.message}})
      .then(function(r){box.classList.remove('busy');box.dispatchEvent(new CustomEvent('tb:ran',{bubbles:true}));return r});
  }
  // the reference alone, for the browser test: sql.js must agree with the baked SQLite output
  function runRef(box){
    return loadSQL(function(){}).then(function(SQL){return loadDb(box,function(){}).then(function(u8){
      var r=exec(SQL,u8,box.dataset.ref,box.dataset.verify);if(r.error)return {error:r.error};
      return {cols:r.cols,rows:r.rows.slice(0,CAP).map(function(row){return row.map(function(v){return cell(v)[0]})}),count:countLine(r)};
    })});
  }

  var mac=/Mac|iPhone|iPad/.test(navigator.platform||'');
  if(mac)[].forEach.call(document.querySelectorAll('.tb-kbd'),function(k){k.textContent='⌘+Enter'});
  document.addEventListener('click',function(e){
    var t=e.target.closest('.tb-btn,.pp-open,[data-lookup]');if(!t)return;
    if(t.dataset.lookup!==undefined){document.dispatchEvent(new CustomEvent('course:lookup',{detail:{text:t.dataset.lookup}}));return}
    if(t.classList.contains('pp-open'))return openPset(t);
    var box=t.closest('.tb'),ed=box.querySelector('.tb-ed');
    if(t.classList.contains('tb-run'))run(box);
    else if(t.classList.contains('tb-reset')){ed.value=ed.defaultValue;box.querySelector('.tb-out').innerHTML='';ed.focus()}
    else if(t.classList.contains('tb-answer-btn')){
      var a=box.querySelector('.tb-answer'),show=a.hidden;a.hidden=!show;
      if(show)box.querySelector('.tb-baked').hidden=false;
      t.textContent=show?'Hide answer':'Show answer';
    }else if(t.classList.contains('tb-edit')){
      ed.readOnly=false;t.hidden=true;[].forEach.call(box.querySelectorAll('.tb-run,.tb-reset'),function(x){x.hidden=false});ed.focus();
    }
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&e.target.classList&&e.target.classList.contains('tb-ed')){
      e.preventDefault();var box=e.target.closest('.tb');if(!e.target.readOnly)run(box);
    }
  });
  function openPset(btn){
    var sc=btn.closest('.scene'),box=sc.querySelector('.is-pset');if(!box)return;
    [].forEach.call(sc.querySelectorAll('.pp'),function(p){p.classList.remove('is-open')});btn.closest('.pp').classList.add('is-open');
    box.dataset.db=btn.dataset.db;box.dataset.file=btn.dataset.file;box.dataset.bytes=btn.dataset.bytes;
    box.querySelector('.tb-db').textContent=btn.dataset.db;box.hidden=false;
    var ed=box.querySelector('.tb-ed');ed.value=ed.defaultValue;
    box.scrollIntoView({behavior:'smooth',block:'nearest'});run(box);
  }
  window.Sqlrun={run:run,runRef:runRef};
})();
