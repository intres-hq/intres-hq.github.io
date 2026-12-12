const form = document.querySelector(".enquiry form");
const error = form.querySelector(".error");
const button = form.querySelector("button");
const label = button.querySelector("span");
const originalLabel = label.textContent;
const thanks = document.querySelector(".thanks");

form.hidden = false;
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;

  const email = form.elements.email.value.trim();
  const phone = form.elements.phone.value.trim();
  error.textContent = "";
  if (!email && !phone) {
    error.textContent = "Enter an email address or a phone number.";
    form.elements.email.focus();
    return;
  }

  button.disabled = true;
  label.textContent = "Sending…";
  try {
    const result = await fetch(form.action, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, phone })
    });
    if (result.status === 400) {
      error.textContent = "Check your email address or phone number and try again.";
      return;
    }
    if (result.status === 429) {
      error.textContent = "Please wait a minute before trying again.";
      return;
    }
    if (!result.ok || !(await result.json()).accepted) {
      throw new Error("Request failed");
    }
    form.reset();
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
  } catch {
    error.textContent = "We couldn’t send your request. Please try again or email us directly.";
  } finally {
    button.disabled = false;
    label.textContent = originalLabel;
  }
});
