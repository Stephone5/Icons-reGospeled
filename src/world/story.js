import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

function mountStory() {
  const video = document.querySelector('[data-story-video]');
  const film = document.querySelector('.film');
  if (!video || !film) return () => {};

  const coarse = matchMedia('(pointer: coarse)').matches;
  let primed = !coarse;
  let want = 0;
  let queued = false;
  let duration = 10;

  const seek = (time) => {
    if (!primed) return;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const next = Math.max(0, Math.min(duration - 0.001, time));
    if (Math.abs(video.currentTime - next) < 0.03) return;
    try { video.currentTime = next; } catch (err) {}
  };

  const requestSeek = (time) => {
    want = time;
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      seek(want);
    });
  };

  const readDuration = () => {
    if (Number.isFinite(video.duration) && video.duration > 0) duration = video.duration;
  };

  const prime = () => {
    if (primed) return;
    primed = true;
    const play = video.play();
    if (play && play.then) play.then(() => video.pause()).catch(() => {});
    seek(want);
  };

  if (coarse) {
    window.addEventListener('touchstart', prime, { once: true, passive: true });
    window.addEventListener('pointerdown', prime, { once: true, passive: true });
  }

  video.addEventListener('loadedmetadata', () => {
    readDuration();
    requestSeek(want);
  });
  readDuration();

  gsap.registerPlugin(ScrollTrigger);
  const trigger = ScrollTrigger.create({
    trigger: film,
    start: 'top top',
    end: 'bottom bottom',
    scrub: 0.5,
    invalidateOnRefresh: true,
    onUpdate: (self) => {
      if (document.documentElement.classList.contains('popup-lock')) return;
      readDuration();
      requestSeek(self.progress * duration);
    },
  });

  const onScroll = () => {
    if (document.documentElement.classList.contains('popup-lock')) return;
    ScrollTrigger.update();
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  const onUnlock = () => {
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      ScrollTrigger.update();
    });
  };
  document.addEventListener('irg-popup-unlock', onUnlock);

  let refreshTimer = 0;
  const onResize = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 140);
  };
  window.addEventListener('resize', onResize);
  window.visualViewport?.addEventListener('resize', onResize);

  return () => {
    clearTimeout(refreshTimer);
    window.removeEventListener('resize', onResize);
    window.visualViewport?.removeEventListener('resize', onResize);
    window.removeEventListener('scroll', onScroll);
    document.removeEventListener('irg-popup-unlock', onUnlock);
    trigger.kill();
  };
}

export { mountStory };
