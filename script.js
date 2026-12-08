/* ==========================================================================
   Portfolio Studio — interaction layer
   ========================================================================== */

(() => {
  'use strict';

  const root = document.documentElement;
  const body = document.body;

  // ------------------------------------------------------------------------
  // Persistent light / dark mode
  // ------------------------------------------------------------------------
  const themeToggle = document.querySelector('.theme-toggle');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');

  const syncThemeControls = () => {
    const isLight = root.dataset.theme === 'light';
    themeToggle?.setAttribute('aria-pressed', String(isLight));
    themeToggle?.setAttribute('aria-label', isLight ? 'Switch to dark mode' : 'Switch to light mode');
    if (themeColorMeta) themeColorMeta.setAttribute('content', isLight ? '#fafafa' : '#0b0f19');
  };

  themeToggle?.addEventListener('click', () => {
    const nextTheme = root.dataset.theme === 'light' ? 'dark' : 'light';
    root.dataset.theme = nextTheme;
    localStorage.setItem('portfolio-theme', nextTheme);
    syncThemeControls();
  });
  syncThemeControls();

  // ------------------------------------------------------------------------
  // Mobile navigation with close-on-selection behavior
  // ------------------------------------------------------------------------
  const navToggle = document.querySelector('.nav-toggle');
  const primaryNav = document.querySelector('.primary-nav');
  const navLinks = [...document.querySelectorAll('.nav-link')];

  const setNavOpen = (isOpen) => {
    navToggle?.setAttribute('aria-expanded', String(isOpen));
    navToggle?.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
    primaryNav?.classList.toggle('is-open', isOpen);
    body.classList.toggle('nav-is-open', isOpen);
  };

  navToggle?.addEventListener('click', () => {
    setNavOpen(navToggle.getAttribute('aria-expanded') !== 'true');
  });
  navLinks.forEach((link) => link.addEventListener('click', () => setNavOpen(false)));
  window.addEventListener('resize', () => {
    if (window.innerWidth >= 700) setNavOpen(false);
  });

  // ------------------------------------------------------------------------
  // Project filter with a short fade-out / reflow transition
  // ------------------------------------------------------------------------
  const filterButtons = [...document.querySelectorAll('.filter-button')];
  const projectCards = [...document.querySelectorAll('.project-card')];
  let filterTimer;

  const applyFilter = (filter) => {
    window.clearTimeout(filterTimer);
    projectCards.forEach((card) => {
      card.classList.add('is-filtered');
      card.classList.toggle('is-hidden', false);
    });

    filterTimer = window.setTimeout(() => {
      projectCards.forEach((card) => {
        const shouldShow = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-hidden', !shouldShow);
        if (shouldShow) requestAnimationFrame(() => card.classList.remove('is-filtered'));
      });
    }, 150);
  };

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter;
      filterButtons.forEach((item) => {
        const isActive = item === button;
        item.classList.toggle('is-active', isActive);
        item.setAttribute('aria-pressed', String(isActive));
      });
      applyFilter(filter);
    });
  });

  // ------------------------------------------------------------------------
  // Native scroll reveal
  // ------------------------------------------------------------------------
  const revealItems = [...document.querySelectorAll('.reveal')];
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -50px' });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  // ------------------------------------------------------------------------
  // Active navigation link / scroll-spy
  // ------------------------------------------------------------------------
  const sections = navLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  const setActiveLink = (id) => {
    navLinks.forEach((link) => link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`));
  };

  if ('IntersectionObserver' in window) {
    const spyObserver = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible[0]) setActiveLink(visible[0].target.id);
    }, { rootMargin: '-25% 0px -60% 0px', threshold: [0, .2, .5, 1] });
    sections.forEach((section) => spyObserver.observe(section));
  }

  const siteHeader = document.querySelector('.site-header');
  const updateHeader = () => siteHeader?.classList.toggle('is-scrolled', window.scrollY > 12);
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  // ------------------------------------------------------------------------
  // One-click copy email with accessible toast feedback
  // ------------------------------------------------------------------------
  const toast = document.querySelector('.toast');
  let toastTimeout;
  const showToast = (message) => {
    const toastMessage = toast?.querySelector('.toast-message');
    if (toastMessage) toastMessage.textContent = message;
    toast?.classList.add('is-visible');
    toast?.setAttribute('aria-hidden', 'false');
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => {
      toast?.classList.remove('is-visible');
      toast?.setAttribute('aria-hidden', 'true');
    }, 2600);
  };

  document.querySelector('[data-copy-email]')?.addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const email = button.dataset.copyEmail;
    try {
      await navigator.clipboard.writeText(email);
      showToast('Email copied to clipboard');
    } catch {
      showToast(email);
    }
  });

  // ------------------------------------------------------------------------
  // Contact form: simple client-side validation and polite feedback
  // ------------------------------------------------------------------------
  const form = document.querySelector('.contact-form');
  const status = form?.querySelector('.form-status');
  const requiredFields = ['name', 'email', 'message'];
  const messages = { name: 'Please share your name.', email: 'Please enter a valid email.', message: 'A short note helps me understand the project.' };

  const validateField = (field) => {
    const error = form.querySelector(`[data-error-for="${field.name}"]`);
    const wrapper = field.closest('.field');
    let message = '';
    if (!field.value.trim()) message = messages[field.name];
    if (field.name === 'email' && field.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim())) message = messages.email;
    wrapper?.classList.toggle('has-error', Boolean(message));
    if (error) error.textContent = message;
    field.setAttribute('aria-invalid', String(Boolean(message)));
    return !message;
  };

  form?.querySelectorAll('input, textarea').forEach((field) => {
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      if (field.closest('.field')?.classList.contains('has-error')) validateField(field);
    });
  });

  form?.addEventListener('submit', (event) => {
    event.preventDefault();
    const fields = requiredFields.map((name) => form.elements[name]);
    const isValid = fields.map(validateField).every(Boolean);
    if (!isValid) {
      status.textContent = 'Please check the highlighted fields and try again.';
      return;
    }

    const [name, email, message] = fields.map((field) => field.value.trim());
    const recipient = form.dataset.recipient;
    const subject = encodeURIComponent(`Portfolio message from ${name}`);
    const bodyText = `Name: ${name}\nReply email: ${email}\n\n${message}`;
    const body = encodeURIComponent(bodyText);

    status.textContent = 'Opening your email app with the message ready. Review it there, then send.';
    window.location.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
  });

  const year = document.querySelector('#current-year');
  if (year) year.textContent = new Date().getFullYear();
})();
