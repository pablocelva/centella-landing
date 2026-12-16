declare global {
  interface Window {
    __centellaCarouselCleanups?: Array<() => void>;
    __centellaCarouselInitialized?: boolean;
  }
}

function cleanupAllCarousels(): void {
  if (window.__centellaCarouselCleanups) {
    window.__centellaCarouselCleanups.forEach((cleanup) => {
      try {
        cleanup();
      } catch {
        // ignore cleanup errors on detached nodes
      }
    });
  }
  window.__centellaCarouselCleanups = [];
}

function setupCarousels(): void {
  cleanupAllCarousels();

  const carousels = document.querySelectorAll<HTMLElement>('[data-projects-carousel]');
  if (!carousels.length) return;

  carousels.forEach((carousel) => {
    const wrapper = carousel.querySelector<HTMLElement>('[data-carousel-wrapper]');
    const firstGroup = carousel.querySelector<HTMLElement>('[data-carousel-group]');
    const toggleBtn = carousel.querySelector<HTMLButtonElement>('[data-carousel-toggle]');
    const reverseBtn = carousel.querySelector<HTMLButtonElement>('[data-carousel-reverse]');

    if (!wrapper || !firstGroup) return;

    let isManualPaused = false;
    let isHovered = false;
    let isTouching = false;
    let isDragging = false;
    let isPointerDown = false;
    let isRealDrag = false;
    let isInViewport = true;
    let direction = 1;
    const speed = 0.75;
    let cachedGroupWidth = firstGroup.offsetWidth || 0;

    let dragResumeTimeout: ReturnType<typeof setTimeout> | undefined;
    let touchResumeTimeout: ReturnType<typeof setTimeout> | undefined;

    function initScrollPos(): void {
      if (!wrapper || !firstGroup) return;
      cachedGroupWidth = firstGroup.offsetWidth || 0;
      if (cachedGroupWidth > 0) {
        if (wrapper.scrollLeft < cachedGroupWidth || wrapper.scrollLeft >= 2 * cachedGroupWidth) {
          wrapper.scrollLeft = cachedGroupWidth;
        }
      }
    }

    initScrollPos();

    let resizeObserver: ResizeObserver | null = null;
    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(() => {
        cachedGroupWidth = firstGroup.offsetWidth || 0;
        if (
          cachedGroupWidth > 0 &&
          (wrapper.scrollLeft < cachedGroupWidth || wrapper.scrollLeft >= 2 * cachedGroupWidth)
        ) {
          wrapper.scrollLeft = cachedGroupWidth;
        }
      });
      resizeObserver.observe(firstGroup);
    }

    let intersectionObserver: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      intersectionObserver = new IntersectionObserver((entries) => {
        if (entries[0]) {
          isInViewport = entries[0].isIntersecting;
        }
      });
      intersectionObserver.observe(carousel);
    }

    function normalizeScroll(): void {
      if (!wrapper || cachedGroupWidth <= 0) return;
      if (wrapper.scrollLeft >= 2 * cachedGroupWidth) {
        wrapper.scrollLeft -= cachedGroupWidth;
      } else if (wrapper.scrollLeft < cachedGroupWidth) {
        wrapper.scrollLeft += cachedGroupWidth;
      }
    }

    function onScroll(): void {
      normalizeScroll();
    }
    wrapper.addEventListener('scroll', onScroll, { passive: true });

    let startX = 0;
    let startY = 0;
    let lastX = 0;

    function onPointerDown(e: PointerEvent): void {
      if (e.button !== 0) return;
      isPointerDown = true;
      isRealDrag = false;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      if (dragResumeTimeout) clearTimeout(dragResumeTimeout);
    }

    function onPointerMove(e: PointerEvent): void {
      if (!isPointerDown || !wrapper) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;

      if (!isRealDrag) {
        const dist = Math.hypot(e.clientX - startX, e.clientY - startY);
        if (dist > 8) {
          isRealDrag = true;
          isDragging = true;
          wrapper.setAttribute('data-dragging', 'true');
        }
      }

      if (isRealDrag) {
        wrapper.scrollLeft -= dx;
        normalizeScroll();
      }
    }

    function stopDragging(): void {
      if (!isPointerDown || !wrapper) return;
      isPointerDown = false;
      wrapper.removeAttribute('data-dragging');
      if (isRealDrag) {
        dragResumeTimeout = setTimeout(() => {
          isDragging = false;
          isRealDrag = false;
        }, 1200);
      } else {
        isDragging = false;
      }
    }

    wrapper.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);

    function onClick(e: MouseEvent): void {
      if (isRealDrag) {
        e.preventDefault();
        e.stopPropagation();
        isRealDrag = false;
      }
    }
    wrapper.addEventListener('click', onClick, true);

    function onTouchStart(): void {
      isTouching = true;
      if (touchResumeTimeout) clearTimeout(touchResumeTimeout);
    }
    function onTouchEnd(): void {
      touchResumeTimeout = setTimeout(() => {
        isTouching = false;
      }, 1800);
    }
    wrapper.addEventListener('touchstart', onTouchStart, { passive: true });
    wrapper.addEventListener('touchend', onTouchEnd, { passive: true });

    function onPointerEnter(e: PointerEvent): void {
      if (e.pointerType === 'mouse') isHovered = true;
    }
    function onPointerLeave(e: PointerEvent): void {
      if (e.pointerType === 'mouse') isHovered = false;
    }
    wrapper.addEventListener('pointerenter', onPointerEnter);
    wrapper.addEventListener('pointerleave', onPointerLeave);

    function onToggleClick(): void {
      isManualPaused = !isManualPaused;
      if (toggleBtn) toggleBtn.textContent = isManualPaused ? '[▶]' : '[⏹]';
    }
    toggleBtn?.addEventListener('click', onToggleClick);

    function onReverseClick(): void {
      direction = -direction;
      if (reverseBtn) reverseBtn.textContent = '[⇄]';
    }
    reverseBtn?.addEventListener('click', onReverseClick);

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      isManualPaused = true;
      if (toggleBtn) toggleBtn.textContent = '[▶]';
    }

    let lastTime = performance.now();
    let animFrameId = 0;

    function tick(now: number): void {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const shouldAutoScroll =
        isInViewport && !isManualPaused && !isHovered && !isTouching && !isDragging;

      if (shouldAutoScroll && cachedGroupWidth > 0 && wrapper) {
        const delta = speed * 60 * dt * direction;
        wrapper.scrollLeft += delta;
        normalizeScroll();
      }

      animFrameId = requestAnimationFrame(tick);
    }

    animFrameId = requestAnimationFrame(tick);

    window.__centellaCarouselCleanups?.push(() => {
      cancelAnimationFrame(animFrameId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      if (dragResumeTimeout) clearTimeout(dragResumeTimeout);
      if (touchResumeTimeout) clearTimeout(touchResumeTimeout);
      wrapper.removeEventListener('scroll', onScroll);
      wrapper.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', stopDragging);
      window.removeEventListener('pointercancel', stopDragging);
      wrapper.removeEventListener('click', onClick, true);
      wrapper.removeEventListener('touchstart', onTouchStart);
      wrapper.removeEventListener('touchend', onTouchEnd);
      wrapper.removeEventListener('pointerenter', onPointerEnter);
      wrapper.removeEventListener('pointerleave', onPointerLeave);
      toggleBtn?.removeEventListener('click', onToggleClick);
      reverseBtn?.removeEventListener('click', onReverseClick);
    });
  });
}

export function initProjectsCarousel(): void {
  if (!window.__centellaCarouselInitialized) {
    window.__centellaCarouselInitialized = true;
    document.addEventListener('astro:before-preparation', cleanupAllCarousels);
    document.addEventListener('astro:page-load', setupCarousels);
  }

  if (document.readyState === 'interactive' || document.readyState === 'complete') {
    setupCarousels();
  } else {
    document.addEventListener('DOMContentLoaded', setupCarousels, { once: true });
  }
}
