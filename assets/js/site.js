"use strict";

const root = document.documentElement;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let motionEnabled = !reducedMotion.matches;
let travelTo;

if (document.body.classList.contains("landing-page")) {
  const oldSections = {
    "#research": "research.html",
    "#observations": "research.html#observations",
    "#schwarzschild-quote": "research.html#schwarzschild-quote",
    "#projects": "projects.html",
    "#publications": "publications.html",
    "#paper-grs": "publications.html#paper-grs",
    "#paper-sxp": "publications.html#paper-sxp",
    "#asi-title": "publications.html#asi-title",
    "#teaching": "teaching.html",
    "#outreach": "outreach.html",
    "#blog": "blog.html",
    "#education": "education.html",
    "#contact": "contact.html",
    "#cv": "files/CV_Web.pdf",
  };
  const section = oldSections[location.hash];
  if (section) location.replace(section);
}

const themeButton = document.querySelector("#theme");
function setTheme(theme) {
  const night = theme === "night";
  root.dataset.theme = theme;
  themeButton.innerHTML = night ? '<span aria-hidden="true">☀</span> Day' : '<span aria-hidden="true">☾</span> Night';
  themeButton.setAttribute("aria-label", night ? "Switch to day mode" : "Switch to night mode");
  document.querySelector('meta[name="theme-color"]').content = night ? "#000000" : "#e8f4ff";
}
setTheme(root.dataset.theme);
themeButton.hidden = false;
let currentWipe;
let chosenTheme = root.dataset.theme;
themeButton.addEventListener("click", () => {
  chosenTheme = chosenTheme === "night" ? "day" : "night";
  const next = chosenTheme;
  const apply = () => {
    if (chosenTheme !== next) return;
    setTheme(next);
    try { localStorage.setItem("chintan-theme", next); } catch {}
    travelTo?.(next);
  };
  if (!document.startViewTransition || reducedMotion.matches || !motionEnabled) {
    apply();
    return;
  }
  currentWipe?.skipTransition();
  const rect = themeButton.getBoundingClientRect();
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add("theme-wipe");
  const wipe = document.startViewTransition(apply);
  currentWipe = wipe;
  wipe.ready.then(() => {
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 950, easing: "cubic-bezier(.25,.7,.23,1)", pseudoElement: "::view-transition-new(root)" }
    );
  }).catch(() => {});
  wipe.finished.finally(() => {
    if (currentWipe === wipe) root.classList.remove("theme-wipe");
  }).catch(() => {});
});

const header = document.querySelector(".site-header");
const menu = document.querySelector("#menu");
const mobileNavigation = document.querySelector("#mobile-navigation");
const main = document.querySelector("#main");
const footer = document.querySelector("footer");
const narrow = matchMedia("(max-width: 940px)");

function setMenu(open) {
  mobileNavigation.hidden = !open;
  root.classList.toggle("menu-open", open);
  main.inert = open;
  footer.inert = open;
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "Close" : "Menu";
}

if (mobileNavigation) {
  header.classList.add("enhanced");
  const sizeMenu = () => {
    setMenu(false);
    menu.hidden = !narrow.matches;
  };
  sizeMenu();
  narrow.addEventListener("change", sizeMenu);
  menu.addEventListener("click", () => {
    const open = mobileNavigation.hidden;
    setMenu(open);
    if (open) mobileNavigation.querySelector("a").focus({ preventScroll: true });
  });
  mobileNavigation.addEventListener("click", event => {
    if (event.target.closest("a")) {
      setMenu(false);
      menu.focus({ preventScroll: true });
    }
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !mobileNavigation.hidden) {
      setMenu(false);
      menu.focus({ preventScroll: true });
    }
  });
}

const progress = document.querySelector("#progress");
let scrollFrame = 0;
function updateScroll() {
  scrollFrame = 0;
  const maxScroll = root.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${maxScroll > 0 ? Math.max(0, Math.min(1, scrollY / maxScroll)) : 0})`;
}
function scheduleScrollUpdate() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}
addEventListener("scroll", scheduleScrollUpdate, { passive: true });
addEventListener("resize", scheduleScrollUpdate);
addEventListener("load", scheduleScrollUpdate);
scheduleScrollUpdate();

if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      target.classList.remove("pending");
      reveal.unobserve(target);
    });
  }, { threshold: 0.08 });
  document.querySelectorAll(".reveal").forEach(node => {
    if (node.getBoundingClientRect().top < innerHeight) return;
    node.classList.add("pending");
    reveal.observe(node);
  });
}

const dialog = document.querySelector("#gallery-dialog");
const galleryImage = document.querySelector("#gallery-image");
const galleryPosition = document.querySelector("#gallery-position");
let currentGallery = [];
let photoIndex = 0;
let photoTrigger;

function showPhoto(index) {
  photoIndex = (index + currentGallery.length) % currentGallery.length;
  const link = currentGallery[photoIndex];
  galleryImage.src = link.href;
  galleryImage.alt = link.querySelector("img").alt;
  galleryPosition.textContent = `Photo ${photoIndex + 1} of ${currentGallery.length}`;
}

if (typeof dialog?.showModal === "function") {
  for (const gallery of document.querySelectorAll(".gallery")) {
    const photos = Array.from(gallery.querySelectorAll("a"));
    gallery.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      photoTrigger = link;
      currentGallery = photos;
      showPhoto(photos.indexOf(link));
      dialog.showModal();
      dialog.querySelector(".dialog-close").focus();
    });
  }
  dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.querySelector("#previous-photo").addEventListener("click", () => showPhoto(photoIndex - 1));
  dialog.querySelector("#next-photo").addEventListener("click", () => showPhoto(photoIndex + 1));
  dialog.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft") showPhoto(photoIndex - 1);
    if (event.key === "ArrowRight") showPhoto(photoIndex + 1);
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener("close", () => photoTrigger?.focus({ preventScroll: true }));
}

const pageSky = document.querySelector(".night-sky");
const pageStars = pageSky.getContext("2d");
function drawPageSky() {
  if (!pageStars) return;
  const width = pageSky.clientWidth;
  const height = pageSky.clientHeight;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  pageSky.width = Math.round(width * ratio);
  pageSky.height = Math.round(height * ratio);
  pageStars.setTransform(ratio, 0, 0, ratio, 0, 0);
  for (let i = 0; i < Math.round(width * height / 3200); i += 1) {
    const brightness = Math.random();
    pageStars.fillStyle = i % 4 === 0 ? "#ffdfc1" : "#dce8ff";
    pageStars.globalAlpha = .19 + brightness * .48;
    pageStars.beginPath();
    pageStars.arc(Math.random() * width, Math.random() * height, .42 + brightness ** 5 * 1.28, 0, 2 * Math.PI);
    pageStars.fill();
  }
}
drawPageSky();
if ("ResizeObserver" in window) new ResizeObserver(drawPageSky).observe(pageSky);

if (document.querySelector("#nasa-disc")) initHero();

function initHero() {
  const hero = document.querySelector("#home");
  const disc = document.querySelector("#nasa-disc");
  const pulsar = document.querySelector("#nasa-pulsar");
  const stars = document.querySelector(".hero-stars");
  const sky = stars.getContext("2d");
  const starColors = ["#e8efff", "#a7caff", "#fff0c5", "#ffc8a7", "#eecaff"];
  const points = Array.from({ length: 220 }, () => ({
    x: (Math.random() - .5) * 2.2,
    y: (Math.random() - .5) * 2.2,
    depth: .25 + Math.random() * .75,
    size: .45 + Math.random() * 1.6,
    color: starColors[Math.floor(Math.random() * starColors.length)]
  }));
  let skyWidth = 0;
  let skyHeight = 0;
  let skyRatio = 1;
  function resizeSky() {
    skyWidth = stars.clientWidth;
    skyHeight = stars.clientHeight;
    skyRatio = Math.min(devicePixelRatio || 1, 2);
    stars.width = Math.round(skyWidth * skyRatio);
    stars.height = Math.round(skyHeight * skyRatio);
  }
  function paintStars(progress, flight) {
    if (!sky || flight <= 0) return;
    sky.setTransform(skyRatio, 0, 0, skyRatio, 0, 0);
    sky.clearRect(0, 0, skyWidth, skyHeight);
    const midpoint = .5;
    const pivotX = skyWidth * .57;
    const pivotY = skyHeight * .5;
    const zoomAt = point => 1.53 - 1.19 * ease(2 * Math.min(point, 1 - point));
    const travelDirection = Math.sign(destination - progress);
    const earlier = Math.max(0, Math.min(1, progress - travelDirection * .12));
    const zoom = zoomAt(progress);
    const tailZoom = zoomAt(earlier);
    for (const star of points) {
      const depthScale = 1 / (star.depth + .35);
      const dx = star.x * skyWidth * .5 * depthScale;
      const dy = star.y * skyHeight * .5 * depthScale;
      const x = pivotX + dx * zoom;
      const y = pivotY + dy * zoom;
      const tailX = pivotX + dx * tailZoom;
      const tailY = pivotY + dy * tailZoom;
      const radius = star.size * (1.08 - star.depth * .48);
      const brightness = 1 - star.depth * .6;
      if (Math.hypot(x - tailX, y - tailY) > 2) {
        const trail = sky.createLinearGradient(tailX, tailY, x, y);
        trail.addColorStop(0, star.color + "00");
        trail.addColorStop(1, star.color + "df");
        sky.globalAlpha = brightness * (.36 + .64 * Math.min(1, Math.abs(progress - midpoint) * 3));
        sky.strokeStyle = trail;
        sky.lineWidth = radius * 1.25;
        sky.beginPath();
        sky.moveTo(tailX, tailY);
        sky.lineTo(x, y);
        sky.stroke();
      }
      sky.fillStyle = star.color;
      sky.globalAlpha = brightness;
      sky.beginPath();
      sky.arc(x, y, radius, 0, 2 * Math.PI);
      sky.fill();
    }
  }
  resizeSky();
  if ("ResizeObserver" in window) new ResizeObserver(resizeSky).observe(stars);
  const motion = document.querySelector("#motion");
  const videos = [pulsar, disc];
  let heroVisible = true;
  let destination = root.dataset.theme === "night" ? 1 : 0;
  let position = destination;
  let skyFrame = 0;
  let previousFrameTime = 0;

  function syncPlayback() {
    const activeVideo = videos[destination];
    videos.forEach((video, index) => {
      const inFlight = position !== destination && !reducedMotion.matches;
      if ((index !== destination && !inFlight) || !motionEnabled || !heroVisible || document.hidden) {
        video.pause();
      } else {
        video.muted = true;
        video.play().catch(() => {});
      }
    });
    motion.textContent = motionEnabled ? "Pause motion" : "Play motion";
    motion.hidden = activeVideo.error !== null;
  }

  function ease(value) {
    const x = Math.max(0, Math.min(value, 1));
    return x * x * (3 - 2 * x);
  }

  function drawSky() {
    const dayDistance = ease(position / .59);
    const nightDistance = ease((1 - position) / .59);
    const flight = Math.min(1, 2 * Math.min(position, 1 - position));
    pulsar.style.opacity = 1 - ease((position - .09) / .34);
    disc.style.opacity = 1 - ease((1 - position - .09) / .34);
    pulsar.style.transform = `scale(${1 - .72 * dayDistance}) translateX(${dayDistance * -12}%)`;
    disc.style.transform = `scale(${1 - .72 * nightDistance}) translateX(${nightDistance * 12}%)`;
    stars.style.opacity = ease((flight - .09) / .61);
    paintStars(position, flight);
  }

  function fly(time) {
    const step = Math.min(time - previousFrameTime, 40) / 4600;
    previousFrameTime = time;
    const distance = destination - position;
    position += Math.sign(distance) * Math.min(step, Math.abs(distance));
    drawSky();
    skyFrame = position === destination ? 0 : requestAnimationFrame(fly);
    if (!skyFrame) syncPlayback();
  }

  travelTo = function moveToTheme(theme) {
    destination = theme === "night" ? 1 : 0;
    syncPlayback();
    if (!motionEnabled || reducedMotion.matches || !heroVisible) {
      cancelAnimationFrame(skyFrame);
      skyFrame = 0;
      position = destination;
      drawSky();
      syncPlayback();
    } else if (!skyFrame) {
      previousFrameTime = performance.now();
      skyFrame = requestAnimationFrame(fly);
    }
  };

  motion.addEventListener("click", () => {
    motionEnabled = !motionEnabled;
    travelTo(root.dataset.theme);
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) motionEnabled = false;
    travelTo(root.dataset.theme);
  });
  document.addEventListener("visibilitychange", syncPlayback);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      heroVisible = entry.isIntersecting;
      if (heroVisible) syncPlayback();
      else travelTo(root.dataset.theme);
    }).observe(hero);
  }
  drawSky();
  syncPlayback();
}
