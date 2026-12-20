'use strict';
const locale = (() => {
  const url = new URL(location.href);
  let language = url.searchParams.get('lang');
  if (!['hi','en'].includes(language)) {
    try { language = localStorage.getItem('language'); } catch {}
  }
  const button = document.querySelector('.language');
  const bindings = [];
  const dynamic = new Map();
  const translate = key => language === 'hi' ? hindi[key] ?? key : key;

  // Keep the original nodes, event handlers, icons and any form input intact.
  function bind(original, write) {
    const key = original.trim().replace(/\s+/g,' ');
    if (!Object.hasOwn(hindi,key)) return;
    bindings.push(() => write(language === 'hi' ? original.replace(original.trim(),hindi[key]) : original));
  }
  const walker = document.createTreeWalker(document.documentElement,NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement.closest('script,style,textarea,.language,#zoom')) continue;
    bind(node.data, value => {node.data=value;});
  }
  for (const attr of ['alt','aria-label','placeholder','data-doc','content']) {
    for (const el of document.querySelectorAll('['+attr+']')) {
      bind(el.getAttribute(attr), value => el.setAttribute(attr,value));
    }
  }
  for (const link of document.querySelectorAll('a[href^="https://wa.me/"]')) {
    const target = new URL(link.href);
    bind(target.searchParams.get('text'), value => {
      target.searchParams.set('text',value);
      link.href=target.href;
    });
  }
  function write(el,message) {
    dynamic.set(el,message);
    el.textContent=translate(message);
  }
  function apply(next) {
    language = next === 'hi' ? 'hi' : 'en';
    document.documentElement.lang = language+'-IN';
    for (const update of bindings) update();
    for (const [el,message] of dynamic) el.textContent=translate(message);
    button.hidden=false;
    button.lang=language==='hi'?'en':'hi';
    button.querySelector('span').textContent=language==='hi'?'English':'हिन्दी';
    button.setAttribute('aria-label',language==='hi'?'Switch to English':'हिन्दी में देखें');
    try { localStorage.setItem('language',language); } catch {}
  }
  button.onclick = () => {
    apply(language === 'hi' ? 'en' : 'hi');
    const current = new URL(location.href);
    current.searchParams.set('lang',language);
    history.replaceState(null,'',current);
    window.dispatchEvent(new Event('resize'));
  };
  apply(language);
  return {write};
})();
