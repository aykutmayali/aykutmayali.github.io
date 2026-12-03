(function(){
  function setLang(l){
    document.documentElement.lang=l;
    document.body.classList.toggle('lang-tr',l==='tr');document.body.classList.toggle('lang-en',l==='en');
    document.querySelectorAll('[data-en]').forEach(function(el){el.innerHTML=el.getAttribute('data-'+l);});
    document.getElementById('btn-en').classList.toggle('on',l==='en');
    document.getElementById('btn-tr').classList.toggle('on',l==='tr');
    try{localStorage.setItem('lang',l)}catch(e){}
    var u=new URL(location.href);u.searchParams.set('lang',l);history.replaceState(null,'',u);
    document.querySelectorAll('a[href]').forEach(function(a){
      var h=a.getAttribute('href');
      if(!h||h.charAt(0)==='#'||/^(mailto:|https?:)/.test(h))return;
      var parts=h.split('#');var p=parts[0].replace(/[?&]lang=(en|tr)/,'');
      a.setAttribute('href',p+(p.indexOf('?')>-1?'&':'?')+'lang='+l+(parts[1]?'#'+parts[1]:''));
    });
  }
  document.getElementById('btn-en').onclick=function(){setLang('en')};
  document.getElementById('btn-tr').onclick=function(){setLang('tr')};
  document.querySelectorAll('a[data-placeholder]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();});});
  var q=new URLSearchParams(location.search).get('lang');
  var saved=null;try{saved=localStorage.getItem('lang')}catch(e){}
  setLang(q==='tr'||q==='en'?q:(saved||((navigator.language||'').toLowerCase().indexOf('tr')===0?'tr':'en')));
})();
