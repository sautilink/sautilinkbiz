// Submit directly to the SautiLink-managed contact API; no third-party form relay.
(() => {
  "use strict";
  const form = document.getElementById("business-form");
  const submitBtn = document.getElementById("submit-btn");
  const statusMessage = document.getElementById("form-status");
  if (!form || !submitBtn || !statusMessage) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitBtn.disabled || !form.reportValidity()) return;
    statusMessage.textContent = "";
    statusMessage.className = "form-status";
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";
    try {
      const fields = Object.fromEntries(new FormData(form));
      const payload = { ...fields, website: fields._gotcha || "" };
      delete payload._gotcha;
      const response = await fetch(form.action, {
        method: "POST",
        credentials: "omit",
        headers: { "Accept": "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true || result?.data?.received !== true) {
        throw new Error(result?.error?.message || "Your inquiry could not be saved. Please try again.");
      }
      form.reset();
      statusMessage.className = "form-status success";
      statusMessage.textContent = "Your advertising inquiry has been received. The SautiLink business team will review it.";
    } catch (error) {
      statusMessage.className = "form-status error";
      statusMessage.textContent = error.message || "A network error occurred. Please try again.";
    } finally {
      submitBtn.textContent = "Submit Advertising Inquiry";
      submitBtn.disabled = false;
    }
  });
})();
