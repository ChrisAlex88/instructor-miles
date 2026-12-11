// One place for the contact email used on Privacy, Terms and Help.
const CONTACT_EMAIL = "info@vanguardds.uk";
document.querySelectorAll("[data-email]").forEach(a => {
  a.textContent = a.dataset.email === "text" ? CONTACT_EMAIL : a.textContent;
  a.href = "mailto:" + CONTACT_EMAIL + (a.dataset.subject ? "?subject=" + encodeURIComponent(a.dataset.subject) : "");
});
// "Back" closes the tab when the page was opened from the app, otherwise goes to the app.
document.querySelectorAll("[data-back]").forEach(a => a.addEventListener("click", e => {
  if (window.opener || history.length <= 1) { e.preventDefault(); window.close(); setTimeout(() => location.href = "./", 150); }
}));
