document.addEventListener('DOMContentLoaded', () => {
  const navbar = document.querySelector('.navbar');
  const navLinks = document.querySelectorAll('.navbar-links a');
  const sections = document.querySelectorAll('section[id]');

  let lastScrollY = window.scrollY;
  const scrollThreshold = 10; // minimum movement to trigger hide/show

  function updateNavbar() {
    const currentScrollY = window.scrollY;

    // 1. Scrolled styling (elevation & backdrop)
    if (currentScrollY > 30) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }

    // 2. Hide on scroll down, show on scroll up
    if (currentScrollY <= 0) {
      // At the very top: always show navbar
      navbar.classList.remove('hidden');
      lastScrollY = 0;
    } else if (Math.abs(currentScrollY - lastScrollY) > scrollThreshold) {
      if (currentScrollY > lastScrollY && currentScrollY > navbar.offsetHeight) {
        // Scrolling DOWN past navbar height -> hide
        navbar.classList.add('hidden');
      } else {
        // Scrolling UP -> reveal
        navbar.classList.remove('hidden');
      }
      lastScrollY = currentScrollY;
    }

    // 3. Scrollspy - Highlight active nav item based on section in viewport
    const scrollPosition = currentScrollY + navbar.offsetHeight + 60;
    let currentSectionId = '';

    // Check if user has reached bottom of page
    if (window.innerHeight + Math.ceil(currentScrollY) >= document.documentElement.scrollHeight - 50) {
      if (sections.length > 0) {
        currentSectionId = sections[sections.length - 1].getAttribute('id');
      }
    } else {
      sections.forEach(section => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        if (scrollPosition >= top && scrollPosition < top + height) {
          currentSectionId = section.getAttribute('id');
        }
      });
    }

    // Update active class on links
    navLinks.forEach(link => {
      const href = link.getAttribute('href');
      if (href === `#${currentSectionId}`) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  // Ensure navbar shows when clicking any nav link
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      navbar.classList.remove('hidden');
    });
  });

  window.addEventListener('scroll', updateNavbar, { passive: true });
  updateNavbar(); // initial check
});
