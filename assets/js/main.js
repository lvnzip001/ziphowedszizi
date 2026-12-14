/**
 * Zipho & Zizi — Wedding Website
 * Vanilla JS: nav, scroll effects, countdown, gallery lightbox, FAQ, RSVP form
 */
(function () {
  "use strict";

  function initializePage(signal) {
    /* Sticky header background on scroll */
    function toggleScrolled() {
      document.body.classList.toggle("scrolled", window.scrollY > 60);
    }
    document.addEventListener("scroll", toggleScrolled, { signal });
    toggleScrolled();

    /* Mobile nav toggle */
    const navToggle = document.querySelector(".mobile-nav-toggle");

    function setMobileNav(open) {
      document.body.classList.toggle("mobile-nav-active", open);
      if (!navToggle) return;

      navToggle.classList.toggle("bi-list", !open);
      navToggle.classList.toggle("bi-x", open);
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    }

    if (navToggle) {
      navToggle.addEventListener("click", function () {
        setMobileNav(!document.body.classList.contains("mobile-nav-active"));
      });
    }
    document.querySelectorAll("#navmenu a").forEach(function (link) {
      link.addEventListener("click", function () {
        setMobileNav(false);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") setMobileNav(false);
    }, { signal });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 1199) setMobileNav(false);
    }, { signal });
    window.addEventListener("pageshow", function () {
      setMobileNav(false);
    }, { signal });

    /* Scroll-to-top button */
    const scrollTopBtn = document.querySelector(".scroll-top");
    function toggleScrollTop() {
      if (scrollTopBtn) scrollTopBtn.classList.toggle("active", window.scrollY > 300);
    }
    toggleScrollTop();
    document.addEventListener("scroll", toggleScrollTop, { signal });
    if (scrollTopBtn) {
      scrollTopBtn.addEventListener("click", function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }

    /* Divider draw-in: the thin gold rule scales in from the center the
       first time it scrolls into view, instead of just sitting there static. */
    var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReducedMotion && "IntersectionObserver" in window) {
      var dividerObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              dividerObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.4 }
      );
      document.querySelectorAll(".divider").forEach(function (el) {
        dividerObserver.observe(el);
      });
      signal.addEventListener("abort", function () { dividerObserver.disconnect(); }, { once: true });
    } else {
      document.querySelectorAll(".divider").forEach(function (el) {
        el.classList.add("in-view");
      });
    }

    /* FAQ accordion */
    document.querySelectorAll(".faq-item h3").forEach(function (item) {
      item.addEventListener("click", function () {
        this.parentNode.classList.toggle("faq-active");
      });
    });

    /* -------------------------------------------------
       Countdown timer to the wedding day
       Edit WEDDING_DATE below if the ceremony date or time changes.
       ------------------------------------------------- */
    var WEDDING_DATE = "2027-03-25T11:30:00+02:00";

    function startCountdown() {
      var el = document.querySelector("[data-countdown]");
      if (!el) return;
      var target = new Date(WEDDING_DATE).getTime();

      var days = el.querySelector(".cd-days");
      var hours = el.querySelector(".cd-hours");
      var mins = el.querySelector(".cd-mins");
      var secs = el.querySelector(".cd-secs");

      // Only fade a digit when its value actually changes, rather than
      // re-animating all four every second — a small detail that keeps the
      // countdown feeling calm instead of jittery.
      var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      function setIfChanged(node, value) {
        if (!node || node.textContent === value) return;
        if (reduceMotion) {
          node.textContent = value;
          return;
        }
        node.classList.add("tick");
        setTimeout(function () {
          node.textContent = value;
          node.classList.remove("tick");
        }, 200);
      }

      function tick() {
        var now = new Date().getTime();
        var diff = target - now;

        if (diff <= 0) {
          el.innerHTML = '<div class="unit" style="min-width:auto;padding:0.9rem 1.6rem;"><strong>Forever starts today!</strong></div>';
          clearInterval(timer);
          return;
        }

        var d = Math.floor(diff / (1000 * 60 * 60 * 24));
        var h = Math.floor((diff / (1000 * 60 * 60)) % 24);
        var m = Math.floor((diff / (1000 * 60)) % 60);
        var s = Math.floor((diff / 1000) % 60);

        setIfChanged(days, String(d));
        setIfChanged(hours, String(h).padStart(2, "0"));
        setIfChanged(mins, String(m).padStart(2, "0"));
        setIfChanged(secs, String(s).padStart(2, "0"));
      }

      var timer = setInterval(tick, 1000);
      signal.addEventListener("abort", function () { clearInterval(timer); }, { once: true });
      tick();
    }
    startCountdown();

    /* -------------------------------------------------
       Modals (Registry / Honeymoon Fund) — generic enough to reuse for
       any future modal: just add a trigger with data-modal-target="id"
       pointing at a .modal-overlay with that id.
       ------------------------------------------------- */
    var lastModalTrigger = null;

    function openModal(modal, trigger) {
      lastModalTrigger = trigger || null;
      modal.classList.add("active");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      var closeBtn = modal.querySelector(".modal-close");
      if (closeBtn) closeBtn.focus();
    }

    function closeModal(modal) {
      modal.classList.remove("active");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      if (lastModalTrigger) lastModalTrigger.focus();
    }

    document.querySelectorAll("[data-modal-target]").forEach(function (trigger) {
      trigger.addEventListener("click", function (e) {
        e.preventDefault();
        var modal = document.getElementById(trigger.getAttribute("data-modal-target"));
        if (modal) openModal(modal, trigger);
      });
    });

    document.querySelectorAll(".modal-overlay").forEach(function (modal) {
      var closeBtn = modal.querySelector(".modal-close");
      if (closeBtn) {
        closeBtn.addEventListener("click", function () {
          closeModal(modal);
        });
      }
      // Click on the dimmed backdrop (not the box itself) closes it too.
      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeModal(modal);
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") {
        var openModalEl = document.querySelector(".modal-overlay.active");
        if (openModalEl) closeModal(openModalEl);
      }
    }, { signal });

    var weddingIntro = document.querySelector(".wedding-intro");
    if (weddingIntro && weddingIntro.showModal && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      try {
        if (!sessionStorage.getItem("wedding-premiere-seen")) {
          var introScenes = Array.from(weddingIntro.querySelectorAll(".intro-scene"));
          var sceneStarts = introScenes.map(function (scene) { return Number(scene.dataset.start); });
          var introDuration = Number(weddingIntro.dataset.duration);
          var introFadeDuration = 700;
          var introFadeStart = introDuration - introFadeDuration;
          weddingIntro.style.setProperty("--intro-duration", introDuration + "ms");
          weddingIntro.style.setProperty("--intro-fade-duration", introFadeDuration + "ms");
          introScenes.forEach(function (scene, index) {
            var nextStart = sceneStarts[index + 1] ?? introDuration;
            scene.style.setProperty("--shot-duration", nextStart - sceneStarts[index] + "ms");
          });
          weddingIntro.querySelectorAll("img[data-src]").forEach(function (photo) {
            photo.decoding = "async";
            photo.src = photo.dataset.src;
          });
          soundtrack.preload = "metadata";
          weddingIntro.showModal();

          var introStarted;
          var introSlide = 0;
          var introTimer;
          function updateIntro() {
            window.clearTimeout(introTimer);
            if (!weddingIntro.open) return;

            var elapsed = performance.now() - introStarted;
            if (elapsed >= introDuration) {
              weddingIntro.close();
              return;
            }

            var upcomingScene = sceneStarts.findIndex(function (start) { return start > elapsed; });
            var nextSlide = (upcomingScene === -1 ? introScenes.length : upcomingScene) - 1;
            if (nextSlide !== introSlide) {
              weddingIntro.querySelector(".intro-previous")?.classList.remove("intro-previous");
              var outgoingScene = introScenes[introSlide];
              outgoingScene.classList.replace("intro-current", "intro-previous");
              outgoingScene.setAttribute("aria-hidden", "true");
              outgoingScene.inert = true;

              var incomingScene = introScenes[nextSlide];
              incomingScene.classList.add("intro-current");
              incomingScene.removeAttribute("aria-hidden");
              incomingScene.inert = false;
              introSlide = nextSlide;
            }

            var isEnding = elapsed >= introFadeStart;
            weddingIntro.classList.toggle("intro-ending", isEnding);
            var nextCue = sceneStarts[upcomingScene] ?? (isEnding ? introDuration : introFadeStart);
            introTimer = window.setTimeout(updateIntro, nextCue - elapsed);
          }
          weddingIntro.querySelector("[data-intro-start]").addEventListener("click", function () {
            soundtrack.currentTime = 0;
            setWeddingSound(true);
            introStarted = performance.now();
            var film = weddingIntro.querySelector(".wedding-intro-photos");
            film.inert = false;
            film.removeAttribute("aria-hidden");
            weddingIntro.classList.add("intro-playing");
            weddingIntro.querySelector(".wedding-intro-controls [data-intro-skip]").focus();
            var gate = weddingIntro.querySelector(".intro-gate");
            gate.inert = true;
            gate.setAttribute("aria-hidden", "true");
            document.addEventListener("visibilitychange", updateIntro, { signal });
            updateIntro();
          }, { once: true, signal });
          weddingIntro.querySelectorAll("[data-intro-skip]").forEach(function (button) {
            button.addEventListener("click", function () {
              weddingIntro.close();
            }, { signal });
          });
          weddingIntro.addEventListener("close", function () {
            window.clearTimeout(introTimer);
            document.removeEventListener("visibilitychange", updateIntro);
            try {
              sessionStorage.setItem("wedding-premiere-seen", "1");
            } catch {
              // A future visit can show the welcome again if storage is blocked.
            }
          }, { once: true, signal });
          signal.addEventListener("abort", function () {
            window.clearTimeout(introTimer);
            if (weddingIntro.open) weddingIntro.close();
          }, { once: true });
        }
      } catch (error) {
        // The homepage is available when session storage is blocked.
      }
    }

    /* RSVP field visibility and validation */
    var rsvpForm = document.querySelector("#rsvp-form");
    if (rsvpForm) {
      var attendingSelect = rsvpForm.querySelector("#attending");
      var rsvpMenu = rsvpForm.querySelector("#rsvp-menu");
      var menuChoices = rsvpMenu.querySelectorAll("select");
      var dietary = rsvpForm.querySelector("#dietary");
      var submitButton = rsvpForm.querySelector(".form-submit");

      function updateRsvpForm() {
        var declining = attendingSelect.value === "no";
        rsvpMenu.hidden = declining;
        menuChoices.forEach(function (choice) {
          choice.disabled = declining;
        });
        dietary.setCustomValidity(dietary.value.trim() ? "" : "Enter your dietary requirements or type none.");
        submitButton.disabled = !rsvpForm.matches(":valid");
      }
      rsvpForm.addEventListener("input", updateRsvpForm);
      rsvpForm.addEventListener("change", updateRsvpForm);
      window.addEventListener("pageshow", updateRsvpForm, { signal });
      updateRsvpForm();

      // FormSubmit redirects here after accepting the standard form POST.
      var currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.get("rsvp") === "sent") {
        var confirmation = document.querySelector("#rsvp-success");
        currentUrl.searchParams.delete("rsvp");
        window.history.replaceState(window.history.state, "", currentUrl.href);
        confirmation.hidden = false;
        confirmation.focus();

        function clearRsvpConfirmation() {
          confirmation.hidden = true;
        }

        window.addEventListener("pagehide", clearRsvpConfirmation, { once: true, signal });
        document.addEventListener("visibilitychange", function () {
          if (document.hidden) clearRsvpConfirmation();
        }, { signal });
      }
    }
  }
  /* Keep this player outside the replaceable page content. */
  const soundtrack = document.createElement("audio");
  soundtrack.src = "assets/audio/the-wedding-song-from-10s.mp3";
  soundtrack.id = "wedding-soundtrack";
  soundtrack.loop = true;
  soundtrack.preload = "none";

  const soundToggle = document.createElement("button");
  soundToggle.type = "button";
  soundToggle.className = "btn-elegant solid wedding-home-sound";
  soundToggle.setAttribute("data-wedding-sound", "");
  const soundIcon = document.createElement("i");
  soundIcon.setAttribute("aria-hidden", "true");
  soundToggle.append(soundIcon);
  document.body.append(soundtrack, soundToggle);

  let soundOff = false;
  let savedTime = 0;
  try {
    soundOff = sessionStorage.getItem("wedding-sound-off") === "true";
    savedTime = Number(sessionStorage.getItem("wedding-sound-time")) || 0;
  } catch {
    // Playback still works when session storage is unavailable.
  }
  if (savedTime > 0) soundtrack.currentTime = savedTime;

  function updateSoundControls() {
    const label = soundtrack.paused ? "Turn sound on" : "Turn sound off";
    soundIcon.className = soundtrack.paused ? "bi bi-volume-mute-fill" : "bi bi-volume-up-fill";
    soundToggle.setAttribute("aria-label", label);
    soundToggle.title = label;
    document.querySelectorAll("[data-wedding-sound]").forEach(function (button) {
      if (button !== soundToggle) button.textContent = soundtrack.paused ? "Sound on" : "Sound off";
    });
  }

  function playWeddingSound() {
    soundtrack.play().catch(updateSoundControls);
  }

  function setWeddingSound(enabled) {
    soundOff = !enabled;
    try {
      sessionStorage.setItem("wedding-sound-off", String(soundOff));
    } catch {
      // The in-page preference still applies for the current visit.
    }
    if (soundOff) soundtrack.pause();
    else playWeddingSound();
  }

  function resumeWeddingSound() {
    if (!soundOff && !document.querySelector(".wedding-intro[open]:not(.intro-playing)")) {
      playWeddingSound();
    }
  }

  soundtrack.addEventListener("playing", updateSoundControls);
  soundtrack.addEventListener("pause", updateSoundControls);
  document.addEventListener("click", function (event) {
    if (event.target.closest("[data-wedding-sound]")) setWeddingSound(soundtrack.paused);
  });
  window.addEventListener("pagehide", function () {
    try {
      sessionStorage.setItem("wedding-sound-time", String(soundtrack.currentTime));
    } catch {
      // A full page load can start the track again without a saved position.
    }
    soundtrack.pause();
  });
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) resumeWeddingSound();
  });

  let pageController = new AbortController();
  initializePage(pageController.signal);
  updateSoundControls();
  resumeWeddingSound();

  // Same-document navigation keeps the audio playing through page changes.
  const weddingPaths = new Set([
    "/", "/index.html", "/schedule.html", "/dress-code.html",
    "/travel.html", "/registry.html", "/faq.html", "/rsvp.html",
  ]);
  if (window.navigation) {
    window.navigation.addEventListener("navigate", function (event) {
      const destination = new URL(event.destination.url);
      if (!event.canIntercept || typeof event.intercept !== "function" ||
          event.hashChange || event.downloadRequest !== null || event.formData ||
          event.navigationType === "reload" || event.navigationType === "replace" ||
          (event.navigationType === "traverse" && !event.destination.sameDocument) ||
          destination.origin !== window.location.origin || !weddingPaths.has(destination.pathname)) return;

      event.intercept({
        async handler() {
          try {
            const response = await fetch(destination, { signal: event.signal });
            if (!response.ok) throw new Error("Page could not be loaded");
            const nextPage = new DOMParser().parseFromString(await response.text(), "text/html");
            if (event.signal.aborted) return;
            if (!nextPage.querySelector("main.main")) throw new Error("Page content is missing");

            pageController.abort();
            pageController = new AbortController();
            Array.from(document.body.childNodes).forEach(function (node) {
              if (node !== soundtrack && node !== soundToggle) node.remove();
            });
            const nextContent = Array.from(nextPage.body.children).filter(function (element) {
              return element.tagName !== "SCRIPT";
            });
            document.body.prepend(...nextContent);
            document.body.className = nextPage.body.className;
            document.title = nextPage.title;
            initializePage(pageController.signal);
            updateSoundControls();
          } catch (error) {
            if (!event.signal.aborted) window.location.reload();
          }
        },
      });
    });
  }
})();
