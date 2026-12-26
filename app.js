const albums = [
  ['habibti','Habibti','Fortworth',2026,'0F1rlXkOcI1Iqfz9Y3BdO4','Eyes behind strips of gold masking tape'],
  ['iceman','Iceman','Whisper My Name',2026,'7KGHenqXZofXNm5MKDbT3J','A sparkling glove against black'],
  ['maid-of-honour','Maid of Honour','Cheetah Print',2026,'1AFW3QBDjBmb4EL9gyiYhe','Overlapping sepia portraits and flowers'],
  ['some-sexy-songs-4-u','$ome $exy $ongs 4 U','Celibacy',2025,'578CwfxpfH2HxlENOCHc2n','Two figures in snow beneath red-lit towers'],
  ['for-all-the-dogs','For All the Dogs','Virginia Beach',2023,'3eP13S8D5m2cweMEg3ZDed','A white dog with red eyes drawn on black'],
  ['her-loss','Her Loss','Hours in Silence',2022,'0sSRLXxknVTQDStgU1NqpY','A flash-lit portrait against a pink background'],
  ['honestly-nevermind','Honestly, Nevermind','Liability',2022,'2vy9Ry1TNjCD85TiCbTz0r','Iridescent chrome lettering on black'],
  ['certified-lover-boy','Certified Lover Boy','TSU',2021,'4s7QLoImIwmPi9L6dq1nVW','Twelve pregnant woman emoji in three colorful rows'],
  ['dark-lane-demo-tapes','Dark Lane Demo Tapes','Not You Too',2020,'3Q4gttWQ6hxqWOa3tHoTNi','Eyes framed by a black mask in amber light'],
  ['care-package','Care Package','Trust Issues',2019,'4Wjhj0WjkyECccfHVIgaTq','Glowing silver script above a car grille'],
  ['scorpion','Scorpion','Jaded',2018,'3jipFRgLyKK0oJoG1pKicx','A black and white portrait with a signature'],
  ['more-life','More Life','Teenage Fever',2017,'6n3HGiq4v35D6eFOSwqYuo','Blue lettering above a warm-toned portrait of a man writing'],
  ['views','Views','Hotline Bling',2016,'0wwPcA6wtMf6HUMpIRdeP7','A tiny seated figure on the CN Tower under blue-gray clouds'],
  ['if-youre-reading-this-its-too-late',"If You're Reading This It's Too Late",'Jungle',2015,'7JXZq0JgG2zTrSOAgY8VMC','Handwritten album title in four lines'],
  ['nothing-was-the-same','Nothing Was the Same','Come Thru',2013,'5Ggfa9cpkpfp5D6Rg0Yyw1','A profile against a blue sky and clouds'],
  ['take-care','Take Care','Cameras / Good Ones Go Interlude',2011,'68XnQ8fE6Lm8KMGLYifPph','Drake at a table beside a gold candlestick'],
  ['thank-me-later','Thank Me Later','Shut It Down',2010,'3d8PDk3B4am5c6TsUCznUW','A high-contrast portrait outlined in red'],
  ['so-far-gone','So Far Gone','Houstatlantavegas',2009,'3XLSlQLJf3Ut0zvMUxnF1h','White letters stacked beneath a figure and red hearts']
].map(([id,title,track,year,spotify,description])=>({id,title,track,year,spotify,description}));

const coverNames = {
  'care-package':'3rcare package',
  'maid-of-honour':'maid of honor',
  'if-youre-reading-this-its-too-late':"if you're reading this it's too late"
};
const $ = selector => document.querySelector(selector);
const main = $('main');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = $('#motion');
const full = $('#fullscreen');
const back = $('#back');
const actions = $('#album-actions');
const listen = $('.listen');
const density = $('#density');
const previous = $('nav button:first-child');
const next = $('nav button:last-child');
const template = $('.stage');
let current = -1;
let enabled = !reduced.matches;
// Respect reduced motion until the visitor opts in for this tab.
const motionOptIn='drake-ascii:motion';
try {
  if (reduced.matches) enabled=sessionStorage.getItem(motionOptIn)==='on';
} catch { /* Storage is optional in private browsers. */ }
const intro=$('#intro');
const signature=new IntroArt(intro.querySelector('canvas'),'intro');
let entered=false;
function pointAt(art,e) {
  if (!art.running) return;
  // Undo the 10% margin around the grid on both the intro and album canvases.
  const rect=art.canvas.getBoundingClientRect();
  const x=(e.clientX-rect.left)/rect.width*1.2-.1;
  const y=(e.clientY-rect.top)/rect.height*1.2-.1;
  art.pointer={x,y,until:art.time+.65};
}
const introReady=signature.start();
let origin;
intro.onpointerdown=e=>{
  origin=e.isPrimary?{x:e.clientX,y:e.clientY}:null;
  pointAt(signature,e);
};
intro.onpointermove=e=>{
  if (origin && Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>10) origin=null;
  pointAt(signature,e);
};
intro.onpointerleave=intro.onpointercancel=()=>{
  signature.pointer=null;
  origin=null;
};
intro.onpointerup=e=>{
  signature.pointer=null;
  // Browsers can suppress the next synthetic click immediately after a drag.
  if (e.pointerType==='touch' && origin) enter();
};
async function enter() {
  if (intro.classList.contains('leaving')) return;
  intro.classList.add('leaving');
  if (enabled && !signature.cells) await introReady;
  if (!enabled || !signature.cells) finishEntry();
  else signature.scatter(0,1,680,finishEntry);
}
function finishEntry() {
  entered=true;
  signature.dispose();
  intro.remove();
  document.body.classList.remove('entering');
  renderView();
  albums.forEach(updateAnimation);
  if (current<0) albums[0].cover.focus({preventScroll:true});
}
intro.onclick=e=>{
  if (e.detail && !origin) return;
  enter();
};

function updateAnimation(album) {
  const running = entered && enabled && album.visible && !album.stage.hidden;
  if (running!==album.art.running) album.art.setMotion(running);
}
const visibility = new IntersectionObserver(entries=>{
  for (const entry of entries) {
    const album = albums.find(item=>item.stage===entry.target);
    album.visible = entry.intersectionRatio>=.01;
    updateAnimation(album);
  }
},{threshold:.01});

for (const album of albums) {
  const stage = template.cloneNode(true);
  const find = selector=>stage.querySelector(selector);
  const cover = find('.cover'), caption = find('.caption'), print = find('.print');
  const canvas = find('canvas');
  const art = new AlbumArt(canvas,album.id);
  Object.assign(album,{stage,art,cover,caption,print,visible:false});
  stage.dataset.album=album.id;
  if (album.title.length>10) stage.classList.add('long');
  canvas.ariaLabel=album.title+' in ASCII. '+album.description;
  cover.ariaLabel=caption.ariaLabel='Open '+album.title+' and load '+album.track;
  find('.title').textContent=album.title;
  find('.song').textContent=album.track;
  find('.year').textContent=album.year;
  main.insertBefore(stage,listen);
  visibility.observe(stage);
  const status=find('.art-status');
  const filename = coverNames[album.id] || album.id.replaceAll('-', ' ');
  art.load('assets/covers/'+encodeURIComponent(filename)+'.jpg').then(()=>status.hidden=true).catch(()=>{
    status.textContent='Artwork unavailable. Reload to try again.';
  });

  let start,dragged;
  function interact(e) {
    if (start && Math.hypot(e.clientX-start.x,e.clientY-start.y)>7) dragged=true;
    pointAt(art,e);
  }
  print.onpointerdown=e=>{
    start={x:e.clientX,y:e.clientY};
    dragged=false;
    e.target.setPointerCapture(e.pointerId);
    interact(e);
  };
  print.onpointermove=interact;
  print.onpointerup=print.onpointercancel=print.onpointerleave=()=>{
    start=null;
    art.pointer=null;
  };
  cover.onclick=caption.onclick=e=>{
    if (e.currentTarget===cover && dragged && e.detail) return;
    album.trigger=e.currentTarget;
    history.pushState({fromGallery:true},'','#'+album.id);
    renderView();
  };
}
template.remove();

function setMotion(value) {
  enabled=value;
  if (!entered) {
    if (!value && signature.flight) finishEntry();
    else signature.setMotion(value);
  }
  motion.setAttribute('aria-checked',String(enabled));
  $('.hint').style.visibility=enabled?'visible':'hidden';
  albums.forEach(updateAnimation);
}
setMotion(enabled);
function rememberMotion() {
  try {
    if (enabled && reduced.matches) sessionStorage.setItem(motionOptIn,'on');
    else sessionStorage.removeItem(motionOptIn);
  } catch { /* Keep the current page interactive when storage is blocked. */ }
}
reduced.addEventListener('change',()=>{
  setMotion(!reduced.matches);
  rememberMotion();
});
motion.onclick=e=>{
  setMotion(!enabled);
  rememberMotion();
  if (!entered && e.detail) intro.focus({preventScroll:true});
};
let densityFrame;
density.oninput=()=>{
  cancelAnimationFrame(densityFrame);
  densityFrame=requestAnimationFrame(()=>{
    for (const {art} of albums) {
      art.density=Number(density.value);
      art.build();
    }
  });
};

let spotifyReady, activePlayer;
function spotifyAPI() {
  if (spotifyReady) return spotifyReady;
  spotifyReady=new Promise(resolve=>{
    const script=document.createElement('script');
    window.onSpotifyIframeApiReady=resolve;
    script.src='https://open.spotify.com/embed/iframe-api/v1';
    script.onerror=()=>resolve(null);
    document.head.append(script);
  });
  return spotifyReady;
}

function unmountPlayer() {
  const old=activePlayer;
  activePlayer=null;
  if (!old) return;
  old.album.art.playing=false;
  old.controller?.destroy();
  $('#embed').replaceChildren();
}

async function mountPlayer(album) {
  const session={album};
  activePlayer=session;
  const api=await Promise.race([spotifyAPI(),new Promise(resolve=>setTimeout(()=>resolve(null),5000))]);
  if (session!==activePlayer) return;
  const embed=$('#embed');
  const uri='spotify:track:'+album.spotify;
  const show=()=>{
    if (session===activePlayer) $('#player p').hidden=true;
  };
  if (api) {
    const slot=document.createElement('div');
    embed.replaceChildren(slot);
    try {
      api.createController(slot,{uri,width:'100%',height:80,theme:'dark'},controller=>{
        if (session!==activePlayer) return controller.destroy();
        session.controller=controller;
        controller.addListener('ready',show);
        controller.addListener('playback_update',({data})=>{
          if (session!==activePlayer || (data.playingURI && data.playingURI!==uri)) return;
          album.art.playing=data.isPaused===false && !data.isBuffering;
        });
      });
      const frame=embed.querySelector('iframe');
      if (frame) {
        frame.title='Spotify player — '+album.track;
        frame.addEventListener('load',show);
      }
      return;
    } catch {
      // Preserve the ordinary paused embed if the API is unavailable.
    }
  }
  const iframe=document.createElement('iframe');
  iframe.title='Spotify player — '+album.track;
  iframe.allow='encrypted-media; fullscreen; picture-in-picture';
  iframe.src='https://open.spotify.com/embed/track/'+album.spotify+'?theme=0';
  iframe.onload=show;
  embed.replaceChildren(iframe);
}

let messageTimer;
function feedback(message) {
  clearTimeout(messageTimer);
  $('#feedback').textContent=message;
  if (message) messageTimer=setTimeout(()=>feedback(''),2000);
}
$('#share').onclick=async()=>{
  const album=albums[current];
  const url=new URL('#'+album.id,location.href).href;
  try {
    await navigator.clipboard.writeText(url);
    if (albums[current]===album) feedback('Link copied');
  } catch {
    if (albums[current]===album) window.prompt('Copy album link',url);
  }
};
const save=$('#save');
save.onclick=async()=>{
  const album=albums[current];
  if (!album.art.cells) return feedback('Art is loading');
  save.disabled=true;
  try {
    const png=await album.art.exportPNG();
    const link=document.createElement('a');
    link.href=URL.createObjectURL(png);
    link.download=album.id+'-ascii.png';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    if (albums[current]===album) feedback('PNG ready');
  } catch {
    if (albums[current]===album) feedback('Save failed. Try again.');
  } finally {
    save.disabled=false;
  }
};

let movement,pendingPlayer,reveal;
function renderView() {
  if (!entered) return;
  const index=albums.findIndex(item=>'#'+item.id===location.hash);
  if (index===current) return;
  const open=index>=0, switching=open && current>=0;
  const album=albums[open?index:current];
  if (switching && enabled && !reduced.matches) album.art.assembleFrom(albums[current].art);
  const {print:printArea,caption,cover,title,year,track,spotify}=album;
  const from=printArea.getBoundingClientRect();
  current=index;
  movement?.cancel();
  reveal?.cancel();
  clearTimeout(pendingPlayer);
  unmountPlayer();
  document.body.classList.toggle('detail',open);
  $('.hint .touch').textContent=open?'Drag or swipe':'Drag on art';
  $('.brand').hidden=open;
  listen.hidden=back.hidden=actions.hidden=!open;
  feedback('');
  albums.forEach(item=>{
    item.stage.hidden=open && item!==album;
    item.cover.hidden=item.caption.hidden=open;
    item.art.pointer=null;
    updateAnimation(item);
  });
  main.ariaLabel=open?title:'Album gallery';
  document.title=open?title+' — Drake ASCII Archive':'Drake — ASCII Archive';
  if (open) {
    main.scrollTop=0;
    listen.ariaLabel='Listen to '+track;
    listen.classList.toggle('long',title.length>10);
    $('.listen .title').textContent=title;
    $('.artist').textContent=album.id==='some-sexy-songs-4-u'?'PARTYNEXTDOOR & Drake':
      album.id==='her-loss'?'Drake & 21 Savage':'Drake';
    $('.credit .year').textContent=year;
    const link=$('.listen a');
    link.href='https://open.spotify.com/track/'+spotify;
    link.firstChild.textContent=track+' on Spotify ';
    previous.disabled=index===0;
    next.disabled=index===albums.length-1;
    $('#player p').textContent='Loading '+track+'…';
    $('#player p').hidden=false;
    pendingPlayer=setTimeout(()=>mountPlayer(album),reduced.matches||switching?0:440);
    if (!switching || document.activeElement.disabled) back.focus({preventScroll:true});
  } else {
    album.stage.scrollIntoView({block:'center'});
    (album.trigger||cover).focus({preventScroll:true});
  }
  const to=printArea.getBoundingClientRect();
  const duration = open ? 440 : 320;
  const ease = 'cubic-bezier(.2,0,0,1)';
  if (!switching && enabled && !reduced.matches) {
    const x=from.x-to.x+(from.width-to.width)/2;
    const y=from.y-to.y+(from.height-to.height)/2;
    movement=printArea.animate([
      {transform:'translate('+x+'px,'+y+'px) scale('+from.width/to.width+')'},
      {transform:'none'}
    ],{duration,easing:ease});
  }
  const delay=reduced.matches||switching?0:(open?155:50);
  reveal=(open?listen:caption).animate(
    reduced.matches||switching?[{opacity:0},{opacity:1}]:
    [{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],
    {duration:reduced.matches?120:switching?200:duration-delay,delay,fill:'backwards',easing:ease}
  );
}
function step(delta) {
  const album=albums[current+delta];
  if (!album) return;
  history.replaceState(history.state,'','#'+album.id);
  renderView();
}
// Only a quick, deliberate horizontal flick navigates. Slow drags keep
// sculpting the field and vertical movement belongs to the browser.
let swipe;
main.addEventListener('pointerdown',e=>{
  swipe=null;
  if (current<0 || !e.isPrimary || e.pointerType!=='touch' ||
      e.target.closest('button,a,input,#player')) return;
  swipe={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,index:current};
});
main.addEventListener('pointercancel',()=>swipe=null);
main.addEventListener('pointerup',e=>{
  const start=swipe;
  swipe=null;
  if (!start || start.id!==e.pointerId || start.index!==current) return;
  const dx=e.clientX-start.x, dy=e.clientY-start.y;
  const elapsed=e.timeStamp-start.time;
  if (Math.abs(dx)>Math.max(64,Math.abs(dy)*1.65,elapsed*.32) && elapsed<560) {
    step(dx<0?1:-1);
  }
});
previous.onclick=()=>step(-1);
next.onclick=()=>step(1);
back.onclick = () => {
  if (history.state?.fromGallery) history.back();
  else {
    history.replaceState(null,'',location.pathname+location.search);
    renderView();
  }
};
window.addEventListener('hashchange',renderView);
window.addEventListener('keydown',e => {
  if (!entered && e.key==='Enter' && e.target!==motion) {
    e.preventDefault();
    if (!e.repeat) enter();
    return;
  }
  if (e.key === 'Escape' && !back.hidden && !document.fullscreenElement) back.click();
});
renderView();

full.hidden = !document.fullscreenEnabled;
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    full.hidden = true;
  }
};
document.onfullscreenchange = () => {
  const active = !!document.fullscreenElement;
  full.classList.toggle('active',active);
  full.title = full.ariaLabel = active ? 'Exit fullscreen' : 'Enter fullscreen';
};


