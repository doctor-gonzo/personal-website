// Blueprint ASCII: Home with its full-screen details, and the contents of the two
// long pages. styles/ascii.css shows them in that theme.
(function () {
  const root = document.body;
  if (root.dataset.embedMode) return;
  const isActive = () => root.dataset.styleMode === "ascii";
  const twoDigits = number => String(number).padStart(2, "0");

  function buildHome() {
    const { list, make, button, links, read, describe } = window.projectDetails;
    const projects = read();
    const find = id => Math.max(0, projects.findIndex(project => project.id === id));
    const name = project => project.cover || project.title;
    // The same screens as in styles/ascii.css. They have a list and the wide drawing.
    const wide = matchMedia("(min-width: 900px) and (min-height: 541px)");
    let current = find(history.state?.ascii?.id);

    const rows = projects.map((project, index) => {
      const row = button("", "", [make("span", "", twoDigits(index + 1)), name(project)]);
      row.setAttribute("aria-controls", "ascii-project");
      row.addEventListener("click", () => choose(index));
      return row;
    });
    const menu = make("ol", "ascii-projects", rows.map(row => make("li", "", row)));
    menu.addEventListener("keydown", event => {
      const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (!by || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      step(by);
      rows[current].focus();
    });

    const art = make("div", "ascii-art");
    art.setAttribute("aria-hidden", "true");

    // Home and the details each have a set of steps.
    const counts = [];
    function steps() {
      const [previous, next] = [["previous", -1], ["next", 1]].map(([direction, by]) => {
        const arrow = button("ascii-arrow ascii-" + direction, (by < 0 ? "Previous" : "Next") + " project");
        arrow.addEventListener("click", () => step(by));
        return arrow;
      });
      const count = make("p", "ascii-count");
      count.setAttribute("aria-live", "polite");
      counts.push(count);
      return make("div", "ascii-steps", [previous, count, next]);
    }

    // All the summaries share one place, which is as tall as the longest of them.
    const summaries = projects.map(project => make("section", "", [
      make("h2", "ascii-title", name(project)), make("p", "ascii-date", project.date),
      make("p", "", project.summary), links("ascii-links", project.quick)
    ]));
    const expand = button("ascii-caret");
    expand.setAttribute("aria-haspopup", "dialog");
    expand.addEventListener("click", open);
    const summary = make("div", "ascii-summary", [...summaries, expand]);
    summary.id = "ascii-project";
    list.after(make("div", "ascii-home", [menu, art, steps(), summary]));

    const content = make("div");
    const tweets = projects.flatMap(project => project.tweet || []);
    const reader = make("div", "ascii-reader", [content, ...tweets]);
    reader.tabIndex = 0;
    reader.autofocus = true;
    reader.setAttribute("role", "region");
    reader.setAttribute("aria-labelledby", "ascii-details-title");
    const collapse = button("ascii-caret is-open", "Close details");
    collapse.addEventListener("click", () => details.close());
    const footer = steps();
    footer.append(collapse);
    const details = make("dialog", "ascii-details", [reader, footer]);
    details.setAttribute("aria-labelledby", "ascii-details-title");
    details.addEventListener("keydown", event => {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (by && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) step(by);
    });
    root.append(details);

    const draw = () => art.replaceChildren(window.asciiArt(projects[current].id, wide.matches));

    function renderDetails() {
      const project = projects[current];
      const title = make("h2", "ascii-title", project.title);
      title.id = "ascii-details-title";
      content.replaceChildren(title, make("p", "ascii-date", project.date), make("p", "", project.summary), ...describe(project, "ascii"));
      for (const tweet of tweets) tweet.hidden = tweet !== project.tweet;
      reader.scrollTop = 0;
    }

    function select(index) {
      current = index;
      rows.forEach((row, i) => {
        row.setAttribute("aria-pressed", String(i === index));
        // Up and Down move along the list. Tab leaves it.
        row.tabIndex = i === index ? 0 : -1;
      });
      summaries.forEach((item, i) => item.classList.toggle("is-current", i === index));
      for (const count of counts) {
        count.replaceChildren(make("span", "sr-only", projects[index].title + ", "), `${twoDigits(index + 1)} / ${twoDigits(projects.length)}`);
      }
      expand.setAttribute("aria-label", "Open details: " + projects[index].title);
      draw();
      if (details.open) renderDetails();
    }

    function choose(index) {
      select(index);
      remember(details.open);
    }
    const step = by => choose((current + by + projects.length) % projects.length);

    // Open details are one history entry. Back closes them, and a reload or a return
    // from a link restores the same project.
    function remember(isOpen, add = false) {
      if (!isActive()) return;
      history[add ? "pushState" : "replaceState"]({ ...history.state, ascii: { id: projects[current].id, open: isOpen } }, "");
    }
    const isRemembered = () => Boolean(history.state?.ascii?.open);

    function show() {
      renderDetails();
      details.showModal();
    }

    function open() {
      // Closing leaves the entry a moment later.
      if (details.open || isRemembered()) return;
      remember(false);
      remember(true, true);
      show();
    }

    details.addEventListener("close", () => {
      if (isRemembered()) history.back();
      if (isActive()) expand.focus({ preventScroll: true });
    });
    window.addEventListener("popstate", () => {
      if (!isActive()) return;
      if (isRemembered()) {
        select(find(history.state.ascii.id));
        if (!details.open) show();
        return;
      }
      if (details.open) details.close();
      // The selection may have changed in the entry that Back just left.
      if (history.state?.ascii) remember(false);
    });
    root.addEventListener("style-mode-change", () => {
      if (!isActive()) details.close();
      else if (!details.open && isRemembered()) remember(false);
    });
    wide.addEventListener("change", draw);

    select(current);
    if (isActive() && isRemembered()) show();
  }

  // The headings of a long page, in its margin or folded above it on a phone.
  function buildContents() {
    const main = document.querySelector("main");
    const wide = matchMedia("(min-width: 900px)");
    const contents = document.createElement("details");
    contents.className = "ascii-contents";
    contents.innerHTML = '<summary>Contents</summary><nav aria-label="Contents"><ol></ol></nav>';

    const sections = main.querySelectorAll("h1, h2, .argument-card > summary, .agent-panel-label, .map-panel strong, .report-page");
    sections.forEach((section, index) => {
      section.id ||= "section-" + (index + 1);
      const item = document.createElement("li"), link = document.createElement("a");
      link.href = "#" + section.id;
      if (section.matches(".report-page")) {
        const page = section.querySelector("figcaption").textContent;
        item.className = "ascii-page";
        link.textContent = twoDigits(/\d+/.exec(page)[0]);
        link.setAttribute("aria-label", page);
      } else {
        if (section.matches(".argument-card > summary")) item.className = "ascii-part";
        link.textContent = section.textContent.replace(/^\W+/, "").trim();
      }
      link.addEventListener("click", () => {
        const folded = section.closest("details");
        if (folded) folded.open = true;
        contents.open = wide.matches;
      });
      item.append(link);
      contents.querySelector("ol").append(item);
    });

    const unfold = () => { contents.open = wide.matches; };
    wide.addEventListener("change", unfold);
    unfold();
    main.prepend(contents);
  }

  if (document.querySelector("#work")) buildHome();
  else buildContents();
})();
