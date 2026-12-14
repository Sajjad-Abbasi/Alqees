document.addEventListener("DOMContentLoaded", () => {
  const details = [];
  if (ALQEES_CONFIG.whatsappNumber && !whatsappIsPlaceholder() && !storeComingSoon())
    details.push(`<p><strong>WhatsApp:</strong> <a href="https://wa.me/${ALQEES_CONFIG.whatsappNumber.replace(/\D/g,"")}">${escapeHtml(ALQEES_CONFIG.whatsappNumber)}</a></p>`);
  else
    details.push(`<p><strong>WhatsApp:</strong> Coming soon. Our number will be added before launch.</p>`);
  if (ALQEES_CONFIG.businessEmail) details.push(`<p><strong>Email:</strong> <a href="mailto:${escapeHtml(ALQEES_CONFIG.businessEmail)}">${escapeHtml(ALQEES_CONFIG.businessEmail)}</a></p>`);
  $("#contactDetails").innerHTML = details.length ? details.join("")
    : `<p class="muted">Public contact details will be added before launch.</p>`;
  $("#contactForm").addEventListener("submit", async e => {
    e.preventDefault();
    const message = {name: $("#contactName").value.trim(), phone: $("#contactPhone").value.trim(),
      subject: $("#contactSubject").value.trim(), message: $("#contactMessage").value.trim(),
      createdAt: new Date().toISOString()};
    if (message.name.length < 3 || message.message.length < 5){
      $("#contactResult").innerHTML = `<div class="notice">Please add your name and a short message.</div>`; return; }
    const list = readJSON("alqeesMessages", []); list.unshift(message); saveJSON("alqeesMessages", list);
    let sent = false;
    try {
      const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
      if (fb && fb.db){
        await fb.db.collection("messages").add(Object.assign({}, message, {serverCreatedAt: alqeesServerTimestamp()}));
        sent = true;
      }
    } catch (error) { sent = false; }
    e.target.reset();
    $("#contactResult").innerHTML = sent
      ? `<div class="notice">Thank you. Your message has been sent to ALQEES.</div>`
      : `<div class="notice">Thank you. Your message is saved on this device, but it could not be sent online. Please check your internet connection and try again.</div>`;
  });
});
