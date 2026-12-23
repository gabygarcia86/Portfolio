/* Draws the artwork from data/work.js and opens it in a full-screen viewer. */
(function () {
  const { disciplines, projects } = window.PORTFOLIO;
  const sizes = window.IMAGE_SIZES || {};
  const projectById = new Map(projects.map((project) => [project.id, project]));

  const ICONS = {
    stack: '<path d="M7 7V4h13v13h-3"/><path d="M4 7h13v13H4z"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    prev: '<path d="m15 5-7 7 7 7"/>',
    next: '<path d="m9 5 7 7-7 7"/>',
    zoomIn: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M11 8v6M8 11h6"/>',
    zoomOut: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6"/>',
  };

  const icon = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  /* Pictures */

  const encodePath = (path) => path.split("/").map(encodeURIComponent).join("/");

  // A picture the image tool hasn't processed yet still shows, using the original file.
  function describe(entry) {
    const { src, caption = "" } = typeof entry === "string" ? { src: entry } : entry;
    const original = `images/${encodePath(src)}`;
    const size = sizes[src];
    if (!size) return { caption, original, small: original, large: original, srcset: "", width: 0, height: 0 };

    const copy = (width) => `assets/img/work/${size.slug}-${width}.webp`;
    return {
      caption,
      original,
      small: copy(size.copies[0]),
      large: copy(size.copies.at(-1)),
      srcset: size.copies.map((width) => `${copy(width)} ${width}w`).join(", "),
      width: size.width,
      height: size.height,
    };
  }

  function coverOf(project) {
    if (!project.art) return describe(project.images[0]);
    const file = `assets/img/${project.art}`;
    return { small: file, large: file, srcset: "", width: 256, height: 256 };
  }

  function altFor(project, index) {
    if (index === 0) return project.alt;
    const { caption } = describe(project.images[index]);
    return caption ? `${project.title}: ${caption}` : `${project.title}, picture ${index + 1}`;
  }

  /* Tiles */

  function createTile(project) {
    const cover = coverOf(project);
    const ratio = cover.width ? cover.width / cover.height : 1;
    // Very tall pictures show their top part, so their captions keep a readable width.
    const shownRatio = Math.max(ratio, 0.62);

    const tile = make("li", shownRatio >= 1.5 ? "tile is-wide" : "tile");
    tile.style.setProperty("--ratio", shownRatio.toFixed(3));

    const art = make("div", "tile-art");
    const image = make("img");
    image.loading = "lazy";
    image.decoding = "async";
    image.alt = project.alt;
    if (project.focus) image.style.objectPosition = project.focus;
    if (cover.width) {
      image.width = cover.width;
      image.height = cover.height;
    }
    if (cover.srcset) {
      image.sizes = `(max-width: 560px) ${shownRatio >= 1.5 ? 92 : 46}vw, ${Math.round(shownRatio * 320)}px`;
      image.srcset = cover.srcset;
    }
    image.src = cover.small;
    art.append(image);

    if (project.images?.length > 1) {
      const count = make("span", "tile-count");
      count.innerHTML = `${icon("stack")}<span aria-hidden="true">${project.images.length}</span><span class="sr-only">${project.images.length} pictures</span>`;
      art.append(count);
    } else if (project.href) {
      const badge = make("span", "tile-count tile-badge", "Play");
      badge.setAttribute("aria-hidden", "true");
      art.append(badge);
    }

    const heading = make("h3");
    const link = make(project.href ? "a" : "button", "tile-link", project.title);
    if (project.href) {
      link.href = project.href;
    } else {
      link.type = "button";
      link.setAttribute("aria-haspopup", "dialog");
      link.addEventListener("click", () => viewer.open(project));
    }
    heading.append(link);

    tile.append(art, heading);
    if (project.note) tile.append(make("p", "", project.note));
    return tile;
  }

  function fillGallery(list, items) {
    list.replaceChildren(...items.map(createTile));
  }

  /* Projects the viewer can step through: whatever galleries are showing, in page order. */
  let viewable = [];

  /* Viewer */

  const viewer = (() => {
    let dialog;
    let parts;
    let project;
    let index = 0;

    function build() {
      dialog = make("dialog", "viewer");
      dialog.setAttribute("aria-labelledby", "viewer-title");
      dialog.innerHTML = `
        <div class="viewer-bar">
          <div class="viewer-text">
            <h2 class="viewer-title" id="viewer-title"></h2>
            <p class="viewer-note" aria-live="polite"></p>
          </div>
          <button class="icon-btn" type="button" data-zoom></button>
          <button class="icon-btn" type="button" data-close aria-label="Close">${icon("close")}</button>
        </div>
        <div class="viewer-main">
          <div class="viewer-stage"><img alt=""></div>
          <button class="icon-btn viewer-step viewer-prev" type="button" aria-label="Previous picture">${icon("prev")}</button>
          <button class="icon-btn viewer-step viewer-next" type="button" aria-label="Next picture">${icon("next")}</button>
        </div>
        <div class="viewer-strip"></div>`;
      document.body.append(dialog);

      const find = (selector) => dialog.querySelector(selector);
      parts = {
        title: find(".viewer-title"),
        note: find(".viewer-note"),
        stage: find(".viewer-stage"),
        image: find(".viewer-stage img"),
        strip: find(".viewer-strip"),
        zoom: find("[data-zoom]"),
      };

      find("[data-close]").addEventListener("click", () => dialog.close());
      find(".viewer-prev").addEventListener("click", () => step(-1));
      find(".viewer-next").addEventListener("click", () => step(1));
      parts.zoom.addEventListener("click", () => setZoom(!isZoomed()));
      parts.image.addEventListener("click", (event) => setZoom(!isZoomed(), event));
      parts.image.addEventListener("load", updateZoomButton);
      window.addEventListener("resize", () => dialog.open && updateZoomButton());

      dialog.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") step(-1);
        else if (event.key === "ArrowRight") step(1);
        else return;
        event.preventDefault();
      });

      // The Back button closes the viewer instead of leaving the page.
      window.addEventListener("popstate", () => dialog.open && dialog.close());
      dialog.addEventListener("close", () => {
        if (history.state?.viewer) history.back();
      });

      addSwipe();
    }

    function addSwipe() {
      let start = null;
      const main = dialog.querySelector(".viewer-main");
      main.addEventListener("touchstart", (event) => {
        const zoomedByPinch = (window.visualViewport?.scale ?? 1) > 1.05;
        const single = event.touches.length === 1 && !isZoomed() && !zoomedByPinch;
        start = single ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
      }, { passive: true });
      main.addEventListener("touchend", (event) => {
        if (!start) return;
        const dx = event.changedTouches[0].clientX - start.x;
        const dy = event.changedTouches[0].clientY - start.y;
        start = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
      }, { passive: true });
    }

    /* Zoom */

    const isZoomed = () => parts.stage.classList.contains("is-zoomed");

    function canZoom() {
      const { image } = parts;
      if (!image.naturalWidth) return false;
      const fit = Math.min(image.clientWidth / image.naturalWidth, image.clientHeight / image.naturalHeight);
      return fit < 0.9;
    }

    function updateZoomButton() {
      const zoomed = isZoomed();
      const available = zoomed || canZoom();
      parts.stage.classList.toggle("can-zoom", available);
      parts.zoom.hidden = !available;
      parts.zoom.innerHTML = icon(zoomed ? "zoomOut" : "zoomIn");
      parts.zoom.setAttribute("aria-label", zoomed ? "Fit to screen" : "View full size");
    }

    function setZoom(zoomed, event) {
      const { stage, image } = parts;
      if (zoomed && !canZoom()) return;

      // Keep the spot that was clicked in view, or the middle when the button was used.
      let point = { x: 0.5, y: 0.5 };
      if (zoomed && event) {
        const box = image.getBoundingClientRect();
        const scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
        const inside = (offset, boxSize, imageSize) =>
          Math.min(1, Math.max(0, (offset - (boxSize - imageSize * scale) / 2) / (imageSize * scale)));
        point = {
          x: inside(event.clientX - box.left, box.width, image.naturalWidth),
          y: inside(event.clientY - box.top, box.height, image.naturalHeight),
        };
      }

      stage.classList.toggle("is-zoomed", zoomed);
      if (zoomed) {
        stage.scrollLeft = image.offsetWidth * point.x - stage.clientWidth / 2;
        stage.scrollTop = image.offsetHeight * point.y - stage.clientHeight / 2;
      }
      updateZoomButton();
    }

    /* Moving between pictures */

    // Steps through a project's pictures, then on to the next project.
    function neighbor(direction) {
      const next = index + direction;
      if (next >= 0 && next < project.images.length) return { project, index: next };
      const position = viewable.indexOf(project);
      const other = viewable[(position + direction + viewable.length) % viewable.length];
      return { project: other, index: direction > 0 ? 0 : other.images.length - 1 };
    }

    function step(direction) {
      ({ project, index } = neighbor(direction));
      show();
    }

    function show() {
      const picture = describe(project.images[index]);
      const total = project.images.length;

      parts.stage.classList.remove("is-zoomed");
      parts.title.textContent = project.title;
      parts.note.textContent = [
        total > 1 ? `${index + 1} of ${total}` : "",
        picture.caption,
        project.note,
      ].filter(Boolean).join(" · ");

      // Show the light copy at once, then swap in the original when it has loaded.
      parts.image.alt = altFor(project, index);
      parts.image.src = picture.large;
      const original = new Image();
      original.onload = () => {
        if (describe(project.images[index]).original === picture.original) parts.image.src = picture.original;
      };
      original.src = picture.original;

      const ahead = neighbor(1);
      new Image().src = describe(ahead.project.images[ahead.index]).large;

      parts.strip.replaceChildren();
      if (total > 1) {
        project.images.forEach((entry, position) => {
          const button = make("button");
          button.type = "button";
          button.setAttribute("aria-label", `Picture ${position + 1} of ${total}`);
          if (position === index) button.setAttribute("aria-current", "true");
          const thumb = make("img");
          thumb.src = describe(entry).small;
          thumb.alt = "";
          button.append(thumb);
          button.addEventListener("click", () => {
            index = position;
            show();
            parts.strip.children[position].focus();
          });
          parts.strip.append(button);
        });
        const current = parts.strip.children[index];
        parts.strip.scrollLeft = current.offsetLeft - (parts.strip.clientWidth - current.offsetWidth) / 2;
      }
    }

    function open(selected) {
      if (!dialog) build();
      project = selected;
      index = 0;
      dialog.showModal();
      history.pushState({ viewer: true }, "");
      show();
    }

    return { open };
  })();

  /* Home page: galleries and thumbnails chosen by id in the HTML */

  const listIds = (value) => value.split(",").map((id) => projectById.get(id.trim())).filter(Boolean);

  document.querySelectorAll("[data-gallery]").forEach((list) => {
    const items = listIds(list.dataset.gallery);
    viewable.push(...items.filter((item) => item.images));
    fillGallery(list, items);
  });

  document.querySelectorAll("[data-thumbs]").forEach((holder) => {
    holder.append(
      ...listIds(holder.dataset.thumbs).map((project) => {
        const image = make("img");
        image.loading = "lazy";
        image.decoding = "async";
        image.width = 100;
        image.height = 100;
        image.alt = "";
        image.src = coverOf(project).small;
        return image;
      })
    );
  });

  /* Work page: one section per discipline, filtered by the address (work.html#3d) */

  const workRoot = document.querySelector("[data-work]");
  if (workRoot) {
    const chips = document.querySelector("[data-filter]");
    const inDiscipline = (id) => projects.filter((project) => project.discipline === id);

    const chipFor = (id, title) => {
      const item = make("li");
      const chip = make("a", "chip", title);
      chip.href = `#${id}`;
      chip.dataset.id = id;
      item.append(chip);
      return item;
    };
    chips.append(chipFor("all", "All"), ...disciplines.map(({ id, title }) => chipFor(id, title)));

    const sections = disciplines.map((discipline) => {
      const section = make("section", "work-section");
      section.dataset.id = discipline.id;
      section.setAttribute("aria-label", discipline.title);

      const head = make("div", "section-head");
      head.append(make("h2", "", discipline.title));

      const lead = make("p", "section-lead", discipline.lead);
      (discipline.links || []).forEach(({ label, href }) => {
        const link = make("a", "", label);
        link.href = href;
        lead.append(" ", link, ".");
      });

      const list = make("ul", "gallery");
      fillGallery(list, inDiscipline(discipline.id));
      section.append(head, lead, list);
      return section;
    });
    workRoot.replaceChildren(...sections);

    const applyFilter = () => {
      const wanted = location.hash.slice(1);
      const active = disciplines.some(({ id }) => id === wanted) ? wanted : "all";

      sections.forEach((section) => (section.hidden = active !== "all" && section.dataset.id !== active));
      viewable = projects.filter((project) => project.images && (active === "all" || project.discipline === active));

      chips.querySelectorAll(".chip").forEach((chip) => {
        const current = chip.dataset.id === active;
        if (current) {
          chip.setAttribute("aria-current", "true");
          chips.scrollLeft = chip.offsetLeft - (chips.clientWidth - chip.offsetWidth) / 2;
        } else {
          chip.removeAttribute("aria-current");
        }
      });
    };

    window.addEventListener("hashchange", () => {
      applyFilter();
      // When the filter bar is stuck to the header, go back to the start of the new list.
      const barTop = chips.parentElement.getBoundingClientRect().bottom;
      const listTop = workRoot.getBoundingClientRect().top;
      if (listTop < barTop) window.scrollBy({ top: listTop - barTop, behavior: "instant" });
    });
    applyFilter();
  }

  /* Hero slider between the sculpt and the textured sword */

  const compare = document.querySelector("[data-compare]");
  if (compare) {
    const input = compare.querySelector("input");
    const update = () => compare.style.setProperty("--v", input.value / 100);
    input.addEventListener("input", update);
    update();
  }
})();
