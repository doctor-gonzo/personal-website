(function () {
  const carousel = document.querySelector("[data-picture-carousel]");
  const carouselImage = document.querySelector("[data-picture-carousel-image]");
  const carouselTitle = document.querySelector("[data-picture-carousel-title]");
  const carouselPosition = document.querySelector("[data-picture-carousel-position]");
  const carouselOpen = document.querySelector("[data-picture-open]");
  const previousButton = document.querySelector("[data-picture-previous]");
  const nextButton = document.querySelector("[data-picture-next]");
  const thumbnailList = document.querySelector("[data-picture-thumbnails]");
  const filterButtons = Array.from(document.querySelectorAll("[data-picture-filter]"));
  const grid = document.getElementById("picture-list");
  const gridBrowser = grid.closest("details");
  const gridTitle = document.querySelector("[data-picture-grid-title]");
  const gridDescription = document.querySelector("[data-picture-grid-description]");
  const dialog = document.getElementById("picture-dialog");
  const dialogImage = document.getElementById("picture-dialog-image");
  const dialogTitle = document.getElementById("picture-dialog-title");
  const dialogDetails = document.getElementById("picture-dialog-details");

  // Start the requested preview while the manifest loads. A direct Camera
  // link should not also download the default AI artwork.
  const requested = window.location.hash.slice(1).toLowerCase();
  const initialFilter = ["ai", "camera"].includes(requested) ? requested : "all";
  const first = initialFilter === "all"
    ? carouselImage.dataset.ai || carouselImage.dataset.camera
    : carouselImage.dataset[initialFilter];
  carouselImage.className = "picture-carousel-image";
  carouselImage.hidden = false;
  if (first) carouselImage.src = first;

  const collectionCopy = {
    all: {
      label: "All pictures",
      description: "AI-assisted images and photography."
    },
    ai: {
      label: "AI collection",
      description: "Midjourney and other AI-assisted images."
    },
    camera: {
      label: "Camera collection",
      description: "Photography by Charlie Thompson."
    }
  };

  let allPictures = [];
  let visiblePictures = [];
  let activeFilter = "all";
  let currentIndex = 0;
  let selectedThumbnail;
  let gridReady = false;

  function variant(src, size) {
    return src.replace("pictures/", "pictures/generated/") + "." + size + ".webp";
  }

  // Only prepare images near the visible strip or grid, even on long collections.
  const observer = typeof IntersectionObserver === "function" && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const image = entry.target;
      observer.unobserve(image);
      image.src = image.dataset.src;
    }
  }, { rootMargin: "240px" });

  function loadSmallImage(image, item, size) {
    const src = variant(item.src, size);
    if (observer) {
      image.dataset.src = src;
      observer.observe(image);
    } else {
      image.loading = "lazy";
      image.src = src;
    }
  }

  function normalizeCollections(payload) {
    if (Array.isArray(payload)) {
      return payload.map((item) => {
        const category = String(item.category || item.collection || "camera").toLowerCase();
        const collection = category === "ai" || category === "midjourney" ? "ai" : "camera";
        return { ...item, collection };
      });
    }

    const aiPictures = Array.isArray(payload?.ai)
      ? payload.ai.map((item) => ({ ...item, collection: "ai" }))
      : [];
    const cameraPictures = Array.isArray(payload?.camera)
      ? payload.camera.map((item) => ({ ...item, collection: "camera" }))
      : [];

    return [...aiPictures, ...cameraPictures];
  }

  function pictureAlt(item) {
    return item.alt || item.title || "Picture by Charlie Thompson";
  }

  function pictureDetails(item) {
    return [item.date, item.location, item.caption].filter(Boolean).join(" - ");
  }

  function openPicture(item) {
    if (!item) return;

    dialogImage.src = item.src;
    dialogImage.alt = pictureAlt(item);
    dialogTitle.textContent = item.title || "Picture";
    dialogDetails.textContent = pictureDetails(item);

    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    }
  }

  function pictureItem(item) {
    const li = document.createElement("li");
    li.className = "picture-item";

    const button = document.createElement("button");
    button.className = "picture-button";
    button.type = "button";
    button.addEventListener("click", () => openPicture(item));

    const image = document.createElement("img");
    loadSmallImage(image, item, "grid");
    image.alt = pictureAlt(item);

    const text = document.createElement("span");
    text.className = "picture-card-copy";

    const title = document.createElement("strong");
    title.className = "picture-title";
    title.textContent = item.title || "Untitled";

    const collection = document.createElement("span");
    collection.className = "picture-card-collection";
    collection.textContent = item.collection === "ai" ? "AI" : "Camera";

    text.append(title, collection);
    button.append(image, text);
    li.append(button);
    return li;
  }

  function renderGrid() {
    if (!gridBrowser.open || gridReady) return;
    gridReady = true;
    const copy = collectionCopy[activeFilter];
    grid.textContent = "";
    gridTitle.textContent = copy.label;
    gridDescription.textContent = copy.description;

    if (!visiblePictures.length) {
      const empty = document.createElement("li");
      empty.className = "picture-empty";
      empty.textContent = "No pictures are available in this collection yet.";
      grid.append(empty);
      return;
    }

    visiblePictures.forEach((item) => grid.append(pictureItem(item)));
    markGrid();
  }

  function markGrid() {
    grid.querySelectorAll(".picture-button").forEach((button, index) => {
      if (index === currentIndex) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    });
  }

  function renderThumbnails() {
    if (observer) observer.disconnect();
    selectedThumbnail = null;
    gridReady = false;
    grid.replaceChildren();
    thumbnailList.textContent = "";

    visiblePictures.forEach((item, index) => {
      const li = document.createElement("li");
      const button = document.createElement("button");
      const image = document.createElement("img");

      button.className = "picture-carousel-thumbnail";
      button.type = "button";
      button.setAttribute("aria-label", `Show ${item.title || `picture ${index + 1}`}`);
      button.addEventListener("click", () => showPicture(index));

      loadSmallImage(image, item, "thumb");
      image.alt = "";

      button.append(image);
      li.append(button);
      thumbnailList.append(li);
    });
  }

  function showPicture(index) {
    if (!visiblePictures.length) {
      previousButton.disabled = true;
      nextButton.disabled = true;
      carouselOpen.disabled = true;
      carouselOpen.setAttribute("aria-label", "No picture to open");
      carouselImage.removeAttribute("src");
      carouselImage.alt = "";
      carouselPosition.textContent = "0 / 0";
      carouselTitle.textContent = "No pictures available";
      return;
    }

    currentIndex = (index + visiblePictures.length) % visiblePictures.length;
    const item = visiblePictures[currentIndex];
    const title = item.title || "Untitled";

    carouselImage.src = variant(item.src, "preview");
    carouselImage.alt = pictureAlt(item);
    carouselTitle.textContent = title;
    carouselPosition.textContent = `${currentIndex + 1} / ${visiblePictures.length}`;
    // ASCII shows two digits.
    carouselPosition.dataset.count = [currentIndex + 1, visiblePictures.length].map(number => String(number).padStart(2, "0")).join(" / ");
    carouselOpen.setAttribute("aria-label", `Open ${title}`);
    carouselOpen.disabled = false;

    previousButton.disabled = visiblePictures.length < 2;
    nextButton.disabled = visiblePictures.length < 2;

    selectedThumbnail?.classList.remove("is-current");
    selectedThumbnail?.removeAttribute("aria-current");
    selectedThumbnail = thumbnailList.children[currentIndex].firstElementChild;
    selectedThumbnail.classList.add("is-current");
    selectedThumbnail.setAttribute("aria-current", "true");
    markGrid();
    const centeredLeft = selectedThumbnail.offsetLeft - ((thumbnailList.clientWidth - selectedThumbnail.offsetWidth) / 2);
    const left = Math.max(0, Math.min(centeredLeft, thumbnailList.scrollWidth - thumbnailList.clientWidth));
    // Animating across a long rail would load all the thumbnails along the way.
    const nearby = Math.abs(left - thumbnailList.scrollLeft) <= thumbnailList.clientWidth;
    thumbnailList.scrollTo({ behavior: nearby ? "smooth" : "instant", left });
  }

  function updateHash() {
    const nextUrl = new URL(window.location.href);
    nextUrl.hash = activeFilter === "all" ? "" : activeFilter;
    history.replaceState(null, "", nextUrl);
  }

  function selectFilter(filter, options = {}) {
    if (!collectionCopy[filter]) return;

    activeFilter = filter;
    visiblePictures = filter === "all"
      ? allPictures
      : allPictures.filter((item) => item.collection === filter);
    currentIndex = 0;

    filterButtons.forEach((button) => {
      const isActive = button.dataset.pictureFilter === filter;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });

    renderThumbnails();
    renderGrid();
    showPicture(0);

    if (options.updateHash !== false) {
      updateHash();
    }
  }

  gridBrowser.addEventListener("toggle", renderGrid);
  // Xbox swaps the grid with the filmstrip, so both follow one selection.
  ["focusin", "click"].forEach((type) => grid.addEventListener(type, (event) => {
    const index = Array.from(grid.children).indexOf(event.target.closest("li"));
    if (document.body.dataset.styleMode === "xbox360" && index >= 0) showPicture(index);
  }));
  previousButton.addEventListener("click", () => showPicture(currentIndex - 1));
  nextButton.addEventListener("click", () => showPicture(currentIndex + 1));
  carouselOpen.addEventListener("click", () => openPicture(visiblePictures[currentIndex]));

  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showPicture(currentIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showPicture(currentIndex + 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      showPicture(0);
    } else if (event.key === "End") {
      event.preventDefault();
      showPicture(visiblePictures.length - 1);
    }
  });

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => selectFilter(button.dataset.pictureFilter));
  });

  const pictureDataUrl = window.__withSiteRelease
    ? window.__withSiteRelease("./data/pictures.json")
    : "./data/pictures.json";

  fetch(pictureDataUrl)
    .then((response) => response.ok ? response.json() : {})
    .then((payload) => {
      allPictures = normalizeCollections(payload);
      selectFilter(initialFilter, { updateHash: false });
    })
    .catch(() => {
      allPictures = [];
      visiblePictures = [];
      renderThumbnails();
      renderGrid();
      showPicture(0);
      carouselTitle.textContent = "Pictures unavailable";
    });
}());
