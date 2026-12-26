
// Theme toggle (saved choice, follows system otherwise) + topic share.
(function(){var btn=document.getElementById('theme-toggle');if(!btn)return;
function effective(){var t=document.documentElement.dataset.theme;
if(t)return t;return window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}
function render(){btn.setAttribute('aria-pressed',effective()==='dark'?'true':'false');}
btn.addEventListener('click',function(){var next=effective()==='dark'?'light':'dark';
document.documentElement.dataset.theme=next;
try{localStorage.setItem('itlalaat-theme',next);}catch(e){}
render();});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',render);
render();})();
document.addEventListener('click',function(e){
var b=e.target.closest?e.target.closest('[data-share]'):null;if(!b)return;
var url=b.getAttribute('data-share'),title=b.getAttribute('data-share-title')||document.title;
var st=document.getElementById('share-status');
function say(m){if(st)st.textContent=m;}
if(navigator.share){navigator.share({title:title,url:url}).then(
function(){say('تمت مشاركة رابط الموضوع.');},
function(err){if(err&&err.name==='AbortError')say('أُلغيت المشاركة.');
else copy();});}
else copy();
function copy(){
if(navigator.clipboard&&navigator.clipboard.writeText){
navigator.clipboard.writeText(url).then(
function(){say('نُسخ رابط الموضوع، الصقه حيث تريد مشاركته.');},
function(){say('رابط الموضوع: '+url);});}
else say('رابط الموضوع: '+url);}});
// Public visit counter (Ahmad, 2026-12-26): one aggregate number at the
// foot of every page, «عدد الزيارات: كذا». The worker stores only that
// number — no personal data, no cookies, no per-person tracking. Plain
// text (no live region) so it never interrupts the screen reader; it is
// read when the visitor reaches the footer. Pages published before the
// static placeholder get the element created here, so the counter works
// on every page through this shared script alone.
(function(){var footer=document.querySelector('footer');if(!footer)return;
var p=document.getElementById('visit-counter');
if(!p){p=document.createElement('p');p.id='visit-counter';footer.appendChild(p);}
p.textContent='عدد الزيارات: …';
fetch('https://itlalaat-tech-counter.ahmad-sahly7007.workers.dev/hit',{method:'POST'})
.then(function(r){if(!r.ok)throw new Error('counter');return r.json();})
.then(function(d){var n=Number(d.visits);
if(!isFinite(n))throw new Error('counter');
p.textContent='عدد الزيارات: '+n.toLocaleString('ar-EG');})
.catch(function(){p.remove();});})();

// One delegated player for all clips (400+): no per-player listeners, no
// media fetched until first play (data-src), other clips pause when one
// starts, and time text updates at most once per second so VoiceOver
// stays responsive while a clip plays.
(function(){
  var current=null;
  function fmt(s){if(!isFinite(s)||s<0)s=0;s=Math.floor(s);
    var h=Math.floor(s/3600),m=Math.floor(s%3600/60),sec=s%60;
    function p(n){return (n<10?'0':'')+n;}
    return (h?p(h)+':':'')+p(m)+':'+p(sec);}
  function parts(box){return{media:box.querySelector('video,audio'),
    toggle:box.querySelector('[data-act=toggle]'),
    seek:box.querySelector('[data-act=seek]'),
    timeEl:box.querySelector('[data-time]'),
    statusEl:box.querySelector('.pstatus'),
    fallback:box.querySelector('[data-fallback]'),title:box.dataset.title};}
  function announce(p,msg){if(p.statusEl.textContent!==msg)p.statusEl.textContent=msg;}
  function ensureSrc(box,p){if(!p.media.getAttribute('src')&&box.dataset.src){
    p.media.setAttribute('src',box.dataset.src);}}
  document.addEventListener('click',function(e){
    var btn=e.target.closest?e.target.closest('[data-player] [data-act]'):null;
    if(!btn)return;
    var box=btn.closest('[data-player]'),p=parts(box),act=btn.dataset.act;
    if(act==='toggle'){
      ensureSrc(box,p);
      if(p.media.paused||p.media.ended){
        if(current&&current!==p.media&&!current.paused)current.pause();
        current=p.media;
        var pr=p.media.play();
        if(pr&&pr.catch)pr.catch(function(){
          announce(p,'تعذّر بدء تشغيل مقطع: '+p.title);p.fallback.hidden=false;});
      }else{p.media.pause();}
    }else if(act==='back'||act==='fwd'){
      ensureSrc(box,p);
      var delta=act==='back'?-10:10;
      var d=isFinite(p.media.duration)?p.media.duration:p.media.currentTime+10;
      p.media.currentTime=Math.max(0,Math.min(d,p.media.currentTime+delta));
      announce(p,(act==='back'?'رجعت ١٠ ثوانٍ':'تقدّمت ١٠ ثوانٍ')+'، الموضع الآن '+fmt(p.media.currentTime));
    }else if(act==='full'){
      ensureSrc(box,p);
      if(p.media.webkitEnterFullscreen)p.media.webkitEnterFullscreen();
      else if(p.media.requestFullscreen)p.media.requestFullscreen();
    }else if(act==='fallback'){
      if(box.querySelector('iframe'))return;
      var f=document.createElement('iframe');
      f.src='https://drive.google.com/file/d/'+box.dataset.driveId+'/preview';
      f.title='المشغّل البديل: '+p.title;f.width=640;f.height=360;
      f.setAttribute('allow','autoplay; fullscreen');f.setAttribute('allowfullscreen','');
      p.fallback.appendChild(f);announce(p,'فُتح المشغّل البديل لمقطع: '+p.title);
    }
  });
  document.addEventListener('input',function(e){
    if(!e.target.matches||!e.target.matches('[data-player] [data-act=seek]'))return;
    var box=e.target.closest('[data-player]'),p=parts(box);
    ensureSrc(box,p);
    if(isFinite(p.media.duration)&&p.media.duration>0){
      p.media.currentTime=e.target.value/1000*p.media.duration;
      p.timeEl.textContent=fmt(p.media.currentTime)+' من '+fmt(p.media.duration);}
  });
  document.addEventListener('change',function(e){
    if(!e.target.matches||!e.target.matches('[data-player] [data-act=seek]'))return;
    var p=parts(e.target.closest('[data-player]'));
    announce(p,'الموضع الآن '+fmt(p.media.currentTime)+
      (isFinite(p.media.duration)?' من '+fmt(p.media.duration):''));
  });
  function onMedia(type,fn){document.addEventListener(type,function(e){
    var box=e.target.closest?e.target.closest('[data-player]'):null;
    if(box)fn(box,parts(box));},true);}
  onMedia('play',function(box,p){
    if(current&&current!==p.media&&!current.paused)current.pause();
    current=p.media;
    p.toggle.textContent='إيقاف مؤقت';
    p.toggle.setAttribute('aria-label','إيقاف مؤقت: '+p.title);
    announce(p,'يُشغَّل الآن مقطع: '+p.title);});
  onMedia('pause',function(box,p){
    if(p.media.ended)return;
    p.toggle.textContent='تشغيل';
    p.toggle.setAttribute('aria-label','تشغيل: '+p.title);
    announce(p,'توقف مقطع: '+p.title+' عند '+fmt(p.media.currentTime));});
  onMedia('ended',function(box,p){
    p.toggle.textContent='تشغيل';
    p.toggle.setAttribute('aria-label','تشغيل: '+p.title);
    announce(p,'انتهى مقطع: '+p.title);});
  onMedia('loadedmetadata',function(box,p){
    p.timeEl.textContent=fmt(p.media.currentTime)+' من '+fmt(p.media.duration);});
  onMedia('timeupdate',function(box,p){
    var sec=Math.floor(p.media.currentTime);
    if(box._lastSec===sec)return;  // at most one DOM update per second
    box._lastSec=sec;
    if(isFinite(p.media.duration)&&p.media.duration>0&&document.activeElement!==p.seek)
      p.seek.value=Math.round(p.media.currentTime/p.media.duration*1000);
    var t=fmt(p.media.currentTime)+(isFinite(p.media.duration)?' من '+fmt(p.media.duration):'');
    if(p.timeEl.textContent!==t)p.timeEl.textContent=t;});
  onMedia('error',function(box,p){
    if(!p.media.getAttribute('src'))return;
    announce(p,'تعذّر تحميل مقطع: '+p.title+'، جرّب المشغّل البديل.');
    p.fallback.hidden=false;});
})();
