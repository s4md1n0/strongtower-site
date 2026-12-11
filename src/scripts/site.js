document.documentElement.classList.add("js");
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// ---------- Theme toggle ----------
const syncThemeColor = () => {
  const color = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  $('meta[name="theme-color"]').content = color;
};
syncThemeColor();
$("#theme").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("st-theme", next); } catch (e) {}
  syncThemeColor();
});

// ---------- Nav: scrolled state + mobile drawer ----------
const nav = $("#nav");
const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 12);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

const menu = $("#menu");
const drawer = $("#drawer");
const setDrawer = (open) => {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  drawer.classList.toggle("open", open);
  drawer.setAttribute("aria-hidden", String(!open));
  document.body.style.overflow = open ? "hidden" : "";
};
menu.addEventListener("click", () => setDrawer(menu.getAttribute("aria-expanded") !== "true"));
$$("a", drawer).forEach((a) => a.addEventListener("click", () => setDrawer(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setDrawer(false); });

// ---------- Reveal on scroll ----------
const revealEls = $$(".reveal");
revealEls.forEach((el, i) => el.style.setProperty("--d", `${(i % 4) * 0.07}s`));
// Above-the-fold content animates in on load, independent of the observer.
setTimeout(() => $$(".hero .reveal").forEach((el) => el.classList.add("in")), 60);
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add("in"));
}

// ---------- Verse anchor (tap or click toggles; hover and focus handled in CSS) ----------
const verse = $("#verse");
const verseBtn = $("#verse-btn");
const verseCard = $("#verse-card");
const setVerse = (open) => {
  verseCard.classList.toggle("show", open);
  verseBtn.setAttribute("aria-expanded", String(open));
};
verseBtn.addEventListener("click", () => setVerse(verseBtn.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", (e) => { if (!verse.contains(e.target)) setVerse(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setVerse(false); });

// ---------- Footer year ----------
$("#year").textContent = new Date().getFullYear();
