/* Builds the header, contact band and footer used on every page, so they live in one place. */
(function () {
  const EMAIL = "Gabriel.E.Garcia@hotmail.com";
  const ARCADE_URL = "https://gabygarcia86.github.io/GabysArcade/";

  const NAV_ITEMS = [
    { id: "home", label: "Home", href: "index.html" },
    { id: "work", label: "Work", href: "work.html" },
    { id: "services", label: "Services", href: "services.html" },
    { id: "resume", label: "Resume", href: "resume.html" },
    { id: "about", label: "About", href: "about.html" },
  ];

  const COPY_LABEL = "Copy email address";
  const icon = (shapes) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;
  const COPY_ICON = icon('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>');
  const DONE_ICON = icon('<path d="m4 12.5 5 5L20 6.5"/>');
  const FAILED_ICON = icon('<path d="M6 6l12 12M18 6 6 18"/>');

  const currentPage = document.body.dataset.page;

  const navLinks = NAV_ITEMS.map((item) => {
    const current = item.id === currentPage ? ' aria-current="page"' : "";
    return `<li><a href="${item.href}"${current}>${item.label}</a></li>`;
  }).join("");

  const brand = `
    <a class="brand" href="index.html" aria-label="Gaby Garcia home">
      <img src="assets/img/site/gg-mark.svg" width="54" height="38" alt="">
      <span class="brand-name">Gaby <span class="brand-accent">Garcia</span></span>
    </a>`;

  function renderHeader() {
    const header = document.getElementById("site-header");
    if (!header) return;

    header.innerHTML = `
      <a class="skip-link" href="#main">Skip to content</a>
      <div class="site-header-inner">
        ${brand}
        <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Open menu">
          <span aria-hidden="true"></span>
        </button>
        <nav class="site-nav" id="site-nav" aria-label="Main">
          <ul>
            ${navLinks}
            <li><a class="nav-arcade" href="${ARCADE_URL}"><img src="assets/img/arcade/gabys-arcade-logo.webp" width="30" height="30" alt="">Gaby’s Arcade</a></li>
          </ul>
        </nav>
      </div>`;

    const toggle = header.querySelector(".nav-toggle");
    const nav = header.querySelector(".site-nav");

    function setOpen(open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) setOpen(false);
    });
    document.addEventListener("click", (event) => {
      if (!header.contains(event.target)) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Moves focus directly, so the link also works on pages that set a <base>
    // and doesn't replace the filter in the Work page's address.
    header.querySelector(".skip-link").addEventListener("click", (event) => {
      event.preventDefault();
      document.getElementById("main").focus();
    });
  }

  function renderFooter() {
    const footer = document.getElementById("site-footer");
    if (!footer) return;

    footer.insertAdjacentHTML(
      "beforebegin",
      `<section class="contact" aria-labelledby="contact-heading">
        <div class="contact-inner">
          <div>
            <h2 id="contact-heading">Need something made?</h2>
            <p>Tell me what you have in mind. Email is the best way to reach me.</p>
          </div>
          <div class="btn-row">
            <a class="btn btn-primary" href="mailto:${EMAIL}">${EMAIL}</a>
            <button class="btn btn-ghost btn-icon" type="button" aria-label="${COPY_LABEL}" title="${COPY_LABEL}" data-copy-email>${COPY_ICON}</button>
            <span class="sr-only" role="status" data-copy-status></span>
          </div>
        </div>
      </section>`
    );

    footer.innerHTML = `
      <div class="site-footer-inner">
        ${brand}
        <nav aria-label="Footer">
          <ul class="footer-nav">
            ${navLinks}
            <li><a href="${ARCADE_URL}">Gaby’s Arcade</a></li>
            <li><a href="https://www.linkedin.com/in/gabriel-garcia-a5341015">LinkedIn</a></li>
            <li><a href="https://www.deviantart.com/3dgaby">DeviantArt</a></li>
          </ul>
        </nav>
        <p class="footer-copyright">© ${new Date().getFullYear()} Gabriel “Gaby” Garcia. Characters and brands shown belong to their owners.</p>
      </div>`;

    const copyButton = document.querySelector("[data-copy-email]");
    const copyStatus = document.querySelector("[data-copy-status]");
    let resetTimer;

    function showCopyState(shapes, title, message) {
      copyButton.innerHTML = shapes;
      copyButton.title = title;
      copyStatus.textContent = message;
    }

    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(EMAIL);
        showCopyState(DONE_ICON, "Copied", "Copied");
      } catch {
        showCopyState(FAILED_ICON, "Couldn’t copy", "Couldn’t copy");
      }
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => showCopyState(COPY_ICON, COPY_LABEL, ""), 2000);
    });
  }

  // Links to other sites open in a new tab. Pages of this site always use short addresses like
  // work.html, so any full web address leads elsewhere. gallery.js calls this for its own links.
  window.openOutsideLinksInNewTab = (root) => {
    root.querySelectorAll('a[href^="http"]:not([target])').forEach((link) => {
      link.target = "_blank";
      link.rel = "noopener";
      link.insertAdjacentHTML("beforeend", '<span class="sr-only"> (opens in a new tab)</span>');
    });
  };

  renderHeader();
  renderFooter();
  window.openOutsideLinksInNewTab(document);
})();
