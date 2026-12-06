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
  drawWave();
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

const waveform = document.querySelector("#waveform");
const states = {
  qpo: { duration: 3, label: "Type-C QPO · 3-second display", description: "The reported Type-C oscillation was 3–5 Hz. This three-second view lets you see the individual cycles." },
  transition: { duration: 120, label: "Transition · 120-second display", description: "The rapid QPO weakens as a slower modulation appears. This view follows the slower component." },
  heartbeat: { duration: 120, label: "Heartbeat · 120-second display", description: "Heartbeat cycles take roughly 35–50 seconds. In this illustration, each pulse rises sharply and fades more slowly." },
};
let currentState = "heartbeat";
function waveValue(seconds) {
  if (currentState === "qpo") {
    const phase = 8 * Math.PI * seconds + .34 * Math.sin(seconds * 4);
    return .5 + .17 * Math.sin(phase) * (.75 + .25 * Math.cos(seconds * 2)) + .04 * Math.sin(2 * phase);
  }
  const phase = ((seconds + 30) % 41) / 41;
  const pulse = Math.exp(-Math.pow((phase - .23) / (phase < .23 ? .061 : .17), 2));
  const texture = .016 * (Math.sin(seconds * 1.5) + Math.sin(seconds * 2.9));
  if (currentState === "transition") return .34 + .29 * pulse + .04 * Math.sin(seconds * .19) + texture;
  return .22 + .64 * pulse + texture;
}
function fitCanvas(canvas) {
  const { width, height } = canvas.getBoundingClientRect();
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, width, height };
}
function drawWave() {
  const { ctx, width, height } = fitCanvas(waveform);
  if (width < 100 || height < 80) return;
  const style = getComputedStyle(root);
  const pad = { left: 37, right: 18, top: 32, bottom: 42 };
  const w = width - pad.left - pad.right;
  const h = height - pad.top - pad.bottom;
  ctx.font = '11px system-ui, sans-serif';
  ctx.strokeStyle = style.getPropertyValue("--line");
  ctx.fillStyle = style.getPropertyValue("--muted");
  ctx.fillText("Relative X-ray brightness", pad.left, 19);
  ctx.beginPath();
  for (let i = 0; i <= 4; i += 1) {
    const y = pad.top + i * h / 4;
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
  }
  for (let i = 0; i <= 3; i += 1) {
    const x = pad.left + i * w / 3;
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + h);
    ctx.textAlign = i === 3 ? "right" : "center";
    ctx.fillText(String(i * states[currentState].duration / 3), x, height - 25);
  }
  ctx.textAlign = "center";
  ctx.fillText("Time (s)", pad.left + w / 2, height - 9);
  ctx.stroke();
  const steps = Math.ceil(w * 1.6);
  const accent = style.getPropertyValue("--accent").trim();
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const fraction = i / steps;
    const x = pad.left + fraction * w;
    const y = pad.top + h * (1 - waveValue(fraction * states[currentState].duration));
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.lineTo(pad.left + w, pad.top + h);
  ctx.lineTo(pad.left, pad.top + h);
  ctx.closePath();
  const fill = ctx.createLinearGradient(0, pad.top, 0, pad.top + h);
  fill.addColorStop(0, accent + "43");
  fill.addColorStop(1, accent + "04");
  ctx.fillStyle = fill;
  ctx.fill();
}
document.querySelector("#chart").hidden = false;
document.querySelector("#chart-controls").hidden = false;
document.querySelector("#states").addEventListener("change", event => {
  currentState = event.target.value;
  const state = states[currentState];
  document.querySelector("#chart-description").textContent = state.description;
  waveform.setAttribute("aria-label", `Simulated relative X-ray brightness over time. ${state.label}. ${state.description}`);
  drawWave();
});
new ResizeObserver(drawWave).observe(waveform);
drawWave();

const accretion = document.querySelector("#accretion");
const motionButton = document.querySelector("#motion");
let scene = fitCanvas(accretion);
let playing = !reducedMotion.matches;
let sceneVisible = true;
let sceneFrame = 0;
let previousTime = 0;
let elapsed = 0;
let pointerX = 0;
let pointerY = 0;
let targetX = 0;
let targetY = 0;

const particles = Array.from({ length: 115 }, (_, i) => ({
  phase: i * 2.399963,
  radius: .185 + ((i * 43) % 101) / 101 * .20,
  size: .28 + ((i * 41) % 37) / 44,
}));
const stars = Array.from({ length: 32 }, (_, i) => ({
  x: ((i * 137 + 7) % 197) / 197,
  y: ((i * 97 + 13) % 181) / 181,
}));

function paintScene(time) {
  const { ctx, width, height } = scene;
  ctx.clearRect(0, 0, width, height);
  const scale = Math.max(width, height / .84);
  const cx = width * .5;
  const cy = height * .5 + scale * .0084;
  pointerX += (targetX - pointerX) * .06;
  pointerY += (targetY - pointerY) * .06;

  for (const star of stars) {
    if (Math.hypot(star.x - .5, star.y - .5) < .27) continue;
    ctx.fillStyle = `rgba(206,208,255,${.12 + .34 * Math.pow(Math.sin(time * .93 + star.x * 68), 2)})`;
    ctx.fillRect(star.x * width + pointerX * 3, star.y * height + pointerY * 3, 1.25, 1.25);
  }
  for (const particle of particles) {
    const angle = particle.phase + time * (.19 + .12 * (.39 - particle.radius) / .2);
    const u = particle.radius * Math.cos(angle);
    const v = .045 + .195 * particle.radius * Math.sin(angle);
    if (Math.hypot(u, v) < .15 && v < .033) continue;
    ctx.fillStyle = `rgba(255,196,137,${.14 + .32 * Math.pow(Math.sin(angle), 2)})`;
    const x = cx + (.98 * u + .20 * v) * scale + pointerX * 2;
    const y = cy + (-.20 * u + .98 * v) * scale + pointerY * 2;
    ctx.beginPath();
    ctx.arc(x, y, particle.size, 0, 2 * Math.PI);
    ctx.fill();
  }
}
function animate(now) {
  sceneFrame = 0;
  if (previousTime) elapsed += Math.min(now - previousTime, 50) / 1000;
  previousTime = now;
  paintScene(elapsed);
  sceneFrame = requestAnimationFrame(animate);
}
function syncAnimation() {
  if (playing && sceneVisible && !document.hidden) {
    if (!sceneFrame) sceneFrame = requestAnimationFrame(animate);
  } else {
    cancelAnimationFrame(sceneFrame);
    sceneFrame = 0;
    previousTime = 0;
  }
  motionButton.textContent = playing ? "Pause animation" : "Play animation";
}
motionButton.hidden = false;
motionButton.addEventListener("click", () => {
  playing = !playing;
  syncAnimation();
});
accretion.addEventListener("pointermove", event => {
  if (event.pointerType !== "mouse") return;
  const rect = accretion.getBoundingClientRect();
  targetX = (event.clientX - rect.left) / rect.width * 2 - 1;
  targetY = (event.clientY - rect.top) / rect.height * 2 - 1;
});
accretion.addEventListener("pointerleave", () => {
  targetX = 0;
  targetY = 0;
});
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) playing = false;
  syncAnimation();
});
document.addEventListener("visibilitychange", syncAnimation);
new ResizeObserver(() => {
  scene = fitCanvas(accretion);
  paintScene(elapsed);
}).observe(accretion);
new IntersectionObserver(([entry]) => {
  sceneVisible = entry.isIntersecting;
  syncAnimation();
}).observe(accretion);
paintScene(0);
syncAnimation();
