/* Gallery filter + lightbox. No dependencies.
   Markup: .filters > button.filter[data-filter]; .gallery > figure[data-cat][data-title]
           figure contains img or .photo img (stock or project photos)
   Render/test states via URL: ?filter=decks  and  ?lightbox=3  (index among visible items) */
(function(){
  const g=document.querySelector('.gallery'); if(!g) return;
  const items=[...g.querySelectorAll('figure')];
  const btns=[...document.querySelectorAll('.filter')];
  const count=document.querySelector('.gallery-count');
  const lb=document.querySelector('.lightbox');
  let visible=items, idx=0;
  const label=c=>(btns.find(b=>b.dataset.filter===c)||{}).textContent||c;
  const figImg=it=>it.querySelector('img');
  function apply(f){
    btns.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===f));
    items.forEach(it=>it.classList.toggle('hidden',f!=='all'&&it.dataset.cat!==f));
    visible=items.filter(it=>!it.classList.contains('hidden'));
    if(count) count.textContent=`Showing ${visible.length} of ${items.length} photographs`+(f==='all'?'':` · ${label(f)}`);
  }
  function show(i){
    if(!lb) return; idx=(i+visible.length)%visible.length; const it=visible[idx];
    const stage=lb.querySelector('.lb-stage');
    const img=figImg(it);
    if(img){
      stage.innerHTML=`<img src="${img.getAttribute('src')}" alt="${it.dataset.title||''}">`;
    }else{
      stage.innerHTML=`<div class="ph dark" data-label="Project photo · ${label(it.dataset.cat)}"></div>`;
    }
    lb.querySelector('.lb-cap').innerHTML=`<small>${label(it.dataset.cat)}</small>${it.dataset.title||''}`;
    lb.querySelector('.lb-count').textContent=`${String(idx+1).padStart(2,'0')} / ${String(visible.length).padStart(2,'0')}`;
    const th=lb.querySelector('.lb-thumbs');
    if(th){
      th.innerHTML=visible.map((fig,k)=>{
        const im=figImg(fig);
        return im?`<img class="${k===idx?'on':''}" src="${im.getAttribute('src')}" alt="" data-i="${k}">`
                 :`<div class="ph dark${k===idx?' on':''}"></div>`;
      }).join('');
      th.querySelectorAll('img').forEach(el=>el.addEventListener('click',()=>show(+el.dataset.i)));
    }
    lb.classList.add('open'); document.body.style.overflow='hidden';
  }
  function close(){lb.classList.remove('open');document.body.style.overflow='';}
  btns.forEach(b=>b.addEventListener('click',()=>apply(b.dataset.filter)));
  items.forEach(it=>{it.tabIndex=0;it.addEventListener('click',()=>show(visible.indexOf(it)));it.addEventListener('keydown',e=>{if(e.key==='Enter')show(visible.indexOf(it))});});
  if(lb){
    lb.querySelector('.lb-close').onclick=close;
    lb.querySelector('.lb-prev').onclick=()=>show(idx-1);
    lb.querySelector('.lb-next').onclick=()=>show(idx+1);
    lb.addEventListener('click',e=>{if(e.target===lb)close();});
    document.addEventListener('keydown',e=>{if(!lb.classList.contains('open'))return;if(e.key==='Escape')close();if(e.key==='ArrowLeft')show(idx-1);if(e.key==='ArrowRight')show(idx+1);});
  }
  const q=new URLSearchParams(location.search);
  apply(q.get('filter')||'all');
  if(q.has('lightbox')) show(parseInt(q.get('lightbox'),10)||0);
})();
