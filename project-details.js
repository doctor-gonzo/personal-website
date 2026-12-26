// The projects already in the page, as data and as full details. SNES Orchard and
// Blueprint ASCII each draw their own Home from them.
window.projectDetails = (function () {
  const list = document.querySelector("#work > ul");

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

  // Each theme gets its own copy of a tweet. thoughts.js runs last and fills in
  // every tweet it finds in the page.
  const read = () => Array.from(list.querySelectorAll(":scope > li[data-project]"), (item, icon) => ({
    ...JSON.parse(item.dataset.project),
    icon,
    id: item.dataset.xboxArt,
    rows: Array.from(item.querySelectorAll("ul:not(.tweet-list) > li")),
    tweet: item.querySelector("[data-project-tweet]")?.cloneNode(true)
  }));

  // Years become headings. The rest of each row keeps its original links.
  function timeline(className, rows) {
    const container = make("div", className);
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

  // Everything after the summary, with each destination once, under its most
  // descriptive name. The theme's name starts the class names.
  function describe(project, theme) {
    const parts = [], used = new Set();
    if (project.rows.length) {
      const history = timeline(theme + "-timeline", project.rows);
      for (const link of history.querySelectorAll("a")) used.add(link.getAttribute("href"));
      parts.push(history);
    }
    const isShortcut = link => project.quick.some(quick => quick.href === link.href && quick.text === link.text);
    const remaining = project.links.filter(link => !used.has(link.href));
    const references = remaining.filter(link => !isShortcut(link));
    const shortcuts = remaining.filter(isShortcut);
    if (references.length) parts.push(links(theme + "-references", references));
    if (shortcuts.length) parts.push(links(theme + "-links", shortcuts));
    return parts;
  }

  return { list, make, button, links, read, describe };
})();
