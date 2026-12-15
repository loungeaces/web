'use strict';
const $ = selector => document.querySelector(selector);
const controls = document.querySelectorAll('.language button');
const page = new URL(location.href);
function translate(lang) {
  const es = lang === 'es';
  document.documentElement.lang = lang;
  document.title = 'Lounge Aces · ' + (es ? 'Próximamente' : 'Coming soon');
  for(const node of document.querySelectorAll('[data-es]')){
    node.dataset.en ??= node.textContent;
    node.textContent = node.dataset[lang];
  }
  for(const button of controls) button.setAttribute('aria-pressed',button.lang===lang);
  for(const close of document.querySelectorAll('.close')) close.setAttribute('aria-label',es?'Cerrar':'Close');
  $('.language').setAttribute('aria-label',es?'Idioma':'Language');
  $('.mail').href = 'mailto:contact@loungeaces.com?subject='+encodeURIComponent(es?'Avísame cuando salga Lounge Aces':'Let me know when Lounge Aces launches');
}
const requested = page.searchParams.get('lang');
translate(requested === 'es' ? 'es' : 'en');
for (const button of controls) button.onclick = () => {
  translate(button.lang);
  page.searchParams.set('lang',button.lang);
  try { history.replaceState(null,'',page); } catch {}
};

const cinema = $('#cinema');
const film = $('video');
$('.notify').onclick = () => $('#contact').showModal();
const retry = $('.retry');
function playTeaser(){
  const recovering = !!film.error;
  cinema.classList.remove('unavailable');
  $('#status').textContent = '';
  retry.hidden = true;
  if (!cinema.open) cinema.showModal();
  else $('#cinema .close').focus({preventScroll:true});
  if (recovering) film.load();
  film.play().catch(()=>{}); // Los controles nativos permiten reanudar con otro gesto.
}
$('.watch').onclick = retry.onclick = playTeaser;
const replay = $('.replay');
replay.onclick = playTeaser;
film.addEventListener('ended',()=>{ if (cinema.open) replay.hidden = false; });
film.addEventListener('play',()=>{ replay.hidden = true; });
film.addEventListener('seeking',()=>{ replay.hidden = true; });
film.addEventListener('error',()=>{
  replay.hidden = true;
  cinema.classList.add('unavailable');
  $('#status').textContent = document.documentElement.lang === 'es'
    ? 'No se pudo reproducir el vídeo.' : 'Couldn’t play the video.';
  retry.hidden = false;
});
cinema.onclose = () => {
  replay.hidden = true;
  film.pause();
  film.currentTime = 0;
};
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
  });
}

const motion = matchMedia('(prefers-reduced-motion:no-preference) and (hover:hover) and (pointer:fine)');
const photo = $('.still');
function shift(x=0,y=0) {
  photo.style.setProperty('--x',x.toFixed(2)+'px');
  photo.style.setProperty('--y',y.toFixed(2)+'px');
}
$('main').onpointermove = event => {
  if (motion.matches) shift((.5-event.clientX/innerWidth)*innerWidth*.014,(.5-event.clientY/innerHeight)*innerHeight*.014);
};
$('main').onpointerleave=()=>shift();
motion.onchange=()=>shift();
for (let i=1;i<=53;i++) {
  const mote=document.createElement('i');
  mote.style.cssText='left:'+(i*53.2%100)+'%;top:'+(i*i*31.7%100)+'%;--d:'+(1+i%3)+'px;opacity:'+(.09+i%6*.062);
  $('.dust').append(mote);
}
