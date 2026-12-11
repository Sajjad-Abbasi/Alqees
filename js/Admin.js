document.addEventListener("DOMContentLoaded", () => {
  const statuses = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];
  const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
  const ownerEmail = (typeof ALQEES_OWNER_EMAIL !== "undefined" ? ALQEES_OWNER_EMAIL : "").toLowerCase();

  function orderRows(orders, attr){
    return orders.length ? `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>
      ${orders.map(order => `<tr>
        <td><strong>${escapeHtml(order.id)}</strong><br><small>${order.createdAt ? new Date(order.createdAt).toLocaleString("en-PK") : ""}</small></td>
        <td>${escapeHtml(order.customer.name)}<br>${escapeHtml(order.customer.phone)}<br>${escapeHtml(order.customer.city)}<br><small>${escapeHtml(order.customer.address)}</small></td>
        <td>${order.items.map(i => `${escapeHtml(i.name)} (${escapeHtml(i.size)} × ${i.qty})`).join("<br>")}</td>
        <td><strong>${money(order.total)}</strong>${order.deliveryCharge === null ? "<br><small>Before delivery</small>" : ""}</td>
        <td><select ${attr}="${escapeHtml(order.id)}" aria-label="Status for ${escapeHtml(order.id)}">
          ${statuses.map(s => `<option ${s === order.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
      </tr>`).join("")}</tbody></table></div>`
      : `<div class="empty">No orders yet.</div>`;
  }

  function drawLocal(){
    const orders = getOrders();
    $("#adminStats").textContent = orders.length + " order(s) on this device · " +
      money(orders.filter(o => o.status !== "Cancelled").reduce((s, o) => s + o.total, 0)) + " total value";
    $("#adminOrders").innerHTML = orderRows(orders, "data-status");
    $$("[data-status]").forEach(select => select.addEventListener("change", () => {
      const list = getOrders(); const order = list.find(o => o.id === select.dataset.status);
      if (order){ order.status = select.value; saveOrders(list); drawLocal(); }
    }));
  }

  async function drawCloud(){
    const box = $("#cloudOrders"), stats = $("#cloudStats");
    if (!box) return;
    if (!fb || !fb.auth || !fb.db){
      box.innerHTML = `<div class="empty">Online orders could not be reached. Please check your internet connection.</div>`;
      return;
    }
    fb.auth.onAuthStateChanged(async user => {
      if (!user){
        stats.textContent = "";
        box.innerHTML = `<div class="empty">Please <a href="../auth/Sign-in.html">sign in</a> with the store owner account to see online orders.</div>`;
        return;
      }
      if ((user.email || "").toLowerCase() !== ownerEmail){
        stats.textContent = "";
        box.innerHTML = `<div class="empty">Access denied. This account is not the store owner account.</div>`;
        return;
      }
      box.innerHTML = `<div class="empty">Loading online orders...</div>`;
      try {
        const snap = await fb.db.collection("orders").orderBy("createdAt", "desc").limit(100).get();
        const orders = snap.docs.map(doc => Object.assign({id: doc.id}, doc.data()));
        stats.textContent = orders.length + " online order(s) · " +
          money(orders.filter(o => o.status !== "Cancelled").reduce((s, o) => s + (o.total || 0), 0)) + " total value";
        box.innerHTML = orderRows(orders, "data-cloud-status");
        $$("[data-cloud-status]").forEach(select => select.addEventListener("change", async () => {
          select.disabled = true;
          const order = orders.find(o => o.id === select.dataset.cloudStatus);
          try {
            await fb.db.collection("orders").doc(select.dataset.cloudStatus).update({status: select.value});
            /* Keep the public tracking document in step. set+merge also
               creates it for older orders that do not have one yet. */
            try {
              const hash = await phoneHash(order && order.customer ? order.customer.phone : "");
              const tracking = Object.assign(
                trackingPayload(Object.assign({}, order, {status: select.value}), hash),
                {serverCreatedAt: alqeesServerTimestamp()});
              await fb.db.collection("tracking").doc(select.dataset.cloudStatus).set(tracking, {merge: true});
            } catch (error) {
              alert("The order status was saved, but the tracking page could not be updated. Please try changing the status again.");
            }
          } catch (error) {
            alert("The status could not be saved online. Please check your internet connection and try again.");
          }
          drawCloud();
        }));
      } catch (error) {
        box.innerHTML = `<div class="empty">Online orders could not be loaded. Please check your internet connection and Firestore rules, then try again.</div>`;
      }
    });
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
    </tbody></table></div><p class="muted">To edit products, update <strong>js/products.js</strong>.</p>`;
  drawLocal();
  drawCloud();
});
