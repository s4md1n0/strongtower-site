const form = document.querySelector("#contact-form");
const status = document.querySelector("#form-status");
const send = form.querySelector("button[type=submit]");
const contactLink = document.querySelector("#contact-email");

const fields = [
  [form.elements.name, (value) => value ? "" : "Enter your name."],
  [form.elements.email, (value) => /^\S+@\S+\.\S+$/.test(value) ? "" : "Enter a valid email address."],
  [form.elements.message, (value) => value ? "" : "Tell us what you need help with."],
];

function validate(field, errorFor) {
  const message = errorFor(field.value.trim());
  const error = document.getElementById(`${field.id}-error`);
  error.textContent = message;
  error.hidden = !message;
  field.closest(".field").classList.toggle("invalid", Boolean(message));
  if (message) {
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", error.id);
  } else {
    field.removeAttribute("aria-invalid");
    field.removeAttribute("aria-describedby");
  }
  return !message;
}

for (const [field, errorFor] of fields) {
  field.addEventListener("input", () => {
    if (field.hasAttribute("aria-invalid")) validate(field, errorFor);
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  status.textContent = "";

  const invalid = fields.filter(([field, errorFor]) => !validate(field, errorFor));
  if (invalid.length) {
    const field = invalid[0][0];
    field.focus({ preventScroll: true });
    field.closest(".field").scrollIntoView({ block: "nearest", behavior: "instant" });
    return;
  }

  const data = new FormData(form);
  const name = data.get("name").trim();
  const email = data.get("email").trim();
  const company = data.get("company").trim();
  const interests = data.getAll("interest");
  const subject = encodeURIComponent(`Project inquiry from ${name}${company ? ` (${company})` : ""}`);
  const body = encodeURIComponent([
    data.get("message").trim(),
    interests.length && `Interested in: ${interests.join(", ")}`,
    `${name}\n${email}`,
  ].filter(Boolean).join("\n\n"));

  status.textContent = "Finish sending in your email app. Your details are still here.";
  window.location.href = `${contactLink.href}?subject=${subject}&body=${body}`;
});

send.disabled = false;
