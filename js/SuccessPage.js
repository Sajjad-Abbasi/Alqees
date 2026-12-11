document.addEventListener("DOMContentLoaded", () => {
  const id = new URLSearchParams(location.search).get("order") || readJSON("alqeesLastOrder", "");
  const order = getOrders().find(o => o.id === id);
  const box = $("#successBox");
  if (!order){ box.innerHTML = `<h1 class="product-title">No recent order found</h1>
    <p class="muted">If you placed an order on this device, please check your dashboard or track it with your order ID and phone number.</p>
    <p><a class="btn" href="../TrackOrder/TrackOrder.html">Track Order</a></p>`; return; }
  box.innerHTML = `<div class="success-icon">✓</div>
    <h1 class="product-title center">Order placed successfully</h1>
    <p class="center">Your order ID is <strong>${escapeHtml(order.id)}</strong>. Please save it for tracking.</p>
    <div class="notice">${order.cloudSaved && order.trackingSaved !== false ? "Your order has been received by ALQEES. Please do not treat sample-product orders as real orders." : order.cloudSaved ? "Your order has been received by ALQEES, but online tracking could not be set up for it yet. Please save your order ID and contact ALQEES if tracking does not work. Please do not treat sample-product orders as real orders." : "Your order is saved on this device, but it could not be sent to ALQEES online. Please check your internet connection and contact ALQEES with your order ID. Please do not treat sample-product orders as real orders."}</div>
    ${order.customer.email && typeof emailjsConfigured === "function" && emailjsConfigured() ? `<p class="center muted">A confirmation email will be sent to your email address.</p>` : ""}
    ${orderSummaryHtml(order)}
    <p class="muted">Name: ${escapeHtml(order.customer.name)}<br>Phone: ${escapeHtml(order.customer.phone)}<br>
    City: ${escapeHtml(order.customer.city)}<br>Address: ${escapeHtml(order.customer.address)}</p>
    <div class="action-row"><a class="btn" href="../TrackOrder/TrackOrder.html">Track Order</a>
    <a class="btn light" href="../Shop/Shop.html">Continue Shopping</a></div>`;
});
