document.addEventListener("DOMContentLoaded", () => {
  $("#trackForm").addEventListener("submit", async e => {
    e.preventDefault();
    const box = $("#trackResult");
    const orderId = $("#trackOrderId").value.trim().toUpperCase();
    const phone = $("#trackPhone").value;
    box.innerHTML = `<div class="notice">Checking your order...</div>`;
    let order = null;
    try {
      const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
      if (fb && fb.db && orderId){
        const doc = await fb.db.collection("orders").doc(orderId).get();
        if (doc.exists){
          const data = doc.data();
          if (data.customer && normalizePhone(data.customer.phone) === normalizePhone(phone)) order = data;
        }
      }
    } catch (error) { order = null; }
    if (!order) order = findOrder(orderId, phone);
    if (!order){ box.innerHTML = `<div class="notice">No order was found with that order ID and phone number. Please check both and try again.</div>`; return; }
    box.innerHTML = `<div class="card"><h2>Order ${escapeHtml(order.id)}</h2>
      <p><span class="status-pill">${escapeHtml(order.status)}</span></p>
      <p class="muted">Placed: ${new Date(order.createdAt).toLocaleString("en-PK")}</p>
      ${orderSummaryHtml(order)}</div>`;
  });
});
