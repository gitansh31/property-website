'use strict';
{
// Measure stationary hit boxes and move only the inner, decorative surfaces.
const magnets = [...document.querySelectorAll('.mag')];
const motion = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
let active, frame, pointer;
function reset() {
  cancelAnimationFrame(frame);
  frame = 0;
  if (active) active.style.transform = '';
  active = null;
}
function attract() {
  frame = 0;
  const {clientX:x, clientY:y} = pointer;
  let best = 72, next, dx, dy;
  for (const button of magnets) {
    if (button.disabled || button.matches(':focus-visible')) continue;
    const r = button.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
    const distance = Math.hypot(Math.max(0,r.left-x,x-r.right),Math.max(0,r.top-y,y-r.bottom));
    if (distance < best) {
      best = distance;
      next = button.firstElementChild;
      dx = x-r.left-r.width/2;
      dy = y-r.top-r.height/2;
    }
  }
  if (next !== active) reset();
  if (!next) return;
  active = next;
  const factor = (1-best/72)*6/Math.max(54,Math.hypot(dx,dy));
  active.style.transform = 'translate('+dx*factor+'px,'+dy*factor+'px)';
}
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || e.buttons || !motion.matches) return reset();
  pointer = e;
  if (!frame) frame = requestAnimationFrame(attract);
});
for (const type of ['scroll','resize','pointerdown','keydown','focusin','blur','submit']) {
  addEventListener(type, reset, {passive:true});
}
document.documentElement.addEventListener('pointerleave',reset);
motion.addEventListener('change',reset);

}
