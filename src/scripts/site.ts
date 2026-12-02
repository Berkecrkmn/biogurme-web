const menu = document.querySelector<HTMLDialogElement>('#mobile-menu-overlay');
const openMenu = document.querySelector<HTMLButtonElement>('#mobile-menu-trigger');
const closeMenu = document.querySelector<HTMLButtonElement>('#mobile-menu-close');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

if (menu && openMenu && closeMenu) {
  openMenu.addEventListener('click', () => {
    menu.showModal();
    openMenu.setAttribute('aria-expanded', 'true');
    closeMenu.focus();
  });
  closeMenu.addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => {
    openMenu.setAttribute('aria-expanded', 'false');
    openMenu.focus();
  });
  matchMedia('(min-width: 768px)').addEventListener('change', ({ matches }) => {
    if (matches && menu.open) menu.close();
  });
}

const carousel = document.querySelector<HTMLElement>('#product-carousel');
const slides = Array.from(carousel?.querySelectorAll<HTMLElement>('.product-slide') ?? []);
if (carousel && slides.length > 1) {
  const move = (direction: 1 | -1) => {
    const step = slides[1].offsetLeft - slides[0].offsetLeft;
    const maximum = carousel.scrollWidth - carousel.clientWidth;
    const current = carousel.scrollLeft;
    const atEdge = direction === 1 ? current >= maximum - 2 : current <= 2;
    const left = atEdge ? (direction === 1 ? 0 : maximum) : Math.min(maximum, Math.max(0, current + step * direction));
    carousel.scrollTo({ left, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  };
  document.querySelector('#products-next')?.addEventListener('click', () => move(1));
  document.querySelector('#products-prev')?.addEventListener('click', () => move(-1));
  carousel.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowRight' ? 1 : -1);
  });
}

const questions = document.querySelectorAll<HTMLButtonElement>('.faq-btn');
function setQuestion(button: HTMLButtonElement, open: boolean) {
  button.setAttribute('aria-expanded', String(open));
  document.getElementById(button.getAttribute('aria-controls') ?? '')?.classList.toggle('hidden', !open);
  button.closest('.faq-item')?.classList.toggle('is-open', open);
  button.querySelector('.faq-icon')?.classList.toggle('rotate-180', open);
}
for (const question of questions) {
  question.addEventListener('click', () => {
    const open = question.getAttribute('aria-expanded') !== 'true';
    for (const button of questions) setQuestion(button, button === question && open);
  });
}

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  for (const element of document.querySelectorAll<HTMLElement>('[data-aos]')) {
    if (element.getBoundingClientRect().top < window.innerHeight + 24) continue;
    const direction = element.dataset.aos;
    const duration = Number(element.dataset.aosDuration ?? 450);
    const delay = Number(element.dataset.aosDelay ?? 0);
    element.style.setProperty('--reveal-duration', `${Math.min(duration, 600)}ms`);
    element.style.setProperty('--reveal-delay', `${Math.min(delay, 120)}ms`);
    if (direction === 'fade-right' || direction === 'fade-left') {
      element.style.setProperty('--reveal-x', direction === 'fade-right' ? '-18px' : '18px');
      element.style.setProperty('--reveal-y', '0px');
    }
    element.classList.add('reveal', 'reveal-pending');
  }
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.classList.remove('reveal-pending');
      observer.unobserve(target);
    }
  }, { rootMargin: '0px 0px 96px 0px' });
  document.querySelectorAll('.reveal-pending').forEach(element => observer.observe(element));
}

const analytics = document.body.dataset.analytics;
if (analytics && /^G-[A-Z0-9]+$/.test(analytics)) {
  const loadAnalytics = () => {
    type AnalyticsWindow = Window & { dataLayer: unknown[]; gtag: (...args: unknown[]) => void };
    const analyticsWindow = window as unknown as AnalyticsWindow;
    analyticsWindow.dataLayer ||= [];
    analyticsWindow.gtag = function () { analyticsWindow.dataLayer.push(arguments); };
    analyticsWindow.gtag('js', new Date());
    analyticsWindow.gtag('config', analytics);
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analytics)}`;
    document.head.append(script);
  };
  const schedule = () => window.setTimeout(loadAnalytics, 1200);
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}
