// 접힘 항목: 부드럽게 열고 닫기, 같은 묶음 안에서는 한 번에 하나만 열림
const groups = ['.why', '.faq'].map((sel) => [...document.querySelectorAll(`${sel} details`)]);
const items = groups.flat();
const state = new Map(items.map((item) => [item, { opening: item.open, animation: null }]));

function setOpen(item, open) {
  const s = state.get(item);
  const summary = item.querySelector('summary');
  const from = item.offsetHeight;               // 애니메이션 중이면 현재 높이에서 이어감
  s.opening = open;
  s.animation?.cancel();
  s.animation = null;

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    item.open = open;
    return;
  }

  item.open = true;
  item.classList.toggle('closing', !open);
  const style = getComputedStyle(item);
  const closed = summary.offsetHeight + parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
  const to = open ? item.offsetHeight : closed;

  item.style.overflow = 'hidden';
  s.animation = item.animate(
    { height: [`${from}px`, `${to}px`] },
    { duration: 420, easing: 'cubic-bezier(.2, .7, .2, 1)' }
  );
  s.animation.onfinish = () => {
    item.open = open;
    item.classList.remove('closing');
    item.style.overflow = '';
    s.animation = null;
  };
}

groups.forEach((group) => group.forEach((item) => {
  item.querySelector('summary').addEventListener('click', (event) => {
    event.preventDefault();
    const open = !state.get(item).opening;
    if (open) group.forEach((other) => other !== item && state.get(other).opening && setOpen(other, false));
    setOpen(item, open);
  });
}));

// Built on Trust 캐러셀 화살표
const track = document.querySelector('.tc-track');
if (track) {
  const [prev, next] = document.querySelectorAll('.tc-nav button');
  const update = () => {
    prev.disabled = track.scrollLeft < 8;
    next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 8;
  };
  [prev, next].forEach((button) => button.addEventListener('click', () => {
    track.scrollBy({ left: Number(button.dataset.dir) * 316, behavior: 'smooth' });
  }));
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
}

// 히어로 캐러셀: 자동 넘김, 드래그, 옆 사진 클릭, 마우스 따라 살짝 움직임
const slider = document.querySelector('.slider');
if (slider) {
  const track = slider.querySelector('.hs-track');
  const slides = [...track.children];
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0, start = null, moved = 0;
  let hovering = false, elapsed = 0;

  const render = () => {
    slides.forEach((slide, i) => {
      let pos = (i - current + slides.length) % slides.length;
      if (pos === slides.length - 1) pos = -1;
      // 반대편으로 돌아가는 장은 화면을 가로지르지 않게 바로 이동
      slide.classList.toggle('jump', Math.abs(pos - Number(slide.dataset.pos || pos)) > 1);
      slide.dataset.pos = pos;
      slide.style.setProperty('--pos', pos);
      slide.style.removeProperty('--px');
      slide.style.removeProperty('--py');
      slide.toggleAttribute('data-far', pos > 1);
      slide.classList.toggle('is-active', pos === 0);
      slide.setAttribute('aria-hidden', pos !== 0);
    });
    elapsed = 0;
  };
  const go = (step) => { current = (current + step + slides.length) % slides.length; render(); };

  // 5초마다 자동으로 넘김 (마우스를 올렸거나 탭이 숨겨지면 시간이 흐르지 않음)
  setInterval(() => {
    if (still || hovering || start !== null || document.hidden) return;
    elapsed += 100;
    if (elapsed >= 5000) go(1);
  }, 100);

  track.addEventListener('pointerdown', (event) => {
    start = event.clientX; moved = 0;
    track.setPointerCapture(event.pointerId);
  });
  track.addEventListener('pointermove', (event) => {
    if (start !== null) {
      moved = event.clientX - start;
      if (Math.abs(moved) > 5) track.classList.add('dragging');
      track.style.setProperty('--drag', `${moved}px`);
    } else if (!still && event.pointerType === 'mouse') {
      const active = slides[current], box = track.getBoundingClientRect();
      active.style.setProperty('--px', `${(0.5 - (event.clientX - box.left) / box.width) * 16}px`);
      active.style.setProperty('--py', `${(0.5 - (event.clientY - box.top) / box.height) * 12}px`);
    }
  });
  const release = (event) => {
    if (start === null) return;
    start = null;
    track.classList.remove('dragging');
    track.style.removeProperty('--drag');
    if (Math.abs(moved) > 60) go(moved < 0 ? 1 : -1);
    else if (event.type === 'pointerup' && Math.abs(moved) <= 5) {
      // 양옆 사진을 누르면 그쪽으로
      const box = track.getBoundingClientRect();
      if (event.clientX < box.left) go(-1);
      else if (event.clientX > box.right) go(1);
    }
  };
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);
  slider.addEventListener('mouseenter', () => { hovering = true; });
  slider.addEventListener('mouseleave', () => { hovering = false; });

  render();
}

// Ready for your glow up?: 화면에 들어올 때 차례로 페이드인
const cta = document.querySelector('.cta');
if (cta && 'IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  cta.classList.add('fade');
  new IntersectionObserver((entries, observer) => {
    if (!entries[0].isIntersecting) return;
    cta.classList.add('in');
    observer.disconnect();
  }, { threshold: 0.3 }).observe(cta);
}

// 섹션 제목: 화면에 들어올 때 살짝 페이드인
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const heads = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      heads.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.pricing > h2, .pricing-sub, .why-head, .tc-head, .people > .narrow, .faq-head').forEach((head) => {
    head.classList.add('soft-fade');
    heads.observe(head);
  });
}

// CTA 배경: 마우스 반대 방향으로 살짝 이동
const scene = document.querySelector('.cta');
if (scene && window.matchMedia('(hover: hover)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  scene.addEventListener('pointermove', (event) => {
    const box = scene.getBoundingClientRect();
    scene.style.setProperty('--bx', `${(0.5 - (event.clientX - box.left) / box.width) * 14}px`);
    scene.style.setProperty('--by', `${(0.5 - (event.clientY - box.top) / box.height) * 10}px`);
  });
  scene.addEventListener('pointerleave', () => {
    scene.style.removeProperty('--bx');
    scene.style.removeProperty('--by');
  });
}

// 군중 사진: 스크롤에 따라 천천히 확대, 마우스 주변만 핑크로
const frame = document.querySelector('.crowd-frame');
if (frame) {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const zoom = () => {
      const box = frame.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (window.innerHeight - box.top) / (window.innerHeight + box.height)));
      frame.style.setProperty('--zoom', (1 + progress * 0.15).toFixed(3));
    };
    window.addEventListener('scroll', zoom, { passive: true });
    window.addEventListener('resize', zoom);
    zoom();
  }
  frame.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const box = frame.getBoundingClientRect();
    frame.style.setProperty('--x', `${event.clientX - box.left}px`);
    frame.style.setProperty('--y', `${event.clientY - box.top}px`);
    frame.style.setProperty('--r', '90px');
  });
  frame.addEventListener('pointerleave', () => frame.style.setProperty('--r', '0px'));
}
