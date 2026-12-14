document.addEventListener("DOMContentLoaded", () => {
  const forgotBtn = $("#forgotPasswordBtn");
  if (forgotBtn) forgotBtn.addEventListener("click", async () => {
    const emailInput = $("#signInEmail");
    const email = emailInput.value.trim().toLowerCase();
    const box = $("#signInResult");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){
      box.innerHTML = `<div class="notice">Please enter your email address above first, then choose "Forgot password?" again.</div>`;
      emailInput.focus();
      return;
    }
    const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
    if (!fb || !fb.auth){
      box.innerHTML = `<div class="notice">Password reset could not be reached. Please check your internet connection and try again.</div>`;
      return;
    }
    forgotBtn.disabled = true;
    forgotBtn.textContent = "Sending reset email...";
    /* Same message whether or not the account exists, so this form
       cannot be used to check which emails have ALQEES accounts. */
    const sentMessage = `<div class="notice">If an account exists for this email, a password reset link has been sent. Please check your inbox and spam folder.</div>`;
    try {
      await fb.auth.sendPasswordResetEmail(email);
      box.innerHTML = sentMessage;
    } catch (error) {
      if (error && error.code === "auth/user-not-found"){
        box.innerHTML = sentMessage;
      } else {
        box.innerHTML = `<div class="notice">${escapeHtml(alqeesAuthError(error))}</div>`;
      }
    } finally {
      forgotBtn.disabled = false;
      forgotBtn.textContent = "Forgot password?";
    }
  });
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
