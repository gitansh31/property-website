(() => {
  const header = document.querySelector('header');
  const menu = header.querySelector('.menu');
  const nav = header.querySelector('nav');
  const compact = matchMedia('(max-width: 960px)');
  const sections = [...nav.querySelectorAll('a[href^="#"]')].map(link =>
    ({link, target: document.querySelector(link.hash)}));

  function update() {
    header.classList.toggle('scrolled', scrollY > 0);
    const edge = header.offsetHeight + 12;
    const active = sections.filter(item => item.target.getBoundingClientRect().top <= edge).pop();
    for (const item of sections) {
      if (active === item) item.link.setAttribute('aria-current','location');
      else item.link.removeAttribute('aria-current');
    }
  }
  function expand(open) {
    menu.setAttribute('aria-expanded', String(open));
    header.classList.toggle('expanded',open);
  }
  menu.hidden = false;
  header.classList.add('interactive');
  menu.onclick = () => expand(!header.classList.contains('expanded'));
  document.addEventListener('click', e => {
    if (!header.contains(e.target) || e.target.closest('a')) expand(false);
  });
  header.addEventListener('focusout', e => {
    if (e.relatedTarget && !header.contains(e.relatedTarget)) expand(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('expanded')) {
      expand(false);
      menu.focus();
    }
  });
  compact.onchange = () => expand(false);
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update);
  update();
})();
