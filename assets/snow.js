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
    if(!canvas)return;
    const ctx=canvas.getContext('2d');
    if(!ctx)return;
    canvas.setAttribute('aria-hidden','true');
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let preference=readPreference(),running=false,particles=[],frame=0;
    let toggle=document.getElementById('snow-toggle')||document.querySelector('.mainline-snow-toggle');
    if(!toggle){
      const footer=document.querySelector('footer');
      if(footer){
        toggle=document.createElement('button');
        toggle.className='mainline-snow-toggle';
        toggle.type='button';
        toggle.style.cssText='font:inherit;font-size:11px;letter-spacing:.05em;color:inherit;border:1px solid #343638;background:transparent;padding:5px 11px;cursor:pointer;margin:4px 0';
        (footer.querySelector('.footerlinks')||footer).appendChild(toggle);
      }
    }
    function resize(){
      canvas.width=window.innerWidth;canvas.height=window.innerHeight;
      particles=Array.from({length:Math.min(145,Math.max(55,Math.round(window.innerWidth/9)))},()=>({x:Math.random()*canvas.width,y:Math.random()*canvas.height,r:.7+Math.random()*2.2,d:.65+Math.random()*1.7}));
      if(!running)ctx.clearRect(0,0,canvas.width,canvas.height);
    }
    function draw(){
      if(!running)return;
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
      canvas.hidden=!running;
      canvas.style.display=running?'':'none';
      if(toggle){
        toggle.textContent=running?'Snow on':'Snow off';
        toggle.setAttribute('aria-pressed',String(running));
        toggle.disabled=reduced.matches;
        toggle.title=reduced.matches?'Disabled by your reduced-motion preference':'Toggle decorative snowfall on Mainline Audio';
      }
      if(running)draw();else ctx.clearRect(0,0,canvas.width,canvas.height);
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
