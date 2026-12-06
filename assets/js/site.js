"use strict";

const root = document.documentElement;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

const themeButton = document.querySelector("#theme");
function setTheme(theme) {
  const night = theme === "night";
  root.dataset.theme = theme;
  themeButton.innerHTML = night ? '<span aria-hidden="true">☀</span> Day' : '<span aria-hidden="true">☾</span> Night';
  themeButton.setAttribute("aria-label", night ? "Switch to day mode" : "Switch to night mode");
  document.querySelector('meta[name="theme-color"]').content = night ? "#11121a" : "#f8f6f1";
}
setTheme(root.dataset.theme);
themeButton.hidden = false;
themeButton.addEventListener("click", () => {
  const next = root.dataset.theme === "night" ? "day" : "night";
  setTheme(next);
  try { localStorage.setItem("chintan-theme", next); } catch {}
  travelTo(next);
});

const header = document.querySelector(".site-header");
const nav = document.querySelector("#navigation");
const menu = document.querySelector("#menu");
const narrow = matchMedia("(max-width: 760px)");
header.classList.add("enhanced");
function closeMenu() {
  nav.classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
}
function sizeMenu() {
  menu.hidden = !narrow.matches;
  closeMenu();
}
sizeMenu();
narrow.addEventListener("change", sizeMenu);
menu.addEventListener("click", () => {
  const expanded = nav.classList.toggle("open");
  menu.setAttribute("aria-expanded", String(expanded));
});
header.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    closeMenu();
    menu.focus();
  }
});
nav.addEventListener("click", event => {
  const link = event.target.closest("a");
  if (!link || menu.hidden) return;
  closeMenu();
  const section = document.querySelector(link.hash);
  section.setAttribute("tabindex", "-1");
  section.focus({ preventScroll: true });
});

const navLinks = Array.from(nav.querySelectorAll("a"));
const sections = navLinks.map(link => document.querySelector(link.hash));
const progress = document.querySelector("#progress");
let scrollFrame = 0;
function updateScroll() {
  scrollFrame = 0;
  const maxScroll = root.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${maxScroll > 0 ? Math.max(0, Math.min(1, scrollY / maxScroll)) : 0})`;
  let active = -1;
  const marker = header.offsetHeight + 90;
  sections.forEach((section, index) => {
    if (section.getBoundingClientRect().top < marker) active = index;
  });
  if (maxScroll > 0 && scrollY >= maxScroll - 2) active = sections.length - 1;
  navLinks.forEach((link, index) => {
    if (index === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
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
const galleryCaption = document.querySelector("#gallery-caption");
let currentGallery = [];
let photoIndex = 0;
let photoTrigger;

function showPhoto(index) {
  photoIndex = (index + currentGallery.length) % currentGallery.length;
  const link = currentGallery[photoIndex];
  galleryImage.src = link.href;
  galleryImage.alt = link.querySelector("img").alt;
  galleryCaption.textContent = `${link.querySelector("span").textContent} · ${photoIndex + 1} of ${currentGallery.length}`;
}

if (typeof dialog.showModal === "function") {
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

const hero = document.querySelector("#home");
const disc = document.querySelector("#nasa-disc");
const pulsar = document.querySelector("#nasa-pulsar");
const stars = document.querySelector(".hero-stars");
const motion = document.querySelector("#motion");
const videos = [pulsar, disc];
let motionEnabled = !reducedMotion.matches;
let heroVisible = true;
let destination = root.dataset.theme === "night" ? 1 : 0;
let position = destination;
let skyFrame = 0;
let previousFrameTime = 0;

function syncPlayback() {
  const activeVideo = videos[destination];
  videos.forEach((video, index) => {
    if (index !== destination || !motionEnabled || !heroVisible || document.hidden) {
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
  const dayDistance = ease(position / .52);
  const nightDistance = ease((1 - position) / .52);
  const flight = Math.min(1, 2 * Math.min(position, 1 - position));
  pulsar.style.opacity = 1 - dayDistance;
  disc.style.opacity = 1 - nightDistance;
  pulsar.style.transform = `scale(${1 - .72 * dayDistance}) translateX(${dayDistance * -12}%)`;
  disc.style.transform = `scale(${1 - .72 * nightDistance}) translateX(${nightDistance * 12}%)`;
  stars.style.opacity = .84 * ease(flight / .87);
  stars.style.transform = `scale(${1.45 - .45 * flight}) translateX(${(position - .5) * 14}%)`;
}

function fly(time) {
  const step = Math.min(time - previousFrameTime, 40) / 1450;
  previousFrameTime = time;
  const distance = destination - position;
  position += Math.sign(distance) * Math.min(step, Math.abs(distance));
  drawSky();
  skyFrame = position === destination ? 0 : requestAnimationFrame(fly);
}

function travelTo(theme) {
  destination = theme === "night" ? 1 : 0;
  syncPlayback();
  if (!motionEnabled || reducedMotion.matches || !heroVisible) {
    cancelAnimationFrame(skyFrame);
    skyFrame = 0;
    position = destination;
    drawSky();
  } else if (!skyFrame) {
    previousFrameTime = performance.now();
    skyFrame = requestAnimationFrame(fly);
  }
}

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
