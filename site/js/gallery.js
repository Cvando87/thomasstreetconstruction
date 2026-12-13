/* Gallery filter + lightbox. No dependencies.
   Markup: .filters > button.filter[data-filter]; .gallery > figure[data-cat][data-title]
           figure contains img or .photo img (stock, project, or planning images)
   A page may hold more than one .gallery. Filters apply to .work-gallery only.
   Render/test states via URL: ?filter=decks  and  ?lightbox=3  (index among visible items in the first filtered gallery) */
(function(){
  const galleries=[...document.querySelectorAll('.gallery')];
  if(!galleries.length) return;
  const lb=document.querySelector('.lightbox');
  const btns=[...document.querySelectorAll('.filter')];
  const count=document.querySelector('.gallery-count');
  const label=c=>(btns.find(b=>b.dataset.filter===c)||{}).textContent||c;
  const figImg=it=>it.querySelector('img');
  let activeGallery=galleries[0], idx=0;

  function visibleOf(g){
    return [...g.querySelectorAll('figure')].filter(it=>!it.classList.contains('hidden'));
  }
  function apply(f){
    btns.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===f));
    let shown=0, total=0;
    galleries.forEach(g=>{
      const filterable=g.classList.contains('work-gallery');
      g.querySelectorAll('figure').forEach(it=>{
        const hide=filterable && f!=='all' && it.dataset.cat!==f;
        it.classList.toggle('hidden', hide);
        if(filterable){ total++; if(!hide) shown++; }
      });
    });
    if(count && total){
      count.textContent=`Showing ${shown} of ${total} photographs`+(f==='all'?'':` · ${label(f)}`);
    }
  }
  function show(g,i){
    if(!lb) return;
    const visible=visibleOf(g);
    if(!visible.length) return;
    activeGallery=g;
    idx=(i+visible.length)%visible.length;
    const it=visible[idx];
    const stage=lb.querySelector('.lb-stage');
    const img=figImg(it);
    if(img){
      stage.innerHTML=`<img src="${img.getAttribute('src')}" alt="${it.dataset.title||''}">`;
    }else{
      stage.innerHTML=`<div class="ph dark" data-label="${it.dataset.title||'Photo'}"></div>`;
    }
    lb.querySelector('.lb-cap').innerHTML=`<small>${label(it.dataset.cat)}</small>${it.dataset.title||''}`;
    lb.querySelector('.lb-count').textContent=`${String(idx+1).padStart(2,'0')} / ${String(visible.length).padStart(2,'0')}`;
    const th=lb.querySelector('.lb-thumbs');
    if(th){
      th.innerHTML=visible.map((fig,k)=>{
        const im=figImg(fig);
        return im?`<img class="${k===idx?'on':''}" src="${im.getAttribute('src')}" alt="" data-i="${k}">`:'';
      }).join('');
      th.querySelectorAll('img').forEach(el=>el.addEventListener('click',()=>show(g,+el.dataset.i)));
    }
    lb.classList.add('open'); document.body.style.overflow='hidden';
  }
  function close(){lb.classList.remove('open');document.body.style.overflow='';}
  btns.forEach(b=>b.addEventListener('click',()=>apply(b.dataset.filter)));
  galleries.forEach(g=>{
    g.querySelectorAll('figure').forEach(it=>{
      it.tabIndex=0;
      it.addEventListener('click',()=>show(g, visibleOf(g).indexOf(it)));
      it.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();show(g, visibleOf(g).indexOf(it));}});
    });
  });
  if(lb){
    lb.querySelector('.lb-close').onclick=close;
    lb.querySelector('.lb-prev').onclick=()=>show(activeGallery, idx-1);
    lb.querySelector('.lb-next').onclick=()=>show(activeGallery, idx+1);
    lb.addEventListener('click',e=>{if(e.target===lb)close();});
    document.addEventListener('keydown',e=>{
      if(!lb.classList.contains('open'))return;
      if(e.key==='Escape')close();
      if(e.key==='ArrowLeft')show(activeGallery, idx-1);
      if(e.key==='ArrowRight')show(activeGallery, idx+1);
    });
  }
  const q=new URLSearchParams(location.search);
  apply(q.get('filter')||'all');
  if(q.has('lightbox')) show(document.querySelector('.work-gallery')||galleries[0], parseInt(q.get('lightbox'),10)||0);
})();
