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
  $('#leave').hidden = true;
  $('#leave-action').onclick = null;
  $('#leave-action').disabled = false;
  if (!saving) { form.reset(); showState(false); }
});
field.addEventListener('input', () => {
  note.textContent = '';
  field.removeAttribute('aria-invalid');
});
async function postWaitlist(data){
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),30000);
  try{
    const response = await fetch(form.action,{
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store',
      headers:{'Content-Type':'text/plain;charset=UTF-8'},
      body:JSON.stringify(data), signal:controller.signal
    });
    if(!response.ok)throw Error('waitlist');
    return await response.json();
  }finally{clearTimeout(timeout)}
}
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
  try{
    const result = await postWaitlist({email, language:document.documentElement.lang, consent:'launch-v1', confirmation:'signup-v1', website:form.elements.website.value});
    if(result.ok!==true){issue(result.reason);return}
    form.reset();
    showState(true);
    if(contact.open)$('#thanks').focus({preventScroll:true});
  }catch{
    issue('error');
  }finally{
    busy(false);
    if(!contact.open && !$('#signup').hidden){form.reset();showState(false)}
  }
});
// Visiting a link alone never removes an address. The reference stays in the
// fragment until we read it, so it isn't sent to the static host or the teaser.
function showRemoval(){
  const match=location.hash.match(/^#leave=([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/);
  if(!match||saving)return;
  const es=document.documentElement.lang==='es';
  const heading=$('#leave-title'), info=$('#leave-info'), action=$('#leave-action');
  page.hash='';
  try{history.replaceState(null,'',page)}catch{}
  $('#signup').hidden=$('#confirmed').hidden=true;
  $('#leave').hidden=false;
  contact.setAttribute('aria-labelledby','leave-title');
  contact.setAttribute('aria-describedby','leave-info');
  heading.textContent=es?'¿Quieres darte de baja?':'Leave the waitlist?';
  info.textContent=es?'Si confirmas, eliminaremos tu correo y no te enviaremos el aviso de lanzamiento.':'Confirm to remove your email. You won’t receive the launch notice.';
  action.textContent=es?'Darme de baja':'Leave the waitlist';
  action.disabled=false;
  action.onclick=async function removeAddress(){
    action.disabled=true;
    try{
      const result=await postWaitlist({action:'leave',ticket:match[1]});
      if(action.onclick!==removeAddress)return;
      if(!result.ok)throw Error('leave');
      heading.textContent=es?'Ya estás fuera de la lista':'You’re off the list';
      info.textContent=es?'No recibirás el aviso de lanzamiento.':'You won’t receive the launch notice.';
      action.textContent=es?'Cerrar':'Close';
      action.onclick=()=>contact.close();
      heading.focus();
    }catch{
      if(action.onclick===removeAddress)info.textContent=es?'No pudimos confirmar la baja. Inténtalo otra vez.':'We couldn’t confirm your removal. Please try again.';
    }finally{action.disabled=false}
  };
  if(!contact.open)contact.showModal();
  heading.focus();
}
window.addEventListener('hashchange',showRemoval);
showRemoval();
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
