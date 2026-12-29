// =======================
// script.js
// =======================

document.addEventListener("DOMContentLoaded", () => {
  const topLeft = document.querySelector(".top-left");
  const topRight = document.querySelector(".top-right");
  const sideIndex = document.querySelector(".side-index");
  const workHeader = document.querySelector(".work-header");
  const workSection = document.getElementById("work");
  const contactTarget = document.getElementById("contact");

  // =======================
  // OVERLAY (Curriculum e Fotografia)
  // Per aggiungere una sezione: una riga qui e un link con data-overlay="nome"
  // =======================
  const overlays = {
    curriculum: { el: document.getElementById("curriculum"), titolo: "Digital Portfolio / Curriculum" },
    foto: { el: document.getElementById("foto"), titolo: "Digital Portfolio / Photography" }
  };
  let overlayAperto = null; // "curriculum", "foto" oppure null
  let dopoChiusura = null;  // azione da eseguire appena l'overlay si chiude

  // Unico punto che mostra o nasconde gli overlay (null = nessuno)
  function mostraOverlay(nome) {
    overlayAperto = overlays[nome] ? nome : null;

    Object.entries(overlays).forEach(([chiave, { el }]) => {
      el.classList.toggle("active", chiave === overlayAperto);
    });
    if (overlayAperto === "foto") overlays.foto.el.scrollTop = 0;

    document.body.classList.toggle("photo-open", overlayAperto === "foto");
    sideIndex.style.display = overlayAperto ? "none" : "";
    aggiornaTopBar();
  }

  function apriOverlay(nome) {
    if (overlayAperto === nome) return;
    mostraOverlay(nome);
    history.pushState({ overlay: nome }, "");
  }

  // Chiudere equivale a tornare indietro: "Return" e il tasto Indietro
  // del browser passano entrambi da popstate
  function chiudiOverlay() {
    if (overlayAperto) history.back();
  }

  window.addEventListener("popstate", e => {
    mostraOverlay(e.state && e.state.overlay);
    if (!overlayAperto && dopoChiusura) dopoChiusura();
    dopoChiusura = null;
  });

  document.querySelectorAll("[data-overlay]").forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      apriOverlay(link.dataset.overlay);
    });
  });

  // =======================
  // TOP-BAR
  // =======================
  function aggiornaTopBar() {
    if (overlayAperto) {
      topLeft.textContent = overlays[overlayAperto].titolo;
      topRight.textContent = "Return";
      return;
    }

    const inWork = workHeader.getBoundingClientRect().top <= window.innerHeight * 0.05;
    topLeft.textContent = inWork ? "Digital Portfolio / Work" : "Digital Portfolio / Intro";
    topRight.textContent = workSection.getBoundingClientRect().top <= 0 ? "Return Up" : "2027";
  }

  topRight.addEventListener("click", () => {
    if (overlayAperto) {
      chiudiOverlay();
    } else if (topRight.textContent === "Return Up") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  window.addEventListener("scroll", aggiornaTopBar, { passive: true });

  // Se si ricarica la pagina con un overlay aperto, lo riapre
  mostraOverlay(history.state && history.state.overlay);

  // =======================
  // MENU LATERALE FOTO: scroll interno
  // =======================
  document.querySelectorAll(".photo-side-menu a").forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      const target = document.getElementById(link.getAttribute("href").substring(1));
      if (!target) return;

      const offset = 80; // altezza top-bar
      overlays.foto.el.scrollTo({ top: target.offsetTop - offset, behavior: "smooth" });
    });
  });

  // =======================
  // CONTACT: scroll al footer
  // =======================
  function vaiAiContatti() {
    contactTarget.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  document.querySelectorAll('a[href="#contact"]').forEach(link => {
    link.addEventListener("click", e => {
      e.preventDefault();
      if (overlayAperto) {
        dopoChiusura = vaiAiContatti;
        chiudiOverlay();
      } else {
        vaiAiContatti();
      }
    });
  });

  // =======================
  // GESTURE SWIPE PER CHIUDERE OVERLAY
  // =======================
  Object.values(overlays).forEach(({ el }) => {
    let startX = 0, startY = 0;

    el.addEventListener("touchstart", e => {
      startX = e.changedTouches[0].screenX;
      startY = e.changedTouches[0].screenY;
    }, { passive: true });

    el.addEventListener("touchend", e => {
      const diffX = e.changedTouches[0].screenX - startX;
      const diffY = e.changedTouches[0].screenY - startY;
      const versoDestra = diffX > 80 && Math.abs(diffY) < 50;
      const versoBasso = diffY > 80 && Math.abs(diffX) < 50;
      if (versoDestra || versoBasso) chiudiOverlay();
    });
  });

  // =======================
  // CURSORE PERSONALIZZATO
  // =======================
  const cursor = document.querySelector(".cursor");
  const interactive = ["A", "BUTTON", "INPUT", "TEXTAREA", "SELECT"];

  document.addEventListener("mousemove", e => {
    cursor.style.opacity = 1;
    cursor.style.top = e.clientY + "px";
    cursor.style.left = e.clientX + "px";

    const el = document.elementFromPoint(e.clientX, e.clientY);
    cursor.classList.toggle("pulse", Boolean(el && interactive.includes(el.tagName)));
  });

  // =======================
  // GESTIONE PROGETTI WORK
  // =======================
  function scrollAlProgetto(workItem) {
    const offset = workItem.getBoundingClientRect().top + window.scrollY - 190;
    window.scrollTo({ top: offset, behavior: "smooth" });
  }

  function apriProgetto(container) {
    // I video si caricano solo quando si apre il progetto
    container.querySelectorAll("iframe[data-src], video[data-src]").forEach(media => {
      media.src = media.dataset.src;
      media.removeAttribute("data-src");
    });

    container.style.height = container.scrollHeight + "px";
    container.classList.add("open");
  }

  function chiudiProgetto(container) {
    container.style.height = container.scrollHeight + "px"; // da "auto" a px, per animare
    container.offsetHeight; // forza il ricalcolo prima di chiudere
    container.style.height = 0;
    container.classList.remove("open");
  }

  document.querySelectorAll(".work-item").forEach(workItem => {
    const container = workItem.nextElementSibling;

    workItem.querySelector(".work-link").addEventListener("click", e => {
      e.preventDefault();
      if (container.classList.contains("open")) {
        chiudiProgetto(container);
      } else {
        apriProgetto(container);
        scrollAlProgetto(workItem);
      }
    });

    container.querySelector(".close-btn").addEventListener("click", () => {
      chiudiProgetto(container);
      scrollAlProgetto(workItem);
    });

    // A fine apertura l'altezza diventa libera: il contenuto non viene mai tagliato
    container.addEventListener("transitionend", e => {
      if (e.target === container && container.classList.contains("open")) {
        container.style.height = "auto";
      }
    });
  });

  // =======================
  // VIMEO: play solo quando il video è visibile
  // =======================
  if (window.Vimeo) {
    const players = new Map();

    const observer = new IntersectionObserver(entries => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting && !players.has(target)) {
          players.set(target, new Vimeo.Player(target));
        }
        const player = players.get(target);
        if (player) player[isIntersecting ? "play" : "pause"]().catch(() => {});
      });
    }, { threshold: 0.5 });

    document.querySelectorAll("iframe.lazy-vimeo").forEach(iframe => observer.observe(iframe));
  }

  // =======================
  // VIDEO DEL SITO (cartella video): play solo quando sono visibili
  // =======================
  const videoObserver = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) target.play().catch(() => {});
      else target.pause();
    });
  }, { threshold: 0.5 });

  document.querySelectorAll(".work-media video").forEach(video => videoObserver.observe(video));

  // =======================
  // THUMBNAILS: effetto scia sul logo
  // =======================
  const logo = document.querySelector(".logo-asid");
  const thumbs = document.querySelectorAll(".asid-thumbs img");
  let index = 0;

  // Le anteprime si scaricano dopo il resto della pagina, o al primo passaggio sul logo
  function caricaThumbs() {
    thumbs.forEach(img => {
      if (!img.src) img.src = img.dataset.src;
    });
  }
  if (document.readyState === "complete") caricaThumbs();
  else window.addEventListener("load", caricaThumbs);
  logo.addEventListener("mouseenter", caricaThumbs);

  logo.addEventListener("mousemove", e => {
    const img = thumbs[index];
    img.style.left = e.clientX + "px";
    img.style.top = e.clientY + "px";
    img.style.opacity = 1;
    img.style.transform = "translate(-50%, -50%) scale(1)";

    setTimeout(() => {
      img.style.opacity = 0;
      img.style.transform = "translate(-50%, -50%) scale(0.7)";
    }, 80);

    index = (index + 1) % thumbs.length;
  });
});
