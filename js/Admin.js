document.addEventListener("DOMContentLoaded", () => {
  const statuses = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];
  function draw(){
    const orders = getOrders();
    $("#adminStats").textContent = orders.length + " local order(s) · " +
      money(orders.filter(o => o.status !== "Cancelled").reduce((s, o) => s + o.total, 0)) + " total value";
    $("#adminOrders").innerHTML = orders.length ? `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>
      ${orders.map(order => `<tr>
        <td><strong>${escapeHtml(order.id)}</strong><br><small>${new Date(order.createdAt).toLocaleString("en-PK")}</small></td>
        <td>${escapeHtml(order.customer.name)}<br>${escapeHtml(order.customer.phone)}<br>${escapeHtml(order.customer.city)}<br><small>${escapeHtml(order.customer.address)}</small></td>
        <td>${order.items.map(i => `${escapeHtml(i.name)} (${escapeHtml(i.size)} × ${i.qty})`).join("<br>")}</td>
        <td><strong>${money(order.total)}</strong>${order.deliveryCharge === null ? "<br><small>Before delivery</small>" : ""}</td>
        <td><select data-status="${escapeHtml(order.id)}" aria-label="Status for ${escapeHtml(order.id)}">
          ${statuses.map(s => `<option ${s === order.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
      </tr>`).join("")}</tbody></table></div>`
      : `<div class="empty">No local orders yet. Place a test order from Checkout to see it here.</div>`;
    $$("[data-status]").forEach(select => select.addEventListener("change", () => {
      const list = getOrders(); const order = list.find(o => o.id === select.dataset.status);
      if (order){ order.status = select.value; saveOrders(list); draw(); }
    }));
  }
  $("#exportOrdersBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(getOrders(), null, 2)], {type: "application/json"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob); link.download = "alqees-orders.json"; link.click();
    URL.revokeObjectURL(link.href);
  });
  $("#adminProducts").innerHTML = `<div class="table-wrap"><table class="data-table">
    <thead><tr><th>Code</th><th>Product</th><th>Category</th><th>Price</th><th>Sample Stock</th></tr></thead><tbody>
    ${ALQEES_PRODUCTS.map(p => `<tr><td>${escapeHtml(p.code)}</td><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.category)}</td><td>${money(p.price)}</td><td>${p.stock}</td></tr>`).join("")}
    </tbody></table></div><p class="muted">To edit products, update <strong>js/products.js</strong>. Real product management needs the owner's own Firebase project.</p>`;
  draw();
});
