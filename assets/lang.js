(function(){
  // Each language has its own static URL (/... and /tr/...), linked by <link rel="alternate" hreflang>.
  var cur=document.documentElement.lang==='tr'?'tr':'en';
  function alt(l){var e=document.querySelector('link[rel="alternate"][hreflang="'+l+'"]');return e?e.getAttribute('href'):null;}
  function save(l){try{localStorage.setItem('lang',l)}catch(e){}}
  function swap(l){ // fallback for pages without a translated twin (e.g. 404)
    document.documentElement.lang=l;cur=l;
    document.body.classList.toggle('lang-tr',l==='tr');document.body.classList.toggle('lang-en',l==='en');
    document.querySelectorAll('[data-en]').forEach(function(el){var v=el.getAttribute('data-'+l);if(v!==null)el.innerHTML=v;});
    mark();
  }
  function mark(){
    var en=document.getElementById('btn-en'),tr=document.getElementById('btn-tr');
    if(en)en.classList.toggle('on',cur==='en');if(tr)tr.classList.toggle('on',cur==='tr');
  }
  function go(l,replace){
    save(l);if(l===cur)return;
    var u=alt(l);
    if(u){u=new URL(new URL(u,location.href).pathname,location.href);u.hash=location.hash;replace?location.replace(u):location.assign(u);}
    else swap(l);
  }
  var en=document.getElementById('btn-en'),tr=document.getElementById('btn-tr');
  if(en)en.onclick=function(){go('en')};
  if(tr)tr.onclick=function(){go('tr')};
  document.querySelectorAll('a[data-placeholder]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();});});
  mark();
  // Old links used ?lang=tr / ?lang=en: send them to the right URL.
  var q=new URLSearchParams(location.search).get('lang');
  if(q==='en'||q==='tr'){
    if(q!==cur){go(q,true);return;}
    save(q);var u=new URL(location.href);u.searchParams.delete('lang');history.replaceState(null,'',u);return;
  }
  var saved=null;try{saved=localStorage.getItem('lang')}catch(e){}
  if((saved==='en'||saved==='tr')&&saved!==cur){if(alt(saved))go(saved,true);else swap(saved);}
})();
