// ---------- Config: edit these two values ----------
const CONFIG = {
  // Salesforce Web-to-Lead: Setup → Web-to-Lead → copy your 15/18-character Org ID.
  // Leave empty to fall back to opening the visitor's email app instead.
  sfOrgId: "00Dhm000005LcfP",
  contactEmail: "samuel.castillo@strongtowersec.com",
};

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

// ---------- Contact form ----------
const form = $("#contact-form");
const status = $("#form-status");
const say = (msg, kind = "") => { status.textContent = msg; status.className = `form-status ${kind}`; };

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = new FormData(form);
  if (data.get("website")) return; // honeypot tripped

  const name = String(data.get("name") || "").trim();
  const email = String(data.get("email") || "").trim();
  const message = String(data.get("message") || "").trim();
  const company = String(data.get("company") || "").trim();
  const interests = data.getAll("interest").join(", ");

  let ok = true;
  [["name", name], ["email", /^\S+@\S+\.\S+$/.test(email) ? email : ""], ["message", message]].forEach(([id, val]) => {
    const bad = !val;
    $(`#${id}`).closest(".field").classList.toggle("invalid", bad);
    if (bad) ok = false;
  });
  if (!ok) return say("Please fill in your name, a valid email and a few details.", "err");

  const body = [message, interests && `\nInterested in: ${interests}`].filter(Boolean).join("\n");

  // No Salesforce org configured yet: hand off to the visitor's email app.
  if (!CONFIG.sfOrgId) {
    const subject = encodeURIComponent(`Project inquiry from ${name}${company ? ` (${company})` : ""}`);
    const mail = encodeURIComponent(`${body}\n\n${name}\n${email}`);
    window.location.href = `mailto:${CONFIG.contactEmail}?subject=${subject}&body=${mail}`;
    return say("Opening your email app. If nothing happens, write to " + CONFIG.contactEmail, "ok");
  }

  // Salesforce Web-to-Lead (fire-and-forget; the response is opaque cross-origin).
  const [first, ...rest] = name.split(/\s+/);
  const lead = new URLSearchParams({
    oid: CONFIG.sfOrgId,
    retURL: location.href,
    first_name: rest.length ? first : "",
    last_name: rest.length ? rest.join(" ") : first,
    email,
    company: company || "Not provided",
    description: body,
    lead_source: "Web",
  });
  const btn = $("button[type=submit]", form);
  btn.disabled = true;
  say("Sending…");
  try {
    await fetch("https://webto.salesforce.com/servlet/servlet.WebToLead?encoding=UTF-8", {
      method: "POST", mode: "no-cors", body: lead,
    });
    form.reset();
    say("Thanks! Your message is in. We'll be in touch within one business day.", "ok");
  } catch (err) {
    say("Something went wrong. Please email " + CONFIG.contactEmail + " directly.", "err");
  } finally {
    btn.disabled = false;
  }
});
