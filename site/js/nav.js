/* Header state, mobile menu, Services dropdown, scroll reveal. */
(function(){
  const h=document.querySelector('.site-header'); if(!h) return;
  const btn=h.querySelector('.menu-btn');
  const hero=document.querySelector('.hero.has-photo');
  const setMenu=o=>{
    h.classList.toggle('menu-open',o);
    btn&&btn.setAttribute('aria-expanded',o);
  };
  btn&&btn.addEventListener('click',()=>setMenu(!h.classList.contains('menu-open')));

  const syncSolid=()=>{
    if(h.classList.contains('menu-open')) return;
    if(!hero){ h.classList.add('is-solid'); return; }
    const past=hero.getBoundingClientRect().bottom <= 72;
    h.classList.toggle('is-solid', past);
    h.classList.toggle('over-hero', !past);
  };
  syncSolid();
  window.addEventListener('scroll',syncSolid,{passive:true});
  window.addEventListener('resize',syncSolid);

  const q=new URLSearchParams(location.search);
  if(q.get('menu')==='open') setMenu(true);
  if(q.get('dropdown')==='open') h.querySelector('.has-dd')?.classList.add('dd-open');

  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const els=[...document.querySelectorAll('.reveal')];
  if(reduce){ els.forEach(el=>el.classList.add('in')); return; }
  if(!('IntersectionObserver' in window)){ els.forEach(el=>el.classList.add('in')); return; }
  const io=new IntersectionObserver((entries)=>{
    entries.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
  },{threshold:.12, rootMargin:'0px 0px -8% 0px'});
  els.forEach(el=>io.observe(el));
})();
