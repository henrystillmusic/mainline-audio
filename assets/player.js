/* Mainline Audio — one opt-in background player, shared across the site.
   Session storage holds only the current tab's listening preference and position.
   No playback on arbitrary clicks, no automatic playback on a fresh session. */
(function(){
  'use strict';
  if(window.__mainlinePlayerLoaded)return;
  window.__mainlinePlayerLoaded=true;
  const playlist = [
    { title: "Drift",                src: "/MAINLINE-AUDIO-SITE/MUSIC/SRS_Drift_Master_01.mp3" },
    { title: "Draped",               src: "/MAINLINE-AUDIO-SITE/MUSIC/SRS_Draped_Master_01.mp3" },
    { title: "Still Waters",         src: "/MAINLINE-AUDIO-SITE/MUSIC/SRS_Still_Waters_Master_01.mp3" },
    { title: "Weightless",           src: "/MAINLINE-AUDIO-SITE/MUSIC/SRS_Weightless_Master_01.mp3" },
    { title: "When the Mud Settles", src: "/MAINLINE-AUDIO-SITE/MUSIC/SRS_When_The_Mud_Settles.mp3" },
    { title: "Run Free",             src: "/MAINLINE-AUDIO-SITE/MUSIC/Henry_Still_Run_Free.mp3" },
  ];
  const KEY='mainlineAudioSessionV2';
  function read(){try{return JSON.parse(sessionStorage.getItem(KEY)||'{}')||{}}catch(e){return {}}}
  function write(v){try{sessionStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}
  function clamp(v,min,max,fallback){return Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback}
  function start(){
    if(document.getElementById('mainline-player'))return;
    let audio=document.getElementById('bg-track');
    if(!audio){audio=document.createElement('audio');audio.id='bg-track';document.body.appendChild(audio)}
    audio.preload='none';audio.removeAttribute('autoplay');audio.muted=false;
    const legacy=document.getElementById('audio-widget');if(legacy)legacy.remove();
    const style=document.createElement('style');style.id='mainline-player-style';
    style.textContent='#mainline-player{position:fixed;right:24px;bottom:20px;z-index:100;display:flex;align-items:center;gap:12px;max-width:calc(100vw - 32px);padding:9px 12px;background:rgba(16,17,18,.92);border:1px solid #343638;color:#b6b7ba;font:12px/1.4 Satoshi,Helvetica,Arial,sans-serif;box-shadow:0 5px 22px #0003;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}#mainline-player button{background:transparent;color:#f5f5f5;border:1px solid #555b60;padding:7px 10px;min-height:34px;font:inherit;cursor:pointer;white-space:nowrap}#mainline-player button:hover,#mainline-player button:focus-visible{border-color:#b8d5df;color:#b8d5df;outline-offset:3px}#mainline-player #now-playing{font:inherit;letter-spacing:0;min-width:0;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#mainline-player .ml-volume{width:72px;accent-color:#b8d5df;margin:0;cursor:pointer}body.mainline-player-mounted{padding-bottom:88px}@media(max-width:680px){#mainline-player{right:12px;bottom:12px;gap:7px;padding:8px;max-width:calc(100vw - 24px)}#mainline-player #now-playing{max-width:100px;font-size:11px}#mainline-player .ml-volume{width:52px}#mainline-player button{padding:6px 8px;font-size:11px}body.mainline-player-mounted{padding-bottom:80px}}';
    document.head.appendChild(style);
    const widget=document.createElement('div');widget.id='mainline-player';widget.setAttribute('role','group');widget.setAttribute('aria-label','Background music');
    widget.innerHTML='<button id="mainline-play" type="button" aria-pressed="false">Play music</button><span id="now-playing" aria-live="polite">Music / Optional listening</span><button id="mainline-next" type="button" aria-label="Next track">Next ↗</button><input class="ml-volume" id="mainline-volume" type="range" min="0" max="1" step=".01" value=".65" aria-label="Music volume">';
    document.body.appendChild(widget);document.body.classList.add('mainline-player-mounted');
    const play=widget.querySelector('#mainline-play'),next=widget.querySelector('#mainline-next'),title=widget.querySelector('#now-playing'),vol=widget.querySelector('#mainline-volume');
    let initial=read(),wanted=initial.enabled===true,index=Math.floor(clamp(initial.index,0,playlist.length-1,0)),position=clamp(initial.position,0,86400,0),volume=clamp(initial.volume,0,1,.65);
    let loaded=-1,pendingSeek=null,attempt=0,foreground=null,portfolioHold=false,leaving=false,status='';
    audio.volume=volume;vol.value=String(volume);
    function save(){
      if(loaded===index&&pendingSeek===null&&Number.isFinite(audio.currentTime))position=audio.currentTime;
      write({enabled:wanted,index,position,volume:audio.volume});
    }
    function update(){
      const playing=!audio.paused&&!audio.ended;
      play.textContent=playing?'Pause music':(foreground||portfolioHold)&&wanted?'Turn music off':portfolioHold?'Enable music':wanted?'Resume music':'Play music';
      play.setAttribute('aria-pressed',String(playing));
      title.textContent=portfolioHold?(wanted?'Portfolio audio / resumes on next page':'Portfolio audio / music off'):status||(playing?'Now playing — '+playlist[index].title:wanted?'Paused — '+playlist[index].title:'Music / '+playlist[index].title);
      title.title=title.textContent;
    }
    function seek(){
      if(pendingSeek===null||audio.readyState<1)return;
      const target=pendingSeek;
      try{audio.currentTime=Number.isFinite(audio.duration)?Math.min(target,Math.max(0,audio.duration-.01)):target;pendingSeek=null}catch(e){}
    }
    function load(){
      if(loaded===index)return;
      loaded=index;pendingSeek=position;audio.src=playlist[index].src;audio.load();seek();
    }
    async function begin(){
      if(!wanted||foreground||portfolioHold||leaving)return;
      const token=++attempt;status='';load();
      try{await audio.play();if(token!==attempt||!wanted||foreground||portfolioHold||leaving){if(!wanted||foreground||portfolioHold||leaving)audio.pause();return}status='';}
      catch(e){if(token!==attempt)return;status=e&&e.name==='NotAllowedError'?'Tap Resume music to continue':'Music unavailable — try again';}
      if(token===attempt){update();save()}
    }
    function stop(){wanted=false;attempt++;status='';audio.pause();update();save()}
    function advance(){
      attempt++;index=(index+1)%playlist.length;position=0;pendingSeek=0;loaded=-1;audio.pause();status='';
      if(wanted&&!foreground&&!portfolioHold)begin();else {audio.removeAttribute('src');audio.load();pendingSeek=null;}
      update();save();
    }
    play.addEventListener('click',()=>{if(!audio.paused||((foreground||portfolioHold)&&wanted)){stop();return}wanted=true;status='';save();begin()});
    next.addEventListener('click',advance);
    vol.addEventListener('input',()=>{audio.volume=Number(vol.value);save()});
    audio.addEventListener('loadedmetadata',()=>{seek();save()});
    audio.addEventListener('timeupdate',save);
    audio.addEventListener('play',()=>{status='';update();save()});
    audio.addEventListener('pause',()=>{update();if(!leaving)save()});
    audio.addEventListener('ended',()=>{if(wanted)advance()});
    audio.addEventListener('error',()=>{if(loaded!==index)return;status='Music unavailable — try again';loaded=-1;update();save()});
    // Spotify's documented embed events request a page-local hold. The opt-in
    // preference and exact background position remain saved for the next page.
    window.addEventListener('mainline:portfolio-audio',()=>{
      if(portfolioHold)return;
      portfolioHold=true;attempt++;audio.pause();status='';update();save();
    });
    if(window.__mainlinePortfolioAudioHold){
      portfolioHold=true;
    }
    // Native foreground cue players (e.g. Sync) get priority while playing.
    document.addEventListener('play',e=>{if(e.target===audio||!(e.target instanceof HTMLMediaElement))return;foreground=e.target;attempt++;audio.pause();status='';update();save()},true);
    function foregroundEnded(e){if(e.target!==foreground)return;foreground=null;update();if(wanted&&!leaving)begin()}
    document.addEventListener('pause',foregroundEnded,true);document.addEventListener('ended',foregroundEnded,true);
    window.addEventListener('pagehide',()=>{save();leaving=true;attempt++;audio.pause()});
    window.addEventListener('pageshow',e=>{if(!e.persisted)return;leaving=false;const state=read();wanted=state.enabled===true;index=Math.floor(clamp(state.index,0,playlist.length-1,0));position=clamp(state.position,0,86400,0);audio.volume=clamp(state.volume,0,1,.65);vol.value=String(audio.volume);loaded=-1;pendingSeek=null;foreground=null;status='';update();if(wanted)begin()});
    update();if(wanted)begin();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
