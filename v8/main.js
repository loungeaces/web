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
const contact = $('#contact');
const form = $('#waitlist');
const field = $('#email');
const submit = form.querySelector('button');
const note = $('#problem');
let saving = false;
function busy(working) {
  saving = working;
  field.readOnly = submit.disabled = working;
  form.setAttribute('aria-busy', String(working));
  submit.children[0].hidden = working;
  submit.children[1].hidden = !working;
}
function showState(done) {
  $('#signup').hidden = done;
  $('#confirmed').hidden = !done;
  contact.setAttribute('aria-labelledby', done ? 'thanks' : 'message');
  contact.setAttribute('aria-describedby', done ? 'result' : 'instruction');
  $('.privacy').open = false;
  note.textContent = '';
  field.removeAttribute('aria-invalid');
  contact.scrollTop = 0;
}
function issue(reason) {
  const es = document.documentElement.lang === 'es';
  if(reason === 'invalid'){
    note.textContent = es ? 'Revisa la dirección de correo.' : 'Check your email address.';
    field.setAttribute('aria-invalid','true');
    field.focus();
  } else if (reason === 'limit') {
    note.textContent = es ? 'Demasiados intentos. Prueba en unos minutos.' : 'Too many attempts. Please try again in a few minutes.';
  } else {
    note.textContent = es ? 'No pudimos confirmar el alta. Vuelve a intentarlo.' : 'We couldn’t confirm your signup. Please try again.';
  }
}
$('.notify').onclick = () => {
  contact.showModal();
  if (!$('#signup').hidden && !saving) field.focus();
};
$('.done').onclick = () => contact.close();
contact.addEventListener('close', () => {
  if (!saving) { form.reset(); showState(false); }
});
field.addEventListener('input', () => {
  note.textContent = '';
  field.removeAttribute('aria-invalid');
});
form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(saving)return;
  const email=field.value.trim();
  if(!email || !field.validity.valid || !/^[^@\s]+@[^@\s]+\.[a-z]{2,63}$/i.test(email) || email.includes('..') || email.startsWith('.') || email.includes('.@')){
    issue('invalid');
    return;
  }
  note.textContent = '';
  busy(true);
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),15000);
  try{
    const response = await fetch(form.action,{
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify({email, language:document.documentElement.lang, consent:'launch-v1', confirmation:'signup-v1', website:form.elements.website.value}),
      signal:controller.signal
    });
    if(response.status===422){issue('invalid');return}
    if(response.status===429){issue('limit');return}
    if(!response.ok || (await response.json()).ok!==true)throw Error('signup');
    form.reset();
    showState(true);
    if(contact.open)$('#thanks').focus({preventScroll:true});
  }catch{
    issue('error');
  }finally{
    clearTimeout(timeout);
    busy(false);
    if(!contact.open && !$('#signup').hidden){form.reset();showState(false)}
  }
});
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

// The link in the confirmation email lands on the player. A first tap starts
// playback when the browser requires a gesture for sound.
function openTeaserLink() {
  if (location.hash !== '#teaser') return;
  page.hash = '';
  try { history.replaceState(null,'',page); } catch {}
  if (!cinema.open) playTeaser();
}
window.addEventListener('hashchange', openTeaserLink);
openTeaserLink();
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
