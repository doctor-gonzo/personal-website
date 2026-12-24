// SNES Orchard builds an archipelago map and a full-screen reading view from the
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

  const projects = items.map(item => ({
    ...JSON.parse(item.dataset.project),
    id: item.dataset.xboxArt,
    rows: Array.from(item.querySelectorAll("ul:not(.tweet-list) > li")),
    tweet: item.querySelector("[data-project-tweet]")?.cloneNode(true)
  }));
  // Where each project's stop is on the map, in pixels of the artwork.
  const width = 1460, height = 988;
  const places = [
    [405, 550], [302, 248], [723, 295], [1145, 252], // Context Engine, castle, quantum computer, glass head
    [1051, 550], [312, 868], [685, 880], [1187, 873] // terraces, clock tower, hedge garden, hands
  ];
  // The painted paths: two stops, and the turns between them.
  const paths = [
    [1, 2, [405, 248], [530, 268]],
    [2, 3, [920, 268], [1050, 252]],
    [3, 4, [1205, 270], [1232, 320], [1195, 375], [1055, 435], [1035, 480]],
    [4, 0, [995, 470], [870, 412], [695, 430], [625, 460], [575, 520], [515, 548]],
    [0, 5, [345, 550], [285, 570], [260, 620], [265, 670], [285, 830]],
    [5, 6, [395, 860], [495, 858], [595, 875]],
    [6, 4, [595, 860], [545, 720], [515, 685], [835, 553], [955, 540]],
    [4, 7, [1115, 555], [1165, 600], [1145, 650], [1055, 670], [955, 695], [900, 750], [915, 820], [995, 865]]
  ];
  const isActive = () => root.dataset.styleMode === "snes";
  const saved = isActive() ? history.state?.orchard : null;
  let current = Math.max(0, projects.findIndex(project => project.id === saved?.id));

  const stops = projects.map((project, index) => {
    const stop = button("snes-stop", project.title);
    stand(stop, index);
    stop.setAttribute("aria-controls", "snes-card");
    stop.addEventListener("click", () => {
      if (index === current) return open();
      choose(index);
      card.scrollIntoView({ block: "nearest" });
    });
    stop.addEventListener("keydown", event => {
      const direction = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[event.key];
      if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const next = neighbor(index, direction);
      if (next === undefined) return;
      choose(next);
      stops[next].focus({ preventScroll: true });
      stops[next].scrollIntoView({ block: "nearest" });
    });
    return stop;
  });

  function position([x, y]) {
    return { left: x / width * 100 + "%", top: y / height * 100 + "%" };
  }

  function stand(element, index) {
    Object.assign(element.style, position(places[index]));
  }

  // The nearest stop that way. One straight ahead beats one off to the side.
  function neighbor(index, [x, y]) {
    const [fromX, fromY] = places[index];
    let best, distance = Infinity;
    places.forEach(([toX, toY], next) => {
      const ahead = (toX - fromX) * x + (toY - fromY) * y;
      const aside = Math.abs((toX - fromX) * y + (toY - fromY) * x);
      if (ahead <= aside * .5 || ahead + aside * 2 >= distance) return;
      [best, distance] = [next, ahead + aside * 2];
    });
    return best;
  }

  const distance = ([x, y], [toX, toY]) => Math.hypot(toX - x, toY - y);
  const lengthOf = points => points.slice(1).reduce((sum, point, i) => sum + distance(points[i], point), 0);

  // The shortest walk to a stop, as points along the paths. A new choice can
  // find Yoshi between two stops, so he sets off from either end of that path.
  function route(from, to) {
    let detour = Infinity, walks, best;
    for (const [a, b, ...turns] of paths) {
      const line = [places[a], ...turns, places[b]];
      for (let i = 1; i < line.length; i++) {
        const extra = distance(line[i - 1], from) + distance(from, line[i]) - distance(line[i - 1], line[i]);
        if (extra >= detour) continue;
        detour = extra;
        walks = [
          { seen: [a], points: [from, ...line.slice(0, i).reverse()] },
          { seen: [b], points: [from, ...line.slice(i)] }
        ];
      }
    }
    for (const { seen, points } of walks) {
      const at = seen.at(-1);
      if (at === to && (!best || lengthOf(points) < lengthOf(best))) best = points;
      for (const [a, b, ...turns] of paths) {
        const next = at === a ? b : at === b ? a : undefined;
        if (next === undefined || seen.includes(next)) continue;
        walks.push({ seen: [...seen, next], points: [...points, ...(at === a ? turns : turns.toReversed()), places[next]] });
      }
    }
    return best;
  }

  // Yoshi follows the painted path and faces the way he walks. Every step covers
  // the same distance. styles/snes.css shows one pose of yoshi-walk.webp.
  function walk(to) {
    const now = getComputedStyle(yoshi);
    const from = [parseFloat(now.left) / map.clientWidth * width, parseFloat(now.top) / map.clientHeight * height];
    const points = route(from, to), total = lengthOf(points);
    let walked = 0, scale = now.scale;
    const frames = points.slice(1).flatMap((end, i) => {
      const start = points[i], across = end[0] - start[0], offset = walked / total;
      if (Math.abs(across) > 12) scale = across < 0 ? "-1 1" : "1";
      walked += distance(start, end);
      return [{ ...position(start), scale, offset }, { ...position(end), scale, offset: Math.min(1, walked / total) }];
    });
    for (const animation of yoshi.getAnimations()) animation.cancel();
    stand(yoshi, to);
    yoshi.style.scale = scale;
    if (!total || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const poses = Math.ceil(total / 44);
    for (let i = 0; i <= poses; i++) {
      const pose = i < poses ? 1 + i % 4 : 0;
      frames.push({ backgroundPositionX: pose / 4 * 100 + "%", offset: i / poses, easing: "step-end" });
    }
    yoshi.animate(frames.sort((a, b) => a.offset - b.offset), Math.min(3000, total * 1.7));
  }

  const yoshi = make("span", "snes-yoshi");
  yoshi.setAttribute("aria-hidden", "true");
  stand(yoshi, current);
  const map = make("div", "snes-map", [...stops, yoshi]);
  map.setAttribute("role", "group");
  map.setAttribute("aria-label", "Projects");

  const summary = make("div", "snes-summary");
  summary.setAttribute("aria-live", "polite");
  // A click focuses it, so the browser does not take the dialog for a keyboard user's.
  summary.tabIndex = -1;
  const expand = button("snes-caret");
  expand.setAttribute("aria-haspopup", "dialog");
  const footer = make("div", "snes-card-footer");
  const card = make("section", "snes-card snes-window", [summary, footer]);
  card.id = "snes-card";
  card.setAttribute("aria-label", "Selected project");
  list.after(make("div", "snes-home", [map, card]));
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
  const previous = button("snes-previous", "Previous project", "Previous");
  const next = button("snes-next", "Next project", "Next");
  const collapse = button("snes-caret is-open", "Close details");
  const details = make("dialog", "snes-details", make("div", "snes-window", [
    reader, make("div", "snes-steps", [previous, count, next, collapse])
  ]));
  details.setAttribute("aria-labelledby", "snes-details-title");
  root.append(details);

  function heading(project, title) {
    const icon = make("span", "snes-icon");
    icon.style.setProperty("--icon", projects.indexOf(project));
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
    const pad = number => String(number).padStart(2, "0");
    count.replaceChildren(make("span", "sr-only", project.title + ", "), `${pad(current + 1)} / ${pad(projects.length)}`);
  }

  function select(index) {
    if (index !== current) walk(index);
    current = index;
    const project = projects[index];
    stops.forEach((stop, i) => {
      stop.setAttribute("aria-pressed", String(i === index));
      // Arrow keys move around the map; Tab continues to the summary.
      stop.tabIndex = i === index ? 0 : -1;
    });
    summary.replaceChildren(heading(project, make("h2", "snes-title", project.cover || project.title)), make("p", "", project.summary));
    footer.replaceChildren(links("snes-links", project.quick), expand);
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

  const step = by => choose((current + by + projects.length) % projects.length);
  previous.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  collapse.addEventListener("click", () => details.close());
  details.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  });

  select(current);
  if (saved?.open) show();
})();
