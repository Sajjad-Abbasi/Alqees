document.addEventListener("DOMContentLoaded", () => {
  $("#signUpForm").addEventListener("submit", async e => {
    e.preventDefault();
    const profile = {name: $("#signUpName").value.trim(), email: $("#signUpEmail").value.trim().toLowerCase(),
      phone: $("#signUpPhone").value.trim(), city: $("#signUpCity").value.trim()};
    const password = $("#signUpPassword").value;
    const box = $("#signUpResult");
    if (profile.name.length < 3 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(profile.email)){
      box.innerHTML = `<div class="notice">Please add your full name and a valid email address.</div>`; return; }
    if (password.length < 6){
      box.innerHTML = `<div class="notice">Please choose a password of at least 6 characters.</div>`; return; }
    const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
    if (!fb || !fb.auth){
      saveJSON("alqeesProfile", profile);
      box.innerHTML = `<div class="notice">Online accounts could not be reached, so your profile is saved on this device only. Your password was not saved. Opening your dashboard...</div>`;
      setTimeout(() => location.href = "../dashboard/dashboard.html", 900);
      return;
    }
    const button = e.target.querySelector("button[type=submit]");
    if (button){ button.disabled = true; button.textContent = "Creating account..."; }
    try {
      const credential = await fb.auth.createUserWithEmailAndPassword(profile.email, password);
      const user = credential.user;
      try { await user.updateProfile({displayName: profile.name}); } catch (error) {}
      if (fb.db){
        try { await fb.db.collection("users").doc(user.uid).set(Object.assign({}, profile, {createdAt: new Date().toISOString()})); } catch (error) {}
      }
      saveJSON("alqeesProfile", profile);
      box.innerHTML = `<div class="notice">Account created. Welcome to ALQEES, ${escapeHtml(profile.name)}. Opening your dashboard...</div>`;
      setTimeout(() => location.href = "../dashboard/dashboard.html", 700);
    } catch (error) {
      box.innerHTML = `<div class="notice">${escapeHtml(alqeesAuthError(error))}</div>`;
      if (button){ button.disabled = false; button.textContent = "Create Account"; }
    }
  });
});
