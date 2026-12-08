/* Mainline Audio — shared snow canvas.
 *
 * Drives <canvas id="snow"></canvas>. Defaults reproduce the standard site
 * treatment; pages that want the softer, sparser variant declare it inline:
 *
 *   <canvas id="snow"
 *           data-count="120" data-opacity="0.4"
 *           data-radius="1.0,3.2" data-speed="1.0,3.0"></canvas>
 *
 * data-radius and data-speed are "min,max" ranges in the units the original
 * inline implementations used. thankyou.html is deliberately not a consumer —
 * it paints its own opaque confirmation-screen canvas (#canvas-layer) with a
 * different particle character and its own draw loop.
 */
(function () {
  if (window.__mainlineSnowLoaded) return;
  window.__mainlineSnowLoaded = true;

  const DEFAULTS = { count: 160, opacity: 0.45, radius: [1.0, 3.5], speed: [1.2, 3.4] };

  function range(value, fallback) {
    if (!value) return fallback;
    const parts = value.split(",").map(n => parseFloat(n.trim()));
    return parts.length === 2 && parts.every(n => !Number.isNaN(n)) ? parts : fallback;
  }

  function start() {
    const canvas = document.getElementById("snow");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Exact homepage/Final Word snow parameters, only on the approved product and documentation pages.
    const canonical = document.querySelector('link[rel="canonical"]');
    const productPaths = ["/the-fine-line.html","/the-main-squeeze.html","/the-focal-point.html","/the-parallax.html","/the-main-drift.html","/the-spark-plug.html","/the-last-look.html"];
    const quietPaths = ["/the-fine-line.html","/the-main-squeeze.html","/the-focal-point.html","/the-parallax.html","/the-main-drift.html","/the-spark-plug.html","/the-last-look.html","/the-final-word-user-guide.html","/the-final-word-release-notes.html","/the-fine-line-user-guide.html","/the-fine-line-release-notes.html","/the-main-squeeze-user-guide.html","/the-main-squeeze-release-notes.html","/the-focal-point-user-guide.html","/the-focal-point-release-notes.html","/the-parallax-user-guide.html","/the-parallax-release-notes.html","/the-main-drift-user-guide.html","/the-main-drift-release-notes.html","/the-spark-plug-user-guide.html","/the-spark-plug-release-notes.html","/the-last-look-user-guide.html"];
    let pagePath = "";
    try { pagePath = canonical ? new URL(canonical.href).pathname : ""; } catch(e) {}
    if (quietPaths.includes(pagePath)) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
      let running = !reduced.matches, particles = [], frame = 0;
      canvas.setAttribute('aria-hidden','true');
      let toggle = null;
      if (productPaths.includes(pagePath)) {
        const footer = document.querySelector('footer[data-site-footer]');
        if (footer) { toggle = document.createElement('button'); toggle.className='mainline-snow-toggle'; toggle.type='button'; footer.appendChild(toggle); }
      }
      function resizeQuiet() { canvas.width=window.innerWidth; canvas.height=window.innerHeight; particles=Array.from({length:Math.min(145,Math.max(55,Math.round(window.innerWidth/9)))},()=>({x:Math.random()*canvas.width,y:Math.random()*canvas.height,r:.7+Math.random()*2.2,d:.65+Math.random()*1.7})); }
      function drawQuiet() { ctx.clearRect(0,0,canvas.width,canvas.height); ctx.fillStyle='rgba(230,255,255,.23)'; for(const p of particles){ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();p.y+=p.d;p.x+=Math.sin((p.y+p.x)*.002)*.08;if(p.y>canvas.height+20){p.y=-20;p.x=Math.random()*canvas.width;}} if(running)frame=requestAnimationFrame(drawQuiet); }
      function syncQuiet() { if(toggle){toggle.textContent=running?'Snow on':'Snow off';toggle.setAttribute('aria-pressed',String(running));}canvas.hidden=!running;cancelAnimationFrame(frame);if(running)drawQuiet(); }
      resizeQuiet();syncQuiet();window.addEventListener('resize',resizeQuiet);
      if(toggle)toggle.addEventListener('click',e=>{e.stopPropagation();running=!running;syncQuiet();});
      if(reduced.addEventListener)reduced.addEventListener('change',e=>{running=!e.matches;syncQuiet();});
      return;
    }

    const count   = parseInt(canvas.dataset.count, 10) || DEFAULTS.count;
    const opacity = parseFloat(canvas.dataset.opacity) || DEFAULTS.opacity;
    const [rMin, rMax] = range(canvas.dataset.radius, DEFAULTS.radius);
    const [dMin, dMax] = range(canvas.dataset.speed,  DEFAULTS.speed);

    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    window.addEventListener("resize", () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    });

    const particles = [];
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: rMin + Math.random() * (rMax - rMin),
        d: dMin + Math.random() * (dMax - dMin)
      });
    }

    const fill = `rgba(230,255,255,${opacity})`;

    function snow() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = fill;
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2, false);
        ctx.fill();
        p.y += p.d;
        p.x += Math.sin((p.y + p.x) * 0.002) * 0.08;
        if (p.y > canvas.height + 20) { p.y = -20; p.x = Math.random() * canvas.width; }
      });
      requestAnimationFrame(snow);
    }
    snow();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
