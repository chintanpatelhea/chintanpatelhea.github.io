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

const disc = document.querySelector("#nasa-disc");
const motion = document.querySelector("#motion");
function updateMotionLabel() {
  motion.hidden = false;
  motion.textContent = disc.paused ? "Play motion" : "Pause motion";
}
function startDisc() {
  disc.muted = true;
  disc.play().catch(updateMotionLabel);
}
disc.addEventListener("loadeddata", updateMotionLabel);
disc.addEventListener("play", updateMotionLabel);
disc.addEventListener("pause", updateMotionLabel);
motion.addEventListener("click", () => {
  if (disc.paused) startDisc();
  else disc.pause();
});
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) disc.pause();
});
if (!reducedMotion.matches) startDisc();
