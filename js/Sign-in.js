document.addEventListener("DOMContentLoaded", () => {
  $("#signInForm").addEventListener("submit", async e => {
    e.preventDefault();
    const email = $("#signInEmail").value.trim().toLowerCase();
    const password = $("#signInPassword").value;
    const box = $("#signInResult");
    const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
    if (!fb || !fb.auth){
      const profile = getProfile();
      if (profile && (profile.email || "").toLowerCase() === email){
        box.innerHTML = `<div class="notice">Online sign-in could not be reached. Welcome back, ${escapeHtml(profile.name || "")}. Opening your dashboard...</div>`;
        setTimeout(() => location.href = "../dashboard/dashboard.html", 700);
      } else {
        box.innerHTML = `<div class="notice">Online sign-in could not be reached and no saved profile was found for this email on this device. Please check your internet connection or create an account.</div>`;
      }
      return;
    }
    const button = e.target.querySelector("button[type=submit]");
    if (button){ button.disabled = true; button.textContent = "Signing in..."; }
    try {
      const credential = await fb.auth.signInWithEmailAndPassword(email, password);
      const user = credential.user;
      let profile = {name: user.displayName || "", email: user.email || email, phone: "", city: ""};
      if (fb.db){
        try {
          const doc = await fb.db.collection("users").doc(user.uid).get();
          if (doc.exists) profile = Object.assign(profile, doc.data());
        } catch (error) {}
      }
      saveJSON("alqeesProfile", profile);
      box.innerHTML = `<div class="notice">Welcome back${profile.name ? ", " + escapeHtml(profile.name) : ""}. Opening your dashboard...</div>`;
      setTimeout(() => location.href = "../dashboard/dashboard.html", 600);
    } catch (error) {
      box.innerHTML = `<div class="notice">${escapeHtml(alqeesAuthError(error))}</div>`;
      if (button){ button.disabled = false; button.textContent = "Sign In"; }
    }
  });
});
