/* ============================================================
   RADHIKA CHHANGANI — PORTFOLIO JS
   ============================================================ */

(function () {
  "use strict";

  /* ---- PRELOADER ---- */
  window.addEventListener("load", () => {
    setTimeout(() => {
      const pre = document.getElementById("preloader");
      if (pre) pre.classList.add("done");
    }, 1900);
  });

  /* ---- CURSOR GLOW ---- */
  const glow = document.getElementById("cursorGlow");
  let mouseX = 0, mouseY = 0;
  let glowX = 0, glowY = 0;
  const dotEl = document.createElement("div");
  dotEl.style.cssText = `
    position:fixed;pointer-events:none;z-index:9999;
    width:8px;height:8px;background:#c9a96e;border-radius:50%;
    transform:translate(-50%,-50%);top:0;left:0;
    transition:transform 0.1s ease;mix-blend-mode:screen;
  `;
  document.body.appendChild(dotEl);

  document.addEventListener("mousemove", (e) => {
    mouseX = e.clientX; mouseY = e.clientY;
    dotEl.style.left = mouseX + "px";
    dotEl.style.top = mouseY + "px";
  });

  function animateCursor() {
    glowX += (mouseX - glowX) * 0.06;
    glowY += (mouseY - glowY) * 0.06;
    if (glow) {
      glow.style.left = glowX + "px";
      glow.style.top = glowY + "px";
    }
    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  // Scale dot on interactive elements
  document.querySelectorAll("a, button, .skill-card, .project-card, .contact-item").forEach(el => {
    el.addEventListener("mouseenter", () => { dotEl.style.transform = "translate(-50%,-50%) scale(2.5)"; });
    el.addEventListener("mouseleave", () => { dotEl.style.transform = "translate(-50%,-50%) scale(1)"; });
  });

  /* ---- NAVBAR ---- */
  const navbar = document.getElementById("navbar");
  window.addEventListener("scroll", () => {
    navbar.classList.toggle("scrolled", window.scrollY > 40);
  });

  /* ---- HAMBURGER ---- */
  const hamburger = document.getElementById("hamburger");
  const mobileNav = document.getElementById("mobileNav");
  let navOpen = false;
  hamburger && hamburger.addEventListener("click", () => {
    navOpen = !navOpen;
    mobileNav.classList.toggle("open", navOpen);
    const spans = hamburger.querySelectorAll("span");
    if (navOpen) {
      spans[0].style.transform = "rotate(45deg) translate(5px, 5px)";
      spans[1].style.opacity = "0";
      spans[2].style.transform = "rotate(-45deg) translate(5px, -5px)";
    } else {
      spans.forEach(s => { s.style.transform = ""; s.style.opacity = ""; });
    }
  });
  document.querySelectorAll(".m-link").forEach(l => l.addEventListener("click", () => {
    navOpen = false; mobileNav.classList.remove("open");
    hamburger.querySelectorAll("span").forEach(s => { s.style.transform = ""; s.style.opacity = ""; });
  }));

  /* ---- TYPING ANIMATION ---- */
  const roles = ["Developer", "Tech Leader", "Problem Solver"];
  let ri = 0, ci = 0, deleting = false;
  const typed = document.getElementById("typed-role");

  function typeLoop() {
    if (!typed) return;
    const current = roles[ri];
    if (!deleting) {
      typed.textContent = current.slice(0, ci + 1);
      ci++;
      if (ci === current.length) {
        setTimeout(() => { deleting = true; typeLoop(); }, 1800);
        return;
      }
    } else {
      typed.textContent = current.slice(0, ci - 1);
      ci--;
      if (ci === 0) {
        deleting = false;
        ri = (ri + 1) % roles.length;
      }
    }
    setTimeout(typeLoop, deleting ? 60 : 100);
  }
  setTimeout(typeLoop, 2200);

  /* ---- SCROLL REVEAL ---- */
  const revealEls = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        // stagger siblings slightly
        setTimeout(() => {
          entry.target.classList.add("visible");
        }, (i % 4) * 80);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -60px 0px" });

  revealEls.forEach(el => observer.observe(el));

  /* ---- ACTIVE NAV LINK ---- */
  const sections = document.querySelectorAll("section[id]");
  const navAnchors = document.querySelectorAll(".nav-links a");
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navAnchors.forEach(a => a.style.color = "");
        const active = document.querySelector(`.nav-links a[href="#${entry.target.id}"]`);
        if (active) active.style.color = "var(--gold)";
      }
    });
  }, { threshold: 0.4 });
  sections.forEach(s => sectionObserver.observe(s));

  /* ---- SKILL CARD TILT ---- */
  document.querySelectorAll(".skill-card, .project-card, .tl-content").forEach(card => {
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `translateY(-6px) rotateX(${-y * 6}deg) rotateY(${x * 6}deg)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  });

  /* ---- CONTACT FORM ---- */
  const form = document.getElementById("contactForm");
  const status = document.getElementById("formStatus");
  const submitBtn = document.getElementById("submitBtn");

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btnText = submitBtn.querySelector(".btn-text");
      const btnLoader = submitBtn.querySelector(".btn-loader");
      btnText.style.display = "none";
      btnLoader.style.display = "inline";
      submitBtn.disabled = true;

      const data = {
        name: form.name.value,
        email: form.email.value,
        subject: form.subject.value,
        message: form.message.value,
      };

      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          status.textContent = "✓ Message sent! I'll get back to you soon.";
          status.className = "form-status success";
          form.reset();
        } else {
          throw new Error(json.message || "Something went wrong.");
        }
      } catch (err) {
        status.textContent = "✗ " + (err.message || "Failed to send. Please try email directly.");
        status.className = "form-status error";
      } finally {
        btnText.style.display = "inline";
        btnLoader.style.display = "none";
        submitBtn.disabled = false;
        setTimeout(() => { status.textContent = ""; status.className = "form-status"; }, 6000);
      }
    });
  }

  /* ---- SMOOTH HERO PARALLAX ---- */
  const heroGrid = document.querySelector(".hero-grid");
  window.addEventListener("scroll", () => {
    if (!heroGrid) return;
    const y = window.scrollY;
    heroGrid.style.transform = `translateY(${y * 0.3}px)`;
  }, { passive: true });

})();
