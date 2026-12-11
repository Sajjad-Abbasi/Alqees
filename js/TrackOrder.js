document.addEventListener("DOMContentLoaded", () => {
  $("#trackForm").addEventListener("submit", e => {
    e.preventDefault();
    const order = findOrder($("#trackOrderId").value, $("#trackPhone").value);
    const box = $("#trackResult");
    if (!order){ box.innerHTML = `<div class="notice">No order was found with that order ID and phone number on this device. Please check both and try again.</div>`; return; }
    box.innerHTML = `<div class="card"><h2>Order ${escapeHtml(order.id)}</h2>
      <p><span class="status-pill">${escapeHtml(order.status)}</span></p>
      <p class="muted">Placed: ${new Date(order.createdAt).toLocaleString("en-PK")}</p>
      ${orderSummaryHtml(order)}</div>`;
  });
});
