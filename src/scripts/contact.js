// ---------- Config: edit these two values ----------
const CONFIG = {
  // Salesforce Web-to-Lead: Setup → Web-to-Lead → copy your 15/18-character Org ID.
  // Leave empty to fall back to opening the visitor's email app instead.
  sfOrgId: "00Dhm000005LcfP",
  contactEmail: "samuel.castillo@strongtowersec.com",
};

const $ = (selector, element = document) => element.querySelector(selector);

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
