document.addEventListener("DOMContentLoaded", () => {
  const details = [];
  if (ALQEES_CONFIG.whatsappNumber) details.push(`<p><strong>WhatsApp:</strong> <a href="https://wa.me/${ALQEES_CONFIG.whatsappNumber.replace(/\D/g,"")}">${escapeHtml(ALQEES_CONFIG.whatsappNumber)}</a></p>`);
  if (ALQEES_CONFIG.businessEmail) details.push(`<p><strong>Email:</strong> <a href="mailto:${escapeHtml(ALQEES_CONFIG.businessEmail)}">${escapeHtml(ALQEES_CONFIG.businessEmail)}</a></p>`);
  $("#contactDetails").innerHTML = details.length ? details.join("")
    : `<p class="muted">Public contact details will be added before launch.</p>`;
  $("#contactForm").addEventListener("submit", e => {
    e.preventDefault();
    const message = {name: $("#contactName").value.trim(), phone: $("#contactPhone").value.trim(),
      subject: $("#contactSubject").value.trim(), message: $("#contactMessage").value.trim(),
      createdAt: new Date().toISOString()};
    if (message.name.length < 3 || message.message.length < 5){
      $("#contactResult").innerHTML = `<div class="notice">Please add your name and a short message.</div>`; return; }
    const list = readJSON("alqeesMessages", []); list.unshift(message); saveJSON("alqeesMessages", list);
    e.target.reset();
    $("#contactResult").innerHTML = `<div class="notice">Thank you. Your message is saved on this device. Online message delivery will start after ALQEES connects its own Firebase project.</div>`;
  });
});
