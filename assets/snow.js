/* Mainline Audio — subtle snowfall and a shared site preference.
   Existing page canvases only. The homepage's original quiet parameters are retained. */
(function(){
  'use strict';
  if(window.__mainlineSnowLoaded)return;
  window.__mainlineSnowLoaded=true;
  const KEY='mainlineSnowPreferenceV1';
  function readPreference(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function writePreference(value){try{localStorage.setItem(KEY,value)}catch(e){}}
  function start(){
    const canvas=document.getElementById('snow');
    // The Sync and confirmation pages already render their own artwork.
    // Use the identical footer switch there without starting a second canvas.
    const customCanvas=document.getElementById('canvas-layer');
    if(!canvas&&!customCanvas)return;
    const ctx=canvas?canvas.getContext('2d'):null;
    if(canvas)canvas.setAttribute('aria-hidden','true');
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let preference=readPreference(),running=false,particles=[],frame=0;
    let toggle=document.getElementById('snow-toggle')||document.querySelector('.mainline-snow-toggle');
    const footer=document.querySelector('[data-mainline-footer]')||document.querySelector('footer[data-site-footer]')||document.querySelector('footer');
    if(footer){
      if(!toggle)toggle=document.createElement('button');
      toggle.id='snow-toggle';
      toggle.className='mainline-snow-toggle';
      toggle.type='button';
      toggle.removeAttribute('style');
      let row=footer.querySelector('.mainline-snow-footer');
      if(!row){row=document.createElement('div');row.className='mainline-snow-footer';footer.appendChild(row)}
      row.appendChild(toggle);
      footer.classList.add('mainline-snow-footer-host');
      const style=document.createElement('style');
      style.id='mainline-snow-footer-style';
      style.textContent='footer.mainline-snow-footer-host{flex-wrap:wrap}.mainline-snow-footer{display:flex;justify-content:flex-end;align-items:center;flex:0 0 100%;width:100%;order:99;margin-top:12px}footer #snow-toggle{font:500 10px/1.5 Satoshi,Helvetica,Arial,sans-serif;letter-spacing:.10em;text-transform:uppercase;color:#a5a9ad;border:1px solid #343638;background:transparent;border-radius:0;padding:6px 12px;margin:0;cursor:pointer;white-space:nowrap}footer #snow-toggle:hover,footer #snow-toggle:focus-visible{color:#f5f5f5;border-color:#b8d5df}footer #snow-toggle:disabled{opacity:.6;cursor:default}';
      document.head.appendChild(style);
    }
    function resize(){
      if(!canvas||!ctx)return;
      canvas.width=window.innerWidth;canvas.height=window.innerHeight;
      particles=Array.from({length:Math.min(145,Math.max(55,Math.round(window.innerWidth/9)))},()=>({x:Math.random()*canvas.width,y:Math.random()*canvas.height,r:.7+Math.random()*2.2,d:.65+Math.random()*1.7}));
      if(!running)ctx.clearRect(0,0,canvas.width,canvas.height);
    }
    function draw(){
      if(!running||!canvas||!ctx)return;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.fillStyle='rgba(230,255,255,.23)';
      for(const p of particles){
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
        p.y+=p.d;p.x+=Math.sin((p.y+p.x)*.002)*.08;
        if(p.y>canvas.height+20){p.y=-20;p.x=Math.random()*canvas.width;}
      }
      frame=requestAnimationFrame(draw);
    }
    function sync(){
      // Reduced motion always takes priority over decorative animation.
      running=preference!=='off'&&!reduced.matches;
      cancelAnimationFrame(frame);
      if(canvas){canvas.hidden=!running;canvas.style.display=running?'':'none';}
      if(toggle){
        toggle.textContent=running?'Snow on':'Snow off';
        toggle.setAttribute('aria-pressed',String(running));
        toggle.disabled=reduced.matches;
        toggle.title=reduced.matches?'Disabled by your reduced-motion preference':'Toggle decorative snowfall on Mainline Audio';
      }
      if(running)draw();else if(ctx&&canvas)ctx.clearRect(0,0,canvas.width,canvas.height);
      window.dispatchEvent(new Event('mainline:snow-preference'));
    }
    resize();sync();
    window.addEventListener('resize',resize);
    if(toggle)toggle.addEventListener('click',e=>{e.stopPropagation();if(reduced.matches)return;preference=running?'off':'on';writePreference(preference);sync();});
    if(reduced.addEventListener)reduced.addEventListener('change',sync);
    window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){preference=readPreference();sync();}});
    window.addEventListener('pageshow',()=>{preference=readPreference();sync();});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
