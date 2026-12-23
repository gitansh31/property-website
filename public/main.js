'use strict';
const $ = selector => document.querySelector(selector);

// Load the other architectural illustrations only on request.
const scenes = ['villa','apartments','offices'];
const pictures = [$('.scene picture')];
let position = 0;
async function showSlide(index) {
  position = (index + scenes.length) % scenes.length;
  const target = position;
  const name = scenes[target];
  if (!pictures[target]) {
    const picture = pictures[0].cloneNode(true);
    picture.className = '';
    const image = picture.querySelector('img');
    picture.querySelector('source').srcset = 'public/assets/'+name+'-small.webp 920w, public/assets/'+name+'.webp 1774w';
    image.src = 'public/assets/'+name+'.jpg';
    pictures[target] = picture;
    $('.scene').append(picture);
  }
  const picture = pictures[target];
  try { await picture.querySelector('img').decode(); }
  catch { return; }
  if (target !== position) return;
  $('.scene .current').classList.remove('current');
  picture.classList.add('current');
  $('.count b').textContent = '0'+(position+1);
  $('.count').style.setProperty('--progress',(position+1)/scenes.length);
}
$('.gallery').hidden = false;
document.querySelectorAll('.gallery button').forEach((button,index) => {
  button.onclick = () => showSlide(position + (index ? 1 : -1));
});

const mobile = matchMedia('(max-width:700px)');
function contactBar() {
  $('.mobile-contact').hidden = !mobile.matches || $('.intro').getBoundingClientRect().bottom > 0 ||
    $('#contact').getBoundingClientRect().top <= innerHeight;
}
addEventListener('scroll', contactBar, {passive:true});
addEventListener('resize', contactBar);
contactBar();

const form = $('form');
const result = $('#result');
const submit = $('form button');
function errorFor(field,message) {
  const id = field.name+'-error';
  locale.write(document.getElementById(id),message);
  field.setAttribute('aria-invalid',String(Boolean(message)));
  field.setAttribute('aria-describedby',id);
}
function errors(messages) {
  const fields = Object.keys(messages).map(name => form.elements.namedItem(name));
  for (const field of fields) errorFor(field,messages[field.name]);
  fields[0]?.focus();
  return fields.length;
}
form.noValidate = true;
form.addEventListener('input', e => {
  if (e.target.hasAttribute('aria-invalid')) errorFor(e.target,'');
  locale.write(result,'');
  $('#retry').hidden = true;
});
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (submit.matches(':disabled')) return;
  const data = new URLSearchParams(new FormData(form));
  const warnings = {};
  if (!data.get('name').trim()) warnings.name = 'Enter your name.';
  const phone = data.get('phone').trim().replace(/[०-९]/g, digit => String(digit.charCodeAt(0)-0x966));
  data.set('phone',phone);
  if (!/^\+?[0-9 -]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g,''))) warnings.phone = 'Enter a phone number with 7 to 15 digits.';
  if (!data.get('interest')) warnings.interest = 'Select an interest.';
  if (!form.elements.email.validity.valid) warnings.email = 'Check your email address.';
  if (errors(warnings)) return;
  submit.disabled = true;
  result.className = '';
  locale.write(result,'Submitting…');
  $('#retry').hidden = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(form.action,{method:'POST',body:data,headers:{Accept:'application/json'},signal:controller.signal});
    const reply = await response.json();
    if (reply.errors && errors(reply.errors)) { locale.write(result,''); return; }
    if (!response.ok || !reply.ok) throw new Error(reply.message);
    form.reset();
    locale.write(result,reply.message);
  } catch (err) {
    result.className = 'error';
    locale.write(result,err.message.startsWith('Too many') ? err.message : 'We couldn’t confirm delivery. Please retry or contact Devendra directly.');
    $('#retry').hidden = false;
  } finally {
    clearTimeout(timeout);
    submit.disabled = false;
  }
});

// Each document link also opens as a plain JPEG without JavaScript.
const viewer = $('#viewer');
const paper = $('.paper');
const documentImage = $('.paper img');
function zoomDocument(enlarged) {
  paper.classList.toggle('enlarged', enlarged);
  locale.write($('#zoom'), enlarged ? 'Fit to screen' : 'Zoom in');
  paper.scrollTo(0,0);
}
if (viewer.showModal) {
  document.querySelectorAll('[data-doc]').forEach(link => {
    link.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      $('#doc-title').textContent = documentImage.alt = link.dataset.doc;
      documentImage.src = $('#full').href = link.href;
      zoomDocument(false);
      viewer.showModal();
    });
  });
}
$('#zoom').onclick = () => zoomDocument(!paper.classList.contains('enlarged'));
documentImage.onclick = event => {
  if (paper.classList.contains('enlarged')) return zoomDocument(false);
  const scale = Math.min(paper.clientWidth/documentImage.naturalWidth, paper.clientHeight/documentImage.naturalHeight);
  const x = (event.offsetX-paper.clientWidth/2)/scale/documentImage.naturalWidth+.5;
  const y = (event.offsetY-paper.clientHeight/2)/scale/documentImage.naturalHeight+.5;
  zoomDocument(true);
  paper.scrollTo(x*documentImage.clientWidth-paper.clientWidth/2,y*documentImage.clientHeight-paper.clientHeight/2);
};
$('#dismiss').onclick = () => viewer.close();
viewer.addEventListener('click', e => {
  if (e.target === viewer) viewer.close();
});
