document.addEventListener("DOMContentLoaded", () => {
  $("#signInForm").addEventListener("submit", e => {
    e.preventDefault();
    const email = $("#signInEmail").value.trim().toLowerCase();
    const profile = getProfile();
    const box = $("#signInResult");
    // The password is never saved. Real sign-in starts with the owner's own Firebase project.
    if (profile && (profile.email || "").toLowerCase() === email){
      box.innerHTML = `<div class="notice">Welcome back, ${escapeHtml(profile.name || "")}. Opening your dashboard...</div>`;
      setTimeout(() => location.href = "../dashboard/dashboard.html", 600);
    } else {
      box.innerHTML = `<div class="notice">No saved profile was found for this email on this device. Please create an account first. Online accounts will start after ALQEES connects its own Firebase project.</div>`;
    }
  });
});
