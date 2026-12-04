/**
 * Portfolio interactive behaviors:
 * - Responsive header measurement & native Popover navigation sync
 * - CSS Scrollspy aria-current sync with IntersectionObserver fallback
 * - Scroll reveal fallback for browsers without view() timeline
 * - Accessible project category filtering
 * - Copy-to-clipboard & post-interaction form validation
 */

if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {
    // Graceful no-op when offline
  });
}

function initResponsiveNav() {
  const header = document.getElementById('site-header');
  const inner = document.getElementById('header-inner');
  const menuButton = document.getElementById('menu-button');
  const menu = document.getElementById('site-menu');
  if (!header || !inner || !menuButton || !menu) return;

  let lastCollapsedWidth = 0;

  const isPopoverOpen = (el) => {
    try {
      return el.matches(':popover-open');
    } catch {
      return el.classList.contains(':popover-open');
    }
  };

  const updateLayout = () => {
    const isCurrentlyWide = header.classList.contains('is-wide');
    const currentWidth = header.getBoundingClientRect().width;

    // Avoid thrashing while collapsed unless the header actually grew wider
    if (!isCurrentlyWide && lastCollapsedWidth && currentWidth <= lastCollapsedWidth) {
      return;
    }

    const wasOpen = !isCurrentlyWide && isPopoverOpen(menu);
    if (wasOpen && typeof menu.hidePopover === 'function') {
      menu.hidePopover();
    }

    header.classList.add('is-measuring', 'is-wide');
    menu.removeAttribute('popover');

    const fitsInline = inner.scrollWidth <= inner.clientWidth + 1;

    if (fitsInline) {
      lastCollapsedWidth = 0;
      menuButton.setAttribute('aria-expanded', 'false');
    } else {
      header.classList.remove('is-wide');
      menu.setAttribute('popover', 'auto');
      lastCollapsedWidth = currentWidth;
      if (wasOpen && typeof menu.showPopover === 'function') {
        menu.showPopover();
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove('is-measuring');
    });
  };

  menu.addEventListener('toggle', (event) => {
    menuButton.setAttribute('aria-expanded', event.newState === 'open' ? 'true' : 'false');
  });

  menu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      if (!header.classList.contains('is-wide') && isPopoverOpen(menu) && typeof menu.hidePopover === 'function') {
        menu.hidePopover();
      }
    });
  });

  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(() => updateLayout());
    ro.observe(header);
    ro.observe(menu);
  } else {
    window.addEventListener('resize', updateLayout);
  }

  updateLayout();
}

function initScrollspy() {
  const navLinks = Array.from(document.querySelectorAll('#site-menu a[href^="#"]'));
  if (!navLinks.length) return;

  if (CSS.supports('scroll-target-group: auto')) {
    const syncAriaCurrent = () => {
      const active = document.querySelector('#site-menu a:target-current');
      navLinks.forEach((link) => {
        link.setAttribute('aria-current', link === active ? 'true' : 'false');
      });
    };
    syncAriaCurrent();
    document.addEventListener('scrollend', syncAriaCurrent, { passive: true });
    return;
  }

  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  if (!('IntersectionObserver' in window) || !sections.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.find((entry) => entry.isIntersecting);
      if (!visible) return;
      const id = visible.target.getAttribute('id');
      navLinks.forEach((link) => {
        const isCurrent = link.getAttribute('href') === `#${id}`;
        link.classList.toggle('target-current', isCurrent);
        link.setAttribute('aria-current', isCurrent ? 'true' : 'false');
      });
    },
    { rootMargin: '-45% 0px -45% 0px', threshold: 0 }
  );

  sections.forEach((section) => observer.observe(section));
}

function initScrollRevealFallback() {
  const supportsTimeline = CSS.supports('(animation-timeline: view()) and (animation-range: entry)');
  const allowsMotion = matchMedia('(prefers-reduced-motion: no-preference)').matches;
  if (supportsTimeline || !allowsMotion || !('IntersectionObserver' in window)) return;

  const targets = document.querySelectorAll('.reveal');
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
  );

  targets.forEach((el) => {
    el.classList.add('reveal-fallback');
    observer.observe(el);
  });
}

function initProjectFilters() {
  const buttons = Array.from(document.querySelectorAll('.filter-btn'));
  const cards = Array.from(document.querySelectorAll('#projects-grid .project-card'));
  const statusEl = document.getElementById('filter-status');
  if (!buttons.length || !cards.length) return;

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter || 'all';
      buttons.forEach((btn) => {
        btn.setAttribute('aria-pressed', btn === button ? 'true' : 'false');
      });

      let shownCount = 0;
      cards.forEach((card) => {
        const matches = filter === 'all' || card.dataset.category === filter;
        card.hidden = !matches;
        if (matches) shownCount += 1;
      });

      if (statusEl) {
        statusEl.textContent = `Showing ${shownCount} ${shownCount === 1 ? 'project' : 'projects'}`;
      }
    });
  });
}

function initCopyEmail() {
  const copyBtn = document.getElementById('copy-email-btn');
  const feedback = document.getElementById('copy-feedback');
  if (!copyBtn || !feedback) return;

  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email || 'nirony2002@gmail.com';
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(email);
      } else {
        const temp = document.createElement('textarea');
        temp.value = email;
        temp.setAttribute('readonly', '');
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.appendChild(temp);
        temp.select();
        document.execCommand('copy');
        temp.remove();
      }
      feedback.textContent = `Copied ${email} to clipboard.`;
      copyBtn.textContent = 'Copied';
      setTimeout(() => {
        copyBtn.textContent = 'Copy';
      }, 2200);
    } catch {
      feedback.textContent = `Email address: ${email}`;
    }
  });
}

function initContactForm() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  if (!form) return;

  const controls = Array.from(form.querySelectorAll('input, textarea'));
  const stateMap = new WeakMap();
  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');

  const linkError = (field, showError) => {
    const errorId = field.dataset.error;
    if (!errorId) return;
    const ids = (field.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (showError) ids.push(errorId);
    if (ids.length) field.setAttribute('aria-describedby', ids.join(' '));
    else field.removeAttribute('aria-describedby');
  };

  const syncFieldState = (field) => {
    const valid = field.validity.valid;
    field.setAttribute('aria-invalid', valid ? 'false' : 'true');
    field.dataset.valid = valid ? 'true' : 'false';
    linkError(field, !valid);

    if (!supportsUserInvalid) {
      field.classList.toggle('user-invalid-fallback', !valid);
      field.classList.toggle('user-valid-fallback', valid);
    }
  };

  controls.forEach((field) => {
    field.setAttribute('aria-invalid', 'false');

    field.addEventListener('blur', () => {
      const state = stateMap.get(field) || { interacted: false, blurred: false };
      state.blurred = true;
      stateMap.set(field, state);
      if (state.interacted) {
        syncFieldState(field);
      }
    });

    field.addEventListener('input', () => {
      const state = stateMap.get(field) || { interacted: false, blurred: false };
      state.interacted = true;
      stateMap.set(field, state);
      if (state.blurred || field.getAttribute('aria-invalid') === 'true') {
        syncFieldState(field);
      }
    });
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    let firstInvalid = null;

    controls.forEach((field) => {
      stateMap.set(field, { interacted: true, blurred: true });
      syncFieldState(field);
      if (!field.validity.valid && !firstInvalid) {
        firstInvalid = field;
      }
    });

    if (firstInvalid) {
      if (status) {
        status.textContent = 'Please fix the highlighted fields before sending.';
      }
      firstInvalid.focus();
      return;
    }

    const formData = new FormData(form);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const message = String(formData.get('message') || '').trim();

    const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
    const mailtoUrl = `mailto:nirony2002@gmail.com?subject=${subject}&body=${body}`;

    if (status) {
      status.textContent = 'Opening your email client with the composed message...';
    }
    window.location.href = mailtoUrl;
  });
}

initResponsiveNav();
initScrollspy();
initScrollRevealFallback();
initProjectFilters();
initCopyEmail();
initContactForm();
