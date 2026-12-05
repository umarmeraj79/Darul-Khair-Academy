// Darul Khair Academy — Client-side interactivity & scroll-reveal animations

document.documentElement.classList.add("js-anim");

document.addEventListener("DOMContentLoaded", () => {
  // 1. Sticky Header Scroll Elevation (valelms.com-inspired)
  const siteHeader = document.querySelector(".site-header");
  if (siteHeader) {
    const syncHeaderState = () => {
      siteHeader.classList.toggle("has-scrolled", window.scrollY > 12);
    };
    syncHeaderState();
    window.addEventListener("scroll", syncHeaderState, { passive: true });
  }

  // 2. Mobile Navigation Toggle
  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = document.querySelector(".nav-links");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }

  // 3. One-Shot IntersectionObserver Scroll-Reveal System
  const revealItems = Array.from(document.querySelectorAll(".scroll-reveal"));
  let revealObserver = null;

  function revealElement(el) {
    el.classList.add("is-revealed");
    if (revealObserver) {
      revealObserver.unobserve(el);
    }
  }

  if ("IntersectionObserver" in window && revealItems.length) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealElement(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -36px 0px",
      }
    );

    revealItems.forEach((item) => {
      // Only observe visible elements; collapsed catalog photos are revealed on expansion
      if (!item.classList.contains("is-collapsed-photo")) {
        revealObserver.observe(item);
      }
    });
  } else {
    revealItems.forEach((item) => item.classList.add("is-revealed"));
  }

  // 4. Catalog Category Filter & "View more photos / Show less" per Section
  const filterPills = document.querySelectorAll(".filter-pill");
  const catalogSections = document.querySelectorAll(".catalog-section");
  const INITIAL_VISIBLE = 4;

  function setSectionExpanded(section, expand, animateNew = true) {
    const frames = Array.from(section.querySelectorAll(".photo-frame"));
    const btn = section.querySelector(".btn-view-more");
    if (!btn) return;

    const extraCount = Math.max(0, frames.length - INITIAL_VISIBLE);
    if (extraCount === 0) {
      btn.style.display = "none";
      return;
    }

    const newlyShown = [];
    frames.forEach((frame, idx) => {
      if (idx < INITIAL_VISIBLE) {
        frame.classList.remove("is-collapsed-photo");
        return;
      }

      if (expand) {
        const wasCollapsed = frame.classList.contains("is-collapsed-photo");
        frame.classList.remove("is-collapsed-photo");
        if (wasCollapsed) {
          const staggerMs = Math.min((idx - INITIAL_VISIBLE) * 45, 360);
          frame.style.setProperty("--reveal-delay", `${staggerMs}ms`);
          if (animateNew) {
            frame.classList.remove("is-revealed");
            newlyShown.push(frame);
          } else {
            revealElement(frame);
          }
        }
      } else {
        frame.classList.add("is-collapsed-photo");
        frame.classList.remove("is-revealed");
      }
    });

    if (newlyShown.length) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          newlyShown.forEach((frame) => revealElement(frame));
        });
      });
    }

    section.dataset.expanded = expand ? "true" : "false";
    btn.setAttribute("aria-expanded", expand ? "true" : "false");
    btn.textContent = expand
      ? "Show less"
      : `View more photos (${extraCount} more)`;
  }

  if (catalogSections.length) {
    catalogSections.forEach((section) => {
      setSectionExpanded(section, false, false);
      const btn = section.querySelector(".btn-view-more");
      if (btn) {
        btn.addEventListener("click", () => {
          const isExpanded = section.dataset.expanded === "true";
          setSectionExpanded(section, !isExpanded, true);
        });
      }
    });
  }

  function revealSectionHeaderAndControls(section) {
    const intro = section.querySelector(".catalog-intro");
    const moreWrap = section.querySelector(".section-more-wrap");
    if (intro) revealElement(intro);
    if (moreWrap) revealElement(moreWrap);
    const visibleInitial = Array.from(section.querySelectorAll(".photo-frame")).slice(0, INITIAL_VISIBLE);
    visibleInitial.forEach((frame) => revealElement(frame));
  }

  function selectCategoryTab(category) {
    if (!filterPills.length || !catalogSections.length) return;
    filterPills.forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.filter === category);
    });
    catalogSections.forEach((sec) => {
      sec.classList.remove("is-hidden");
      if (sec.dataset.category === category) {
        revealSectionHeaderAndControls(sec);
      }
    });
  }

  if (filterPills.length) {
    filterPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const cat = pill.dataset.filter;
        selectCategoryTab(cat);
        if (cat === "all") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          const target = document.getElementById(cat);
          if (target) {
            target.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }
      });
    });

    // Respect hash links from Home page (e.g. catalog.html#picnics)
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      const matchingSection = document.getElementById(hash);
      if (matchingSection) {
        selectCategoryTab(hash);
        setTimeout(() => {
          matchingSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    }
  }

  // 5. Lightbox Modal for Framed Photos
  const lightbox = document.getElementById("photo-lightbox");
  const clickableFrames = Array.from(document.querySelectorAll(".photo-frame--clickable"));

  if (lightbox && clickableFrames.length) {
    const lbImg = lightbox.querySelector("#lightbox-img");
    const lbCap = lightbox.querySelector("#lightbox-caption");
    const lbCat = lightbox.querySelector("#lightbox-cat");
    const btnClose = lightbox.querySelector(".lightbox-close");
    const btnPrev = lightbox.querySelector("#lightbox-prev");
    const btnNext = lightbox.querySelector("#lightbox-next");
    let currentIndex = 0;

    function visibleFrames() {
      return clickableFrames.filter((el) => {
        const section = el.closest(".catalog-section");
        return !section || !section.classList.contains("is-hidden");
      });
    }

    function showFrameAt(index) {
      const pool = visibleFrames();
      if (!pool.length) return;
      currentIndex = (index + pool.length) % pool.length;
      const frame = pool[currentIndex];
      const img = frame.querySelector("img");
      const cap = frame.querySelector(".photo-frame-caption");
      const sec = frame.closest(".catalog-section");
      const secTitle = sec ? sec.dataset.label : "Darul Khair Academy";

      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lbCap.textContent = cap ? cap.textContent : img.alt;
      lbCat.textContent = secTitle;
      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
    }

    function closeLightbox() {
      lightbox.classList.remove("open");
      lightbox.setAttribute("aria-hidden", "true");
    }

    clickableFrames.forEach((frame) => {
      frame.addEventListener("click", () => {
        const pool = visibleFrames();
        const idx = pool.indexOf(frame);
        showFrameAt(idx >= 0 ? idx : 0);
      });
    });

    btnClose.addEventListener("click", closeLightbox);
    btnPrev.addEventListener("click", () => showFrameAt(currentIndex - 1));
    btnNext.addEventListener("click", () => showFrameAt(currentIndex + 1));

    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") showFrameAt(currentIndex - 1);
      if (e.key === "ArrowRight") showFrameAt(currentIndex + 1);
    });
  }

  // 6. FAQ Accordion (Contact Page)
  const faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach((item) => {
    const btn = item.querySelector(".faq-question");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const nowOpen = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(nowOpen));
    });
  });
});
