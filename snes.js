// SNES Orchard builds an island map and a full-screen reading view from the
// project list already in the page. styles/snes.css shows them in that theme.
(function () {
  const root = document.body;
  const list = document.querySelector("#work > ul");
  const items = Array.from(list?.querySelectorAll(":scope > li[data-project]") || []);
  if (!items.length || root.dataset.embedMode) return;

  function make(tag, className, content = []) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.append(...[].concat(content));
    return element;
  }

  function button(className, label, content = []) {
    const element = make("button", className, content);
    element.type = "button";
    if (label) element.setAttribute("aria-label", label);
    return element;
  }

  function links(className, entries) {
    return make("div", className, entries.map(({ href, text }) => {
      const link = make("a", "", text);
      link.href = href;
      return link;
    }));
  }

  // The trail over the map, in pixels of the artwork, from the top of the ladder.
  // A third entry names the project whose stop is there.
  const width = 1174, height = 869;
  const trail = [
    [377, 142], [334, 144], [303, 152], [281, 168], [270, 198], [278, 221], [293, 234], [327, 250],
    [377, 262, "ai-consciousness"], [373, 451, "public-goods"], [358, 516], [302, 614], [293, 665],
    [295, 710, "quantum-computing"], [381, 707], [459, 672], [544, 685], [632, 670],
    [642, 675, "context-engine"], [715, 707], [804, 710, "zuzalu-social-infrastructure"], [836, 636],
    [893, 567, "proof-of-human"], [945, 528], [971, 479], [985, 396], [973, 344, "academic-research"],
    [949, 336], [910, 334], [867, 296], [815, 292], [803, 270], [803, 235, "security-research"]
  ];
  // Each landmark's button [left, top, width, height], the center of its yellow
  // spot, and where Charlie stands beside it. `face` turns him to the left.
  const landmarks = {
    "context-engine": { button: [448, 563, 192, 170], spot: [544, 685], stand: [642, 688], face: -1 },
    "zuzalu-social-infrastructure": { button: [687, 580, 170, 170], spot: [804, 710], stand: [804, 769] },
    "proof-of-human": { button: [857, 434, 170, 170], spot: [893, 567], stand: [893, 651] },
    "academic-research": { button: [871, 190, 170, 190], spot: [973, 344], stand: [973, 424] },
    "security-research": { button: [701, 100, 170, 170], spot: [803, 235], stand: [803, 314] },
    "ai-consciousness": { button: [325, 145, 218, 170], spot: [377, 262], stand: [377, 337] },
    "public-goods": { button: [237, 371, 180, 170], spot: [373, 451], stand: [373, 515] },
    "quantum-computing": { button: [133, 541, 211, 208], spot: [295, 710], stand: [295, 769] }
  };
  // Projects are numbered along the trail, starting at Context Engine.
  const order = trail.flatMap(([, , id]) => id || []);
  const place = id => (order.indexOf(id) - order.indexOf("context-engine") + order.length) % order.length;
  const projects = items.map((item, icon) => ({
    ...JSON.parse(item.dataset.project),
    icon,
    id: item.dataset.xboxArt,
    rows: Array.from(item.querySelectorAll("ul:not(.tweet-list) > li")),
    tweet: item.querySelector("[data-project-tweet]")?.cloneNode(true)
  })).filter(project => landmarks[project.id]).sort((a, b) => place(a.id) - place(b.id));

  const isActive = () => root.dataset.styleMode === "snes";
  // The same screens show the full card in styles/snes.css. It opens on Context
  // Engine. On larger ones Charlie waits at the ladder until a stop is chosen.
  const compact = matchMedia("(orientation: portrait), (max-height: 540px)");
  const saved = isActive() ? history.state?.orchard : null;
  let current = projects.findIndex(project => project.id === saved?.id);
  if (current < 0 && compact.matches) current = 0;

  const stops = projects.map((project, index) => {
    const { button: [left, top, wide, tall], spot: [x, y] } = landmarks[project.id];
    const stop = button("snes-stop", project.title);
    Object.assign(stop.style, position([left, top]), { width: wide / width * 100 + "%", height: tall / height * 100 + "%" });
    stop.style.setProperty("--spot", `${(x - left) / wide * 100}% ${(y - top) / tall * 100}%`);
    stop.setAttribute("aria-controls", "snes-card");
    stop.addEventListener("click", () => {
      if (index === current) return open();
      choose(index);
      card.scrollIntoView({ block: "nearest" });
    });
    stop.addEventListener("keydown", event => {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (!by || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      step(by);
      stops[current].focus();
    });
    return stop;
  });

  function position([x, y]) {
    return { left: x / width * 100 + "%", top: y / height * 100 + "%" };
  }

  const distance = ([x, y], [toX, toY]) => Math.hypot(toX - x, toY - y);

  // The walk to a stop, as points along the trail. A new choice can find Charlie
  // between two stops, so he joins the trail at its nearest stretch.
  function route(from, id) {
    let detour = Infinity, at;
    for (let i = 1; i < trail.length; i++) {
      const extra = distance(trail[i - 1], from) + distance(from, trail[i]) - distance(trail[i - 1], trail[i]);
      if (extra < detour) [detour, at] = [extra, i];
    }
    const goal = trail.findIndex(point => point[2] === id);
    const between = goal >= at ? trail.slice(at, goal + 1) : trail.slice(goal, at).reverse();
    return [from, ...between, landmarks[id].stand];
  }

  // Charlie follows the trail and faces the way he walks. Every step covers the
  // same distance. styles/snes.css shows one pose of charlie.webp.
  function walk(id) {
    const now = getComputedStyle(charlie);
    const from = [parseFloat(now.left) / map.clientWidth * width, parseFloat(now.top) / map.clientHeight * height];
    const points = route(from, id);
    const total = points.slice(1).reduce((sum, point, i) => sum + distance(points[i], point), 0);
    let walked = 0, scale = now.scale;
    const frames = points.slice(1).flatMap((end, i) => {
      const start = points[i], across = end[0] - start[0], offset = walked / total;
      if (Math.abs(across) > 12) scale = across < 0 ? "-1 1" : "1";
      walked += distance(start, end);
      return [{ ...position(start), scale, offset }, { ...position(end), scale, offset: Math.min(1, walked / total) }];
    });
    stand(id);
    if (!total || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const poses = Math.ceil(total / 58);
    for (let i = 0; i <= poses; i++) {
      const pose = i < poses ? 1 + i % 4 : 0;
      frames.push({ backgroundPositionX: pose / 4 * 100 + "%", offset: i / poses, easing: "step-end" });
    }
    charlie.animate(frames.sort((a, b) => a.offset - b.offset), Math.min(3000, total * 1.6));
  }

  function stand(id) {
    for (const animation of charlie.getAnimations()) animation.cancel();
    Object.assign(charlie.style, position(landmarks[id]?.stand || trail[0]));
    charlie.style.scale = landmarks[id]?.face === -1 ? "-1 1" : "1";
  }

  const charlie = make("span", "snes-charlie");
  charlie.setAttribute("aria-hidden", "true");
  stand(projects[current]?.id);
  const map = make("div", "snes-map", [...stops, charlie]);
  map.setAttribute("role", "group");
  map.setAttribute("aria-label", "Projects");

  const summary = make("div", "snes-summary");
  summary.setAttribute("aria-live", "polite");
  // A click focuses it, so the browser does not take the dialog for a keyboard user's.
  summary.tabIndex = -1;
  const expand = button("snes-caret");
  expand.setAttribute("aria-haspopup", "dialog");
  // Larger screens leave these two out: every stop is in easy reach there.
  const back = button("snes-arrow snes-previous", "Previous project");
  const forward = button("snes-arrow snes-next", "Next project");
  const footer = make("div", "snes-card-footer");
  const card = make("section", "snes-card snes-window", [summary, footer]);
  card.id = "snes-card";
  card.setAttribute("aria-label", "Selected project");
  list.after(make("div", "snes-home", [make("div", "snes-frame", map), card]));
  // The caret is the control. A click on the text opens the same view, and
  // dragging across it still selects text.
  expand.addEventListener("click", open);
  summary.addEventListener("click", () => {
    if (window.getSelection().isCollapsed) open();
  });

  const reader = make("div", "snes-reader");
  reader.tabIndex = 0;
  reader.setAttribute("role", "region");
  reader.setAttribute("aria-labelledby", "snes-details-title");
  reader.autofocus = true;
  const content = make("div");
  // thoughts.js runs next and fills in every tweet it finds in the page.
  const tweets = projects.flatMap(project => project.tweet || []);
  reader.append(content, ...tweets);
  const count = make("p", "snes-count");
  count.setAttribute("aria-live", "polite");
  const previous = button("snes-arrow snes-previous", "Previous project");
  const next = button("snes-arrow snes-next", "Next project");
  const collapse = button("snes-caret is-open", "Close details");
  const details = make("dialog", "snes-details", make("div", "snes-window", [
    reader, make("div", "snes-steps", [previous, count, next, collapse])
  ]));
  details.setAttribute("aria-labelledby", "snes-details-title");
  root.append(details);

  function heading(project, title) {
    const icon = make("span", "snes-icon");
    icon.style.setProperty("--icon", project.icon);
    icon.setAttribute("aria-hidden", "true");
    const element = make("div", "snes-heading", [icon, make("div", "", [title, make("p", "snes-date", project.date)])]);
    element.dataset.project = project.id;
    return element;
  }

  // Years become headings. The rest of each row keeps its original links.
  function timeline(rows) {
    const container = make("div", "snes-timeline");
    let year;
    for (const row of rows) {
      const line = make("p", "", Array.from(row.cloneNode(true).childNodes));
      const [prefix, date] = /^(\d{4}): */.exec(line.firstChild.textContent) || [];
      if (prefix) line.firstChild.textContent = line.firstChild.textContent.slice(prefix.length);
      if (date && date !== year) container.append(make("h3", "", year = date));
      container.append(line);
    }
    return container;
  }

  function renderDetails() {
    const project = projects[current];
    const title = make("h2", "snes-title", project.title);
    title.id = "snes-details-title";
    const parts = [heading(project, title), make("p", "", project.summary)];
    const used = new Set();
    if (project.rows.length) {
      const history = timeline(project.rows);
      for (const link of history.querySelectorAll("a")) used.add(link.getAttribute("href"));
      parts.push(history);
    }
    // Show each remaining destination once, under its most descriptive name.
    const isShortcut = link => project.quick.some(quick => quick.href === link.href && quick.text === link.text);
    const remaining = project.links.filter(link => !used.has(link.href));
    const references = remaining.filter(link => !isShortcut(link));
    const shortcuts = remaining.filter(isShortcut);
    if (references.length) parts.push(links("snes-references", references));
    if (shortcuts.length) parts.push(links("snes-links", shortcuts));
    content.replaceChildren(...parts);
    for (const tweet of tweets) tweet.hidden = tweet !== project.tweet;
    reader.scrollTop = 0;
    count.replaceChildren(make("span", "sr-only", project.title + ", "), progress());
  }

  const progress = () => [current + 1, projects.length].map(number => String(number).padStart(2, "0")).join(" / ");

  function select(index) {
    const project = projects[index];
    if (index !== current) walk(project.id);
    current = index;
    stops.forEach((stop, i) => {
      stop.setAttribute("aria-pressed", String(i === index));
      // Arrow keys move along the trail; Tab continues to the summary.
      stop.tabIndex = i === index ? 0 : -1;
    });
    card.hidden = false;
    // styles/snes.css shows the short name where the full one would not fit.
    const title = make("h2", "snes-title", project.cover
      ? [make("span", "snes-full", project.title), make("span", "snes-short", project.cover)] : project.title);
    summary.replaceChildren(heading(project, title), make("p", "", project.summary));
    // Only the middle changes. An arrow taken out of the page would lose its focus.
    const middle = project.quick.length ? links("snes-links", project.quick) : make("p", "snes-count", progress());
    if (footer.children.length) footer.children[1].replaceWith(middle);
    else footer.append(back, middle, forward, expand);
    expand.setAttribute("aria-label", "Open details: " + project.title);
    if (details.open) renderDetails();
  }

  function choose(index) {
    select(index);
    remember(details.open);
  }

  // The reading view is one history entry: Back closes it, and a reload or a
  // return from a link restores the same project.
  function remember(isOpen, add = false) {
    if (!isActive()) return;
    const state = { ...history.state, orchard: { id: projects[current].id, open: isOpen } };
    history[add ? "pushState" : "replaceState"](state, "");
  }

  function show() {
    renderDetails();
    details.showModal();
  }

  function open() {
    if (details.open) return;
    remember(false);
    remember(true, true);
    show();
  }

  function restore() {
    if (!isActive()) return;
    const saved = history.state?.orchard;
    if (!saved?.open) {
      if (details.open) details.close();
      return;
    }
    select(Math.max(0, projects.findIndex(project => project.id === saved.id)));
    if (!details.open) show();
  }

  details.addEventListener("close", () => {
    if (!isActive()) return;
    if (history.state?.orchard?.open) history.back();
    const stop = stops[current];
    stop.focus({ preventScroll: true });
    stop.scrollIntoView({ block: "nearest" });
  });
  window.addEventListener("popstate", () => {
    const wasOpen = details.open;
    restore();
    // Stepping through projects happened in the entry that Back just left.
    if (!history.state?.orchard?.open && (wasOpen || history.state?.orchard)) remember(false);
  });
  root.addEventListener("style-mode-change", () => {
    if (!isActive() && details.open) details.close();
  });

  function step(by) {
    // Before the first choice, the first stop holds the focus.
    choose((Math.max(0, current) + by + projects.length) % projects.length);
  }
  for (const control of [back, previous]) control.addEventListener("click", () => step(-1));
  for (const control of [forward, next]) control.addEventListener("click", () => step(1));
  collapse.addEventListener("click", () => details.close());
  details.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  });

  compact.addEventListener("change", () => {
    if (current < 0 && compact.matches) select(0);
  });

  if (current < 0) {
    card.hidden = true;
    stops.forEach((stop, i) => {
      stop.setAttribute("aria-pressed", "false");
      stop.tabIndex = i ? -1 : 0;
    });
  } else select(current);
  if (saved?.open && current >= 0) show();
})();
