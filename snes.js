// SNES Orchard builds an island map and a reading view from the project list
// already in the page. styles/snes.css shows them in that theme.
(function () {
  const root = document.body;
  if (root.dataset.embedMode) return;
  const { list, make, button, links, read, describe } = window.projectDetails;

  // The trail over the map, in pixels of the artwork, from the pond.
  // A third entry names the project whose stop is there.
  const width = 1174, height = 869;
  const trail = [
    [377, 262, "proof-of-human"], [373, 451, "quantum-computing"], [358, 516], [302, 614], [293, 665],
    [295, 710, "public-goods"], [381, 707], [459, 672], [544, 685, "academic-research"], [632, 670],
    [715, 707], [804, 710, "zuzalu-social-infrastructure"], [836, 636],
    [893, 567, "ai-consciousness"], [945, 528], [971, 479], [985, 396], [973, 344, "context-engine"],
    [949, 336], [910, 334], [867, 296], [815, 292], [803, 270], [803, 235, "security-research"]
  ];
  // Each landmark's button [left, top, width, height], the center of its year
  // sign, and where Charlie stands beside it. `face` turns him to the left.
  const landmarks = {
    "proof-of-human": { button: [325, 145, 218, 170], sign: [510, 114], stand: [251, 258] },
    "quantum-computing": { button: [237, 371, 180, 170], sign: [250, 357], stand: [424, 494], face: -1 },
    "public-goods": { button: [133, 541, 211, 208], sign: [158, 694], stand: [344, 714], face: -1 },
    "academic-research": { button: [448, 563, 192, 170], sign: [545, 762], stand: [642, 688], face: -1 },
    "zuzalu-social-infrastructure": { button: [687, 580, 170, 170], sign: [829, 760], stand: [720, 703] },
    "ai-consciousness": { button: [857, 434, 170, 170], sign: [1051, 539], stand: [797, 546] },
    "context-engine": { button: [871, 190, 170, 190], sign: [937, 136], stand: [1008, 321], face: -1 },
    "security-research": { button: [701, 100, 170, 170], sign: [803, 66], stand: [724, 267] }
  };
  const byId = new Map(read().map(project => [project.id, project]));
  const projects = trail.flatMap(([, , id]) => id ? [byId.get(id)] : []);
  const isActive = () => root.dataset.styleMode === "snes";
  // The same screens as in styles/snes.css. They show a short card, and the
  // reading view in a dialog. Larger ones have room for that view beside the map.
  const compact = matchMedia("(orientation: portrait), (max-height: 540px)");
  const saved = isActive() ? history.state?.orchard : null;
  const projectIndex = id => projects.findIndex(project => project.id === id);
  let current = projectIndex(saved?.id);
  if (current < 0) current = projectIndex("context-engine");

  const stops = projects.map((project, index) => {
    const { button: [left, top, wide, tall], sign: [x, y] } = landmarks[project.id];
    const stop = button("snes-stop", project.title);
    Object.assign(stop.style, position([left, top]), { width: wide / width * 100 + "%", height: tall / height * 100 + "%" });
    const year = make("span", "snes-year", project.date.match(/\d{4}/)[0]);
    year.id = "snes-year-" + project.id;
    Object.assign(year.style, position([x - left, y - top], wide, tall));
    stop.append(year);
    stop.setAttribute("aria-describedby", year.id);
    stop.setAttribute("aria-controls", "snes-card snes-view");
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

  function position([x, y], w = width, h = height) {
    return { left: x / w * 100 + "%", top: y / h * 100 + "%" };
  }

  const distance = ([x, y], [toX, toY]) => Math.hypot(toX - x, toY - y);

  // When interrupted mid-walk Charlie rejoins the nearest part of the path.
  function nearestSegment(from) {
    let detour = Infinity, at;
    for (let i = 1; i < trail.length; i++) {
      const extra = distance(trail[i - 1], from) + distance(from, trail[i]) - distance(trail[i - 1], trail[i]);
      if (extra < detour) [detour, at] = [extra, i];
    }
    return at;
  }

  function route(from, id) {
    // At rest Charlie stands off the path. Walk back to his own dot first.
    const start = trail.findIndex(point => point[2] === projects[current].id);
    const goal = trail.findIndex(point => point[2] === id);
    const at = charlie.getAnimations().length ? nearestSegment(from) : goal > start ? start : start + 1;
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
    Object.assign(charlie.style, position(landmarks[id].stand));
    charlie.style.scale = landmarks[id].face === -1 ? "-1 1" : "1";
  }

  const charlie = make("span", "snes-charlie");
  charlie.setAttribute("aria-hidden", "true");
  stand(projects[current].id);
  const map = make("div", "snes-map", [...stops, charlie]);
  map.setAttribute("role", "group");
  map.setAttribute("aria-label", "Projects");

  const summary = make("div", "snes-summary");
  summary.setAttribute("aria-live", "polite");
  // A click focuses it, so the browser does not take the dialog for a keyboard user's.
  summary.tabIndex = -1;
  const expand = button("snes-caret");
  expand.setAttribute("aria-haspopup", "dialog");
  const back = button("snes-arrow snes-previous", "Previous project");
  const forward = button("snes-arrow snes-next", "Next project");
  const footer = make("div", "snes-card-footer");
  const card = make("section", "snes-card snes-window", [summary, footer]);
  card.id = "snes-card";
  card.setAttribute("aria-label", "Selected project");
  const home = make("div", "snes-home", [make("div", "snes-frame", map), card]);
  list.after(home);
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
  const content = make("div");
  const tweets = projects.flatMap(project => project.tweet || []);
  reader.append(content, ...tweets);
  const count = make("p", "snes-count");
  count.setAttribute("aria-live", "polite");
  const previous = button("snes-arrow snes-previous", "Previous project");
  const next = button("snes-arrow snes-next", "Next project");
  const collapse = button("snes-caret is-open", "Close details");
  const view = make("div", "snes-view snes-window", [
    reader, make("div", "snes-steps", [previous, count, next, collapse])
  ]);
  view.id = "snes-view";
  const details = make("dialog", "snes-details");
  details.setAttribute("aria-labelledby", "snes-details-title");
  root.append(details);

  function arrange() {
    if (details.open) details.close();
    // Only a dialog should take the focus when it appears.
    reader.autofocus = compact.matches;
    (compact.matches ? details : home).append(view);
  }

  function heading(project, title) {
    const icon = make("span", "snes-icon");
    icon.style.setProperty("--icon", project.icon);
    icon.setAttribute("aria-hidden", "true");
    const element = make("div", "snes-heading", [icon, make("div", "", [title, make("p", "snes-date", project.date)])]);
    element.dataset.project = project.id;
    return element;
  }

  function renderDetails() {
    const project = projects[current];
    const title = make("h2", "snes-title", project.title);
    title.id = "snes-details-title";
    content.replaceChildren(heading(project, title), make("p", "", project.summary), ...describe(project, "snes"));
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
    const title = make("h2", "snes-title", project.cover || project.title);
    summary.replaceChildren(heading(project, title), make("p", "", project.summary));
    // Only the middle changes. An arrow taken out of the page would lose its focus.
    const middle = project.quick.length ? links("snes-links", project.quick) : make("p", "snes-count", progress());
    if (footer.children.length) footer.children[1].replaceWith(middle);
    else footer.append(back, middle, forward, expand);
    expand.setAttribute("aria-label", "Open details: " + project.title);
    if (details.open || !compact.matches) renderDetails();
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
    if (details.open || !compact.matches) return;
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
    const index = projectIndex(saved.id);
    if (index >= 0) select(index);
    if (!details.open && compact.matches) show();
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
    choose((current + by + projects.length) % projects.length);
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
    arrange();
    if (!compact.matches) renderDetails();
  });

  arrange();
  select(current);
  if (saved?.open && compact.matches) show();
})();
