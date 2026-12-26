(function () {
  const STYLE_MODE_STORAGE_KEY = "charlie-site-style-mode";
  const PUBLIC_STYLE_MODES = new Set(["minimal", "snes", "xbox360", "windows95desktop", "ascii"]);
  const root = document.body;
  const params = new URLSearchParams(window.location.search);
  const embedMode = params.get("embed") || "";
  const xboxPage = prepareXboxBlades();
  const settings = document.querySelector(".site-settings") || (embedMode ? null : makeThemePicker());

  // Only the homepage has the picker in its markup. The other pages show one in
  // SNES, Xbox and ASCII, so that no visitor has to go home to change the theme.
  function makeThemePicker() {
    const picker = document.createElement("aside");
    picker.className = "site-settings";
    picker.setAttribute("aria-label", "Site settings");
    const key = name => `<span class="xbox-key" aria-hidden="true">${name}</span>`;
    const controls = {
      thoughts: `<a class="xbox-open">Open ${key("A")}</a>`,
      pictures: `
        <button class="xbox-view-toggle" type="button">${key("X")}<span class="xbox-view-label">Grid view</span></button>
        <button class="xbox-open" type="button">Full screen ${key("A")}</button>`,
      links: `<a class="xbox-open">Open ${key("A")}</a>`
    };
    picker.innerHTML = `
      <button class="settings-toggle-button" type="button" aria-controls="site-settings-panel" aria-expanded="false">
        <span class="faCog" aria-hidden="true">&#9881;</span>
      </button>
      ${controls[xboxPage] || ""}
      <div class="settings-panel" id="site-settings-panel" hidden>
        <label for="style-mode">Theme</label>
        <select id="style-mode" data-style-mode-select>
          <option value="minimal">minimal.scss</option>
          <option value="snes">snes.scss</option>
          <option value="xbox360">xbox360.scss</option>
          <option value="windows95desktop">windows95.scss</option>
          <option value="ascii">ascii.scss</option>
        </select>
      </div>`;
    return picker;
  }

  // Blades up to the current page park on the left and the rest on the right.
  // The order here matches scripts/build-blades.mjs.
  function prepareXboxBlades() {
    const nav = document.querySelector(".site-nav");
    if (!nav) return "";

    const home = document.createElement("a");
    home.className = "xbox-home-blade";
    home.href = "./index.html";
    home.textContent = "Home";
    nav.prepend(home);

    const links = nav.querySelector(".nav-dropdown > summary");
    if (window.location.pathname.endsWith("/links.html") || nav.querySelector('.nav-dropdown [aria-current="page"]')) {
      links.setAttribute("aria-current", "page");
    }
    links.addEventListener("click", event => {
      if (root.dataset.styleMode !== "xbox360") return;
      event.preventDefault();
      window.location.href = "./links.html";
    });

    const blades = [...nav.querySelectorAll(":scope > a:not(.minimal-reading-link)"), links];
    if (!blades.some(blade => blade.hasAttribute("aria-current"))) home.setAttribute("aria-current", "page");
    const current = blades.findIndex(blade => blade.hasAttribute("aria-current"));
    blades.forEach((blade, index) => {
      blade.dataset.xboxSide = index > current ? "right" : "left";
      const label = document.createElement("span");
      label.className = "xbox-blade-label";
      label.append(...blade.childNodes);
      blade.append(label);
    });
    return root.dataset.xboxPage = ["home", "thoughts", "pictures", "links"][current];
  }

  // SNES and ASCII show a plain Links link instead of the menu.
  function prepareLinksLink() {
    const nav = document.querySelector(".site-nav");
    if (!nav || nav.querySelector(".snes-links-link")) return;

    const link = document.createElement("a");
    link.className = "snes-links-link";
    link.href = "./links.html";
    link.textContent = "Links";
    if (nav.querySelector(".nav-dropdown > summary[aria-current]")) link.setAttribute("aria-current", "page");
    nav.appendChild(link);
  }

  // SNES puts a multicolored name on the clouds.
  function prepareSnesBrand() {
    const brand = document.querySelector(".brand");
    if (!brand || brand.hasAttribute("aria-label")) return;

    const name = brand.textContent.trim();
    brand.setAttribute("aria-label", name);
    // One wrapper keeps the space between the words in themes with a flex header.
    const words = document.createElement("span");
    words.append(...name.split(" ").flatMap((word, index) => {
      const group = document.createElement("span");
      group.append(...Array.from(word, letter => {
        const span = document.createElement("span");
        span.textContent = letter;
        return span;
      }));
      return index ? [" ", group] : [group];
    }));
    brand.replaceChildren(words);
  }

  // SNES shows one featured thought at a time in Charlie's speech bubble. The
  // tweets arrive after this runs, and any that cannot be shown are left out.
  function prepareSnesThoughts() {
    const main = document.querySelector("main");
    const featured = main.querySelector(".featured-thoughts");
    const bubbles = main.querySelectorAll("[data-thought-panel]");
    const candidates = [...featured.querySelectorAll("[data-featured-tweet-list], .featured-post")];
    const unavailable = page => page.matches("ul") && !page.querySelector("a") && /unavailable/.test(page.textContent);
    let pages = [], current = Number(history.state?.snesThought) || 0;

    const count = document.createElement("p");
    count.className = "snes-count";
    count.setAttribute("aria-live", "polite");
    const arrow = (name, label, step) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "snes-arrow snes-" + name;
      button.setAttribute("aria-label", label);
      button.addEventListener("click", () => {
        current = (current + step + pages.length) % pages.length;
        history.replaceState({ ...history.state, snesThought: current }, "");
        update();
        featured.scrollTop = 0;
      });
      return button;
    };
    const pager = document.createElement("div");
    pager.className = "snes-pager";
    pager.append(arrow("previous", "Previous thought", -1), count, arrow("next", "Next thought", 1));
    main.append(pager);

    function update() {
      const active = root.dataset.styleMode === "snes";
      pages = candidates.filter(page => !unavailable(page));
      current = Math.min(current, pages.length - 1);
      for (const page of candidates) page.classList.toggle("is-turned", page !== pages[current]);
      const number = [current + 1, pages.length].map(value => String(value).padStart(2, "0")).join(" / ");
      if (count.textContent !== number) count.textContent = number;
      // A bubble scrolls, so the keyboard must be able to reach it.
      for (const bubble of bubbles) active ? bubble.tabIndex = 0 : bubble.removeAttribute("tabindex");
      // The label must contain the words that styles/snes.css shows.
      for (const link of main.querySelectorAll(".tweet-external-link")) {
        link.setAttribute("aria-label", active ? "View tweet on Twitter" : "Open on Twitter");
      }
    }
    new MutationObserver(update).observe(main, { childList: true, subtree: true });
    root.addEventListener("style-mode-change", update);
    // A lazy picture on a turned page would only start to load once it is shown.
    window.addEventListener("load", () => {
      if (root.dataset.styleMode !== "snes") return;
      for (const picture of featured.querySelectorAll("img")) picture.loading = "eager";
    });
  }

  function prepareXboxPreview() {
    const list = document.querySelector("main > section#work > ul");
    if (!list || document.querySelector(".xbox-preview")) return;

    const aside = document.createElement("aside");
    aside.className = "xbox-preview";
    aside.id = "xbox-project-preview";
    aside.setAttribute("aria-label", "Selected project");
    aside.innerHTML = [
      '<a class="xbox-preview-display">',
      '<span class="xbox-preview-art" data-art="context-engine" aria-hidden="true"></span>',
      '<strong class="xbox-preview-title"></strong>',
      '<span class="xbox-preview-date"></span>',
      '<span class="xbox-preview-body"></span>',
      '</a>',
      '<ul class="xbox-preview-details"></ul>',
      '<div class="xbox-preview-links"></div>'
    ].join("");
    list.parentElement.appendChild(aside);

    const art = aside.querySelector(".xbox-preview-art");
    const title = aside.querySelector(".xbox-preview-title");
    const date = aside.querySelector(".xbox-preview-date");
    const openLink = settings.querySelector(".xbox-open");
    const viewToggle = settings.querySelector(".xbox-view-toggle");
    const viewLabel = viewToggle.querySelector(".xbox-view-label");
    root.dataset.xboxView = "gallery";
    const body = aside.querySelector(".xbox-preview-body");
    const previewDetails = aside.querySelector(".xbox-preview-details");
    const previewLinks = aside.querySelector(".xbox-preview-links");
    const display = aside.querySelector(".xbox-preview-display");
    const sourceTweet = list.querySelector("[data-project-tweet]");
    const previewTweet = sourceTweet?.cloneNode(true);
    if (previewTweet) {
      previewTweet.hidden = true;
      aside.appendChild(previewTweet);
    }
    const localPreview = list.hasAttribute("data-local-preview");

    function makeLink({ href, text, xboxText }) {
      const link = document.createElement("a");
      link.href = href;
      link.textContent = xboxText ?? text;
      return link;
    }

    let selected;

    function updateSelection() {
      items.forEach((row) => {
        const button = row.querySelector(".xbox-project-select");
        row.classList.toggle("is-xbox-selected", row === selected);
        button.setAttribute("aria-pressed", String(row === selected));
        // Arrow keys move within the desktop picker. Tab leaves it for the preview.
        button.tabIndex = mobileViewport.matches || row === selected ? 0 : -1;
      });
    }

    function setFrom(item) {
      if (selected === item) return;
      selected = item;
      const project = projects.get(item);
      updateSelection();
      art.dataset.art = item.dataset.xboxArt || "context-engine";
      title.textContent = project.title;
      date.textContent = project.date;
      body.textContent = project.summary;
      aside.scrollTop = 0;
      if (previewTweet) previewTweet.hidden = item.dataset.xboxArt !== "ai-consciousness";
      const primary = project.quick[0];
      if (primary) {
        openLink.href = display.href = primary.href;
        display.setAttribute("aria-label", "Open " + project.title);
      } else {
        openLink.removeAttribute("href");
        display.removeAttribute("href");
        display.removeAttribute("aria-label");
      }
      previewLinks.replaceChildren();
      // Mobile has no Open button. Include its destination once by name.
      if (primary && !project.links.some(entry => entry.href === primary.href)) {
        const link = makeLink(primary);
        link.className = "xbox-mobile-project-link";
        previewLinks.appendChild(link);
      }
      const details = item.querySelector(".project-details")?.cloneNode(true);
      previewDetails.replaceChildren(...details?.children || []);
      for (const entry of project.links) {
        const link = makeLink(entry);
        link.className = "xbox-project-link";
        if (localPreview && ["security-research", "proof-of-human"].includes(item.dataset.xboxArt)) {
          link.classList.add("xbox-project-primary-link");
        }
        if (details && !project.quick.some(quick => quick.href === entry.href)) {
          const row = document.createElement("li");
          row.append(link);
          previewDetails.append(row);
        } else previewLinks.appendChild(link);
      }
    }

    const items = Array.from(list.querySelectorAll(":scope > li"));
    if (!items.length) return;

    const projects = new Map(items.map(item => [item, JSON.parse(item.dataset.project)]));

    const mobileViewport = window.matchMedia("(max-width: 840px)");
    const main = list.closest("main");
    const pageButton = document.createElement("button");
    pageButton.type = "button";
    pageButton.className = "xbox-page";
    list.after(pageButton);
    function updatePageButton() {
      const atEnd = list.scrollTop + list.clientHeight >= list.scrollHeight - 1;
      pageButton.classList.toggle("at-end", atEnd);
      pageButton.setAttribute("aria-label", atEnd ? "First projects" : "More projects");
    }
    pageButton.addEventListener("click", () => {
      const bottom = list.getBoundingClientRect().bottom;
      const next = items.find(item => item.getBoundingClientRect().bottom > bottom + 1);
      const target = next || items[0];
      target.scrollIntoView({ block: "start" });
      target.querySelector(".xbox-project-select").focus({ preventScroll: true });
    });
    list.addEventListener("scroll", updatePageButton);
    new ResizeObserver(updatePageButton).observe(list);

    function switchView() {
      const gallery = root.dataset.xboxView === "list";
      root.dataset.xboxView = gallery ? "gallery" : "list";
      viewLabel.textContent = gallery ? "List view" : "Gallery view";
      selected.scrollIntoView({ block: "nearest" });
      updatePageButton();
    }
    viewToggle.addEventListener("click", switchView);
    const back = document.createElement("button");
    back.type = "button";
    back.className = "xbox-project-back";
    back.textContent = "← Back";
    back.setAttribute("aria-label", "Back to projects");
    aside.appendChild(back);
    aside.tabIndex = -1;
    let returnButton;
    let listScrollTop = 0;
    function closeProject() {
      if (!root.classList.contains("xbox-project-open")) return;
      root.classList.remove("xbox-project-open");
      main.scrollTop = listScrollTop;
      returnButton?.focus({ preventScroll: true });
    }
    back.addEventListener("click", closeProject);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeProject();
    });
    mobileViewport.addEventListener("change", () => {
      closeProject();
      updateSelection();
    });
    root.addEventListener("xbox-close-project", closeProject);
    items.forEach((item, index) => {
      const project = projects.get(item);
      const original = document.createElement("div");
      original.className = "xbox-work-original";
      while (item.firstChild) original.appendChild(item.firstChild);
      item.appendChild(original);
      const button = document.createElement("button");
      button.type = "button";
      button.className = "xbox-project-select";
      button.setAttribute("aria-controls", aside.id);
      const name = document.createElement("span");
      name.textContent = project.title;
      if (project.cover) {
        name.className = "xbox-full-title";
        const short = document.createElement("span");
        short.className = "xbox-cover-title";
        short.textContent = project.cover;
        button.append(short);
      }
      const date = document.createElement("span");
      date.className = "xbox-project-date";
      date.textContent = project.date;
      button.append(name, date);
      item.appendChild(button);
      const quickLinks = document.createElement("div");
      quickLinks.className = "xbox-project-quick-links";
      quickLinks.append(...project.quick.map(makeLink));
      const expand = document.createElement("button");
      expand.type = "button";
      expand.className = "xbox-project-expand";
      expand.textContent = "→";
      expand.setAttribute("aria-label", "Open details: " + project.title);
      expand.setAttribute("aria-controls", aside.id);
      item.append(quickLinks, expand);
      function openProject(event) {
        setFrom(item);
        if (root.dataset.styleMode !== "xbox360") return;
        if (!mobileViewport.matches) {
          button.focus({ preventScroll: true });
          return;
        }
        returnButton = event.currentTarget;
        listScrollTop = main.scrollTop;
        root.classList.add("xbox-project-open");
        main.scrollTop = 0;
        aside.focus({ preventScroll: true });
      }
      button.addEventListener("click", openProject);
      expand.addEventListener("click", openProject);
      button.addEventListener("focus", () => setFrom(item));
      // Relayout under a stationary pointer must not change the selection.
      item.addEventListener("pointermove", event => {
        if (root.dataset.styleMode === "xbox360" && event.pointerType === "mouse" &&
            !main.contains(document.activeElement)) setFrom(item);
      });
    });
    moveWithArrows(list, ".xbox-project-select");
    setFrom(items[0]);
  }

  // Arrow keys move focus through a list or grid, whatever its column count.
  function moveWithArrows(container, selector) {
    container.addEventListener("keydown", event => {
      const items = [...container.querySelectorAll(selector)];
      const index = items.indexOf(event.target);
      if (index < 0 || root.dataset.styleMode !== "xbox360") return;
      const top = item => Math.round(item.getBoundingClientRect().top);
      const columns = items.filter(item => top(item) === top(items[0])).length;
      const step = { ArrowDown: columns, ArrowUp: -columns, ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      items[index + step]?.focus();
    });
  }

  // On Thoughts and Links, Open follows the last item that was focused or pressed,
  // or the first one on screen when that is hidden or scrolled away.
  function prepareXboxOpen(selector) {
    const main = document.querySelector("main");
    const open = settings.querySelector(".xbox-open");
    let selected, chosen;
    function onScreen(item) {
      const area = (item.closest("[data-thought-panel]") || main).getBoundingClientRect();
      const box = item.getBoundingClientRect();
      return item.isConnected && box.height > 0 && box.bottom > area.top + 20 && box.top < area.bottom - 20;
    }
    function update() {
      const item = chosen && onScreen(chosen) ? chosen : [...main.querySelectorAll(selector)].find(onScreen);
      if (item === selected) return;
      selected?.classList.remove("is-xbox-selected");
      item?.classList.add("is-xbox-selected");
      selected = item;
      if (item) open.href = (item.querySelector(".tweet-external-link, h2 a") || item.querySelector("a")).href;
      else open.removeAttribute("href");
    }
    for (const type of ["focusin", "pointerdown"]) {
      main.addEventListener(type, event => {
        chosen = event.target.closest(selector) || chosen;
        update();
      });
    }
    main.addEventListener("scroll", update, { capture: true, passive: true });
    // Tweets arrive late, and the tabs swap whole panels.
    new MutationObserver(update).observe(main, { childList: true, subtree: true, attributeFilter: ["hidden"] });
    update();
  }

  // pictures.js keeps the current picture; this switches between its two views.
  function prepareXboxPictures() {
    const main = document.querySelector("main");
    const grid = main.querySelector(".picture-grid-browser");
    const current = () => main.querySelector(grid.open ? ".picture-button[aria-current]" : "[data-picture-open]");
    let moveFocus = false;
    settings.querySelector(".xbox-view-toggle").addEventListener("click", () => {
      moveFocus = main.contains(document.activeElement);
      grid.open = !grid.open;
    });
    grid.addEventListener("toggle", () => {
      settings.querySelector(".xbox-view-label").textContent = grid.open ? "Filmstrip view" : "Grid view";
      if (root.dataset.styleMode !== "xbox360") return;
      current()?.scrollIntoView({ block: "nearest" });
      if (moveFocus) current()?.focus({ preventScroll: true });
      moveFocus = false;
    });
    settings.querySelector(".xbox-open").addEventListener("click", () => current()?.click());
    moveWithArrows(grid, ".picture-button");
  }

  function prepareXboxWorkLinks() {
    const list = document.querySelector("main > section#work > ul");
    if (!list) return;

    const items = Array.from(
      list.querySelectorAll(":scope > li, :scope > li > ul > li")
    );

    items.forEach((item) => {
      const links = Array.from(item.children).filter((child) =>
        child.matches("a[href]")
      );
      if (links.length !== 1) return;

      const link = links[0];
      item.classList.add("xbox-single-link-item");

      item.addEventListener("click", (event) => {
        if (root.dataset.styleMode !== "xbox360") return;
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.target.closest?.("a, button, input, select, textarea, summary")) return;

        const selection = window.getSelection();
        if (selection && !selection.isCollapsed && selection.toString().trim()) return;

        if (event.metaKey || event.ctrlKey || event.shiftKey) {
          window.open(link.href, "_blank", "noopener");
          return;
        }

        window.location.href = link.href;
      });
    });
  }

  prepareXboxPreview();
  prepareXboxWorkLinks();
  if (settings && xboxPage === "thoughts") prepareXboxOpen(".tweet-item, .featured-post");
  if (settings && document.querySelector(".featured-thoughts")) prepareSnesThoughts();
  if (settings && xboxPage === "links") {
    prepareXboxOpen(".xbox-link-grid > li");
    moveWithArrows(document.querySelector(".xbox-link-grid"), "a");
  }
  if (settings && xboxPage === "pictures") prepareXboxPictures();

  if (embedMode) {
    root.dataset.embedMode = embedMode;
  }

  const toggleButton = settings?.querySelector(".settings-toggle-button") || null;
  if (toggleButton) {
    const label = document.createElement("span");
    label.className = "xbox-theme-label";
    label.textContent = "Change Theme";
    const icon = document.createElement("span");
    icon.className = "xbox-theme-y xbox-key";
    icon.textContent = "Y";
    icon.setAttribute("aria-hidden", "true");
    toggleButton.append(icon, label);
  }
  const panel = settings?.querySelector(".settings-panel") || null;
  const themeSelect = settings?.querySelector("[data-style-mode-select]") || null;
  const demoFeaturesToggle = settings?.querySelector("[data-demo-features-toggle]") || null;
  const demoFeatures = Array.from(document.querySelectorAll("[data-demo-feature]"));
  const pageDemoToggles = Array.from(document.querySelectorAll("[data-page-demo-toggle]"));

  function setPanelOpen(open) {
    if (!toggleButton || !panel) return;

    panel.hidden = !open;
    toggleButton.setAttribute("aria-expanded", String(open));
  }

  function setThemeMode(mode, persist = true) {
    const nextMode = embedMode
      ? "minimal"
      : (PUBLIC_STYLE_MODES.has(mode) ? mode : "minimal");
    root.dataset.styleMode = nextMode;
    if (settings && !settings.isConnected && ["snes", "xbox360", "ascii"].includes(nextMode)) {
      document.querySelector("main").after(settings);
    }
    if (["snes", "ascii"].includes(nextMode)) prepareLinksLink();
    if (nextMode === "snes") prepareSnesBrand();
    if (nextMode !== "xbox360") root.dispatchEvent(new Event("xbox-close-project"));
    root.dispatchEvent(new Event("style-mode-change"));
    const label = nextMode === "windows95desktop" ? "Settings" : "Change Theme";
    toggleButton?.setAttribute("aria-label", label);
    toggleButton?.setAttribute("title", label);
    if (toggleButton) toggleButton.ariaKeyShortcuts = nextMode === "ascii" ? "T" : null;

    if (themeSelect) {
      themeSelect.value = nextMode;
    }

    if (persist) {
      try {
        window.localStorage.setItem(STYLE_MODE_STORAGE_KEY, nextMode);
      } catch {
        // Ignore storage failures; the current page can still switch themes.
      }
    }
  }

  function setDemoFeatures(enabled) {
    root.dataset.demoFeatures = enabled ? "on" : "off";

    demoFeatures.forEach((node) => {
      node.hidden = !enabled;
    });

    if (!enabled) {
      pageDemoToggles.forEach((toggle) => {
        if (toggle.checked) {
          toggle.checked = false;
          toggle.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
    }

    if (demoFeaturesToggle) {
      demoFeaturesToggle.checked = enabled;
    }
  }

  function applySavedTheme() {
    let savedMode = "";
    try {
      savedMode = window.localStorage.getItem(STYLE_MODE_STORAGE_KEY) || "";
    } catch {
      savedMode = "";
    }
    setThemeMode(savedMode || root.dataset.styleMode || "minimal", false);
  }
  applySavedTheme();
  // Back can bring back this page, or only its form, as it was before a theme
  // change on another page.
  window.addEventListener("pageshow", applySavedTheme);
  setDemoFeatures(!embedMode && root.dataset.demoFeatures === "on");

  // Where a key opened the theme picker, so that Escape can go back there.
  let openedFrom;
  if (toggleButton) {
    toggleButton.addEventListener("click", () => {
      openedFrom = null;
      setPanelOpen(panel.hidden);
    });
  }

  if (themeSelect) {
    themeSelect.addEventListener("change", () => {
      setThemeMode(themeSelect.value);
      setPanelOpen(false);
      toggleButton?.focus({ preventScroll: true });
    });
  }

  if (demoFeaturesToggle) {
    demoFeaturesToggle.addEventListener("change", () => {
      setDemoFeatures(demoFeaturesToggle.checked);
    });
  }

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && panel && !panel.hidden) {
      const focused = panel.contains(document.activeElement);
      setPanelOpen(false);
      if (focused) (openedFrom || toggleButton).focus({ preventScroll: true });
      return;
    }
    // The Xbox A, X and Y keys press the on-screen button with that letter, and
    // T opens the theme picker in ASCII.
    const keys = { xbox360: /^[axy]$/i, ascii: /^t$/i }[root.dataset.styleMode];
    if (!keys?.test(event.key) || !panel?.hidden ||
        event.defaultPrevented || event.repeat || event.isComposing ||
        event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        event.target.isContentEditable || event.target.closest?.("input, textarea, select") ||
        root.classList.contains("xbox-project-open") || document.querySelector("dialog[open]")) return;
    const pressed = root.dataset.styleMode === "ascii" ? toggleButton
      : Array.from(settings.querySelectorAll(".xbox-key"))
        .find(node => node.textContent === event.key.toUpperCase())?.closest("a, button");
    if (!pressed) return;
    event.preventDefault();
    const focused = document.activeElement;
    pressed.click();
    if (panel.hidden) return;
    if (focused !== root) openedFrom = focused;
    themeSelect.focus();
  });

  document.addEventListener("click", (event) => {
    if (!panel || panel.hidden || settings.contains(event.target)) return;
    setPanelOpen(false);
  });

  window.siteSettings = {
    setDemoFeatures,
    setThemeMode
  };
})();
