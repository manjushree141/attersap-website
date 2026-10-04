import './style.css';

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Lucide Icons
  if (window.lucide) {
    window.lucide.createIcons();
  }

  // --- 1. Read More / Show Less Accordions on Capabilities Cards ---
  const readMoreButtons = document.querySelectorAll('.read-more-btn');
  readMoreButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const parentCard = btn.closest('.tool-card');
      if (!parentCard) return;

      const content = parentCard.querySelector('.tool-more-content');
      const textSpan = btn.querySelector('.read-more-text');

      if (content) {
        const isOpen = content.classList.contains('open');
        if (isOpen) {
          content.classList.remove('open');
          if (textSpan) textSpan.textContent = 'Read More';
        } else {
          content.classList.add('open');
          if (textSpan) textSpan.textContent = 'Show Less';
        }
      }
    });
  });

  // --- 2. Interactive Paradigm Process Cycle (Stage Cards & Right Sidebar) ---
  const stageCards = document.querySelectorAll('.cycle-stage-card');
  const sidebarButtons = document.querySelectorAll('.cycle-sidebar-item');

  function setActiveStage(stageNum) {
    stageCards.forEach(card => {
      if (card.dataset.stage === stageNum) {
        card.classList.add('active');
        card.classList.add('border-yellow-400/50');
      } else {
        card.classList.remove('active');
        card.classList.remove('border-yellow-400/50');
      }
    });

    sidebarButtons.forEach(btn => {
      const label = btn.querySelector('.cycle-sidebar-label');
      if (btn.dataset.target === stageNum) {
        btn.classList.add('active');
        if (label) {
          label.classList.add('text-yellow-400', 'font-bold');
          label.classList.remove('text-zinc-400');
        }
      } else {
        btn.classList.remove('active');
        if (label) {
          label.classList.remove('text-yellow-400', 'font-bold');
          label.classList.add('text-zinc-400');
        }
      }
    });
  }

  stageCards.forEach(card => {
    card.addEventListener('click', () => {
      const stage = card.dataset.stage;
      if (stage) setActiveStage(stage);
    });
  });

  sidebarButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const stage = btn.dataset.target;
      if (stage) setActiveStage(stage);
    });
  });

  // Default active stage: 3 (matching mockup where Integration is highlighted)
  setActiveStage('3');

  // --- 3. Mobile Navigation Menu Drawer ---
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  const mobileNavLinks = document.querySelectorAll('.mobile-nav-link');

  if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });

    mobileNavLinks.forEach(link => {
      link.addEventListener('click', () => {
        mobileMenu.classList.add('hidden');
      });
    });
  }

  // --- 4. Interactive Scope & Cost Estimator ---
  let selectedBaseDays = 14;
  let selectedBaseCost = 2000;
  let selectedSpeedMultiplier = 1.0;

  const scopeBtns = document.querySelectorAll('.scope-btn');
  const featureCheckboxes = document.querySelectorAll('.feature-checkbox');
  const speedBtns = document.querySelectorAll('.speed-btn');
  const timeDisplay = document.getElementById('estimate-time');
  const priceDisplay = document.getElementById('estimate-price');

  function calculateEstimate() {
    let totalDays = selectedBaseDays;
    let totalCost = selectedBaseCost;

    featureCheckboxes.forEach(cb => {
      if (cb.checked) {
        totalDays += parseInt(cb.dataset.days || 0, 10);
        totalCost += parseInt(cb.dataset.cost || 0, 10);
      }
    });

    totalCost = Math.round(totalCost * selectedSpeedMultiplier);
    if (selectedSpeedMultiplier > 1.0) {
      totalDays = Math.max(7, Math.round(totalDays * 0.75));
    }

    if (timeDisplay) timeDisplay.textContent = `${totalDays} Days`;
    if (priceDisplay) priceDisplay.textContent = `$${totalCost.toLocaleString()}`;
  }

  scopeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      scopeBtns.forEach(b => {
        b.classList.remove('border-yellow-400', 'bg-yellow-400/10', 'text-yellow-400');
        b.classList.add('border-zinc-800', 'bg-zinc-900/60', 'text-zinc-400');
      });

      btn.classList.remove('border-zinc-800', 'bg-zinc-900/60', 'text-zinc-400');
      btn.classList.add('border-yellow-400', 'bg-yellow-400/10', 'text-yellow-400');

      selectedBaseDays = parseInt(btn.dataset.days, 10);
      selectedBaseCost = parseInt(btn.dataset.cost, 10);
      calculateEstimate();
    });
  });

  featureCheckboxes.forEach(cb => {
    cb.addEventListener('change', calculateEstimate);
  });

  speedBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      speedBtns.forEach(b => {
        b.classList.remove('border-yellow-400', 'bg-yellow-400/10', 'text-yellow-400');
        b.classList.add('border-zinc-800', 'bg-zinc-900/60', 'text-zinc-400');
      });

      btn.classList.remove('border-zinc-800', 'bg-zinc-900/60', 'text-zinc-400');
      btn.classList.add('border-yellow-400', 'bg-yellow-400/10', 'text-yellow-400');

      selectedSpeedMultiplier = parseFloat(btn.dataset.mult);
      calculateEstimate();
    });
  });

  calculateEstimate();

  // --- 5. Contact Form Handler ---
  const contactForm = document.getElementById('contact-form');
  const formSuccess = document.getElementById('form-success');
  const submitBtn = document.getElementById('submit-btn');

  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `
          <svg class="animate-spin -ml-1 mr-3 h-5 w-5 text-black" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span>Submitting Brief...</span>
        `;
      }

      setTimeout(() => {
        contactForm.reset();
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = `
            <span>Submit Automation Brief</span>
            <i data-lucide="arrow-right" class="w-4 h-4"></i>
          `;
          if (window.lucide) window.lucide.createIcons();
        }

        if (formSuccess) {
          formSuccess.classList.remove('hidden');
          formSuccess.classList.add('flex');
          setTimeout(() => {
            formSuccess.classList.add('hidden');
            formSuccess.classList.remove('flex');
          }, 6000);
        }
      }, 1000);
    });
  }
});
