document.addEventListener("DOMContentLoaded", () => {
  $("#signUpForm").addEventListener("submit", e => {
    e.preventDefault();
    const profile = {name: $("#signUpName").value.trim(), email: $("#signUpEmail").value.trim(),
      phone: $("#signUpPhone").value.trim(), city: $("#signUpCity").value.trim()};
    const box = $("#signUpResult");
    if (profile.name.length < 3 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(profile.email)){
      box.innerHTML = `<div class="notice">Please add your full name and a valid email address.</div>`; return; }
    // The password field is for the future Firebase account only. It is never saved here.
    saveJSON("alqeesProfile", profile);
    box.innerHTML = `<div class="notice">Profile saved on this device. Your password was not saved. Opening your dashboard...</div>`;
    setTimeout(() => location.href = "../dashboard/dashboard.html", 700);
  });
});
