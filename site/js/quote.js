(function () {
  const form = document.querySelector(".project-form");
  if (!form) return;
  const status = form.querySelector(".form-status");
  const button = form.querySelector('button[type="submit"]');
  const label = button ? button.textContent : "Send";

  function show(message, ok) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", !ok);
    status.classList.toggle("is-ok", ok);
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    form.classList.add("is-sending");
    if (button) {
      button.disabled = true;
      button.textContent = "Sending…";
    }
    show("Sending your note.", true);
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(data),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || !body.ok) {
        show(body.error || "Something went wrong. Please call (616) 375-1252.", false);
        return;
      }
      show("We have your project details. Chris reviews every request and will be in touch within 1–2 business days. You can also call (616) 375-1252.", true);
      form.reset();
    } catch {
      show("We could not send that from this browser. Please call (616) 375-1252 or email chris.vandomelen@ts-contracting.com.", false);
    } finally {
      form.classList.remove("is-sending");
      if (button) {
        button.disabled = false;
        button.textContent = label;
      }
    }
  });
})();
