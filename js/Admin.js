document.addEventListener("DOMContentLoaded", () => {
  const statuses = ["Pending", "Confirmed", "Shipped", "Delivered", "Cancelled"];
  const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
  const ownerEmail = (typeof ALQEES_OWNER_EMAIL !== "undefined" ? ALQEES_OWNER_EMAIL : "").toLowerCase();
  let cloudOrders = [];
  let isOwnerSignedIn = false;

  /* Authoritative order time: server timestamp when present (Firestore
     Timestamp object, or a {seconds} plain object), else the client
     createdAt string (local/older orders). Returns epoch milliseconds. */
  function orderTime(order){
    const ts = order && order.serverCreatedAt;
    if (ts){
      if (typeof ts.toMillis === "function") return ts.toMillis();
      if (typeof ts.toDate === "function") return ts.toDate().getTime();
      if (typeof ts.seconds === "number") return ts.seconds * 1000;
      const parsedTs = Date.parse(ts);
      if (!Number.isNaN(parsedTs)) return parsedTs;
    }
    const parsed = Date.parse((order && order.createdAt) || "");
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  function sortNewestFirst(orders){
    return orders.slice().sort((a, b) => orderTime(b) - orderTime(a));
  }

  /* Cloud order row: status workflow + courier tracking number +
     confirmation note (e.g. "Called customer, confirmed COD").
     Courier number is mirrored to the public tracking doc so the
     customer sees it on Track Order; the confirmation note stays
     only on the private order doc. */
  function cloudOrderRows(orders){
    return orders.length ? `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Courier / Note</th></tr></thead><tbody>
      ${orders.map(order => `<tr>
        <td><strong>${escapeHtml(order.id)}</strong><br><small>${orderTime(order) ? new Date(orderTime(order)).toLocaleString("en-PK") : ""}</small>
        ${order.uid ? `<br><small>Account order</small>` : `<br><small>Guest order</small>`}</td>
        <td>${escapeHtml(order.customer.name)}<br>${escapeHtml(order.customer.phone)}<br>${escapeHtml(order.customer.city)}<br><small>${escapeHtml(order.customer.address)}</small></td>
        <td>${order.items.map(i => `${escapeHtml(i.name)} (${escapeHtml(i.size)} × ${i.qty})`).join("<br>")}</td>
        <td><strong>${money(order.total)}</strong>${order.deliveryCharge === null ? "<br><small>Before delivery</small>" : ""}</td>
        <td><select data-cloud-status="${escapeHtml(order.id)}" aria-label="Status for ${escapeHtml(order.id)}">
          ${statuses.map(s => `<option ${s === order.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
        <td><input data-courier="${escapeHtml(order.id)}" value="${escapeHtml(order.courierTracking || "")}" placeholder="Courier tracking no." aria-label="Courier tracking number for ${escapeHtml(order.id)}" style="min-height:44px;border:1px solid #ddd;border-radius:10px;padding:8px;width:100%">
        <input data-confirm-note="${escapeHtml(order.id)}" value="${escapeHtml(order.confirmationNote || "")}" placeholder="Confirmation note" aria-label="Confirmation note for ${escapeHtml(order.id)}" style="min-height:44px;border:1px solid #ddd;border-radius:10px;padding:8px;width:100%;margin-top:6px">
        <button class="btn light" data-save-order="${escapeHtml(order.id)}" style="margin-top:6px">Save</button></td>
      </tr>`).join("")}</tbody></table></div>`
      : `<div class="empty">No orders match. Please change the search or status filter.</div>`;
  }
  function localOrderRows(orders){
    return orders.length ? `<div class="table-wrap"><table class="data-table">
      <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>
      ${orders.map(order => `<tr>
        <td><strong>${escapeHtml(order.id)}</strong><br><small>${orderTime(order) ? new Date(orderTime(order)).toLocaleString("en-PK") : ""}</small></td>
        <td>${escapeHtml(order.customer.name)}<br>${escapeHtml(order.customer.phone)}<br>${escapeHtml(order.customer.city)}<br><small>${escapeHtml(order.customer.address)}</small></td>
        <td>${order.items.map(i => `${escapeHtml(i.name)} (${escapeHtml(i.size)} × ${i.qty})`).join("<br>")}</td>
        <td><strong>${money(order.total)}</strong>${order.deliveryCharge === null ? "<br><small>Before delivery</small>" : ""}</td>
        <td><select data-status="${escapeHtml(order.id)}" aria-label="Status for ${escapeHtml(order.id)}">
          ${statuses.map(s => `<option ${s === order.status ? "selected" : ""}>${s}</option>`).join("")}</select></td>
      </tr>`).join("")}</tbody></table></div>`
      : `<div class="empty">No orders yet.</div>`;
  }

  function drawLocal(){
    const orders = getOrders();
    $("#adminStats").textContent = orders.length + " order(s) on this device · " +
      money(orders.filter(o => o.status !== "Cancelled").reduce((s, o) => s + o.total, 0)) + " total value";
    $("#adminOrders").innerHTML = localOrderRows(orders);
    $$("[data-status]").forEach(select => select.addEventListener("change", () => {
      const list = getOrders(); const order = list.find(o => o.id === select.dataset.status);
      if (order){ order.status = select.value; saveOrders(list); drawLocal(); }
    }));
  }

  function filteredCloudOrders(){
    const q = ($("#orderSearch")?.value || "").trim().toLowerCase();
    const status = $("#orderStatusFilter")?.value || "";
    return cloudOrders.filter(order => {
      if (status && order.status !== status) return false;
      if (!q) return true;
      const hay = [order.id, order.customer?.name, order.customer?.phone,
        order.customer?.city, order.courierTracking].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }
  function drawCloudOrders(){
    const box = $("#cloudOrders"), stats = $("#cloudStats");
    if (!box) return;
    const shown = filteredCloudOrders();
    stats.textContent = cloudOrders.length + " online order(s) · " +
      money(cloudOrders.filter(o => o.status !== "Cancelled").reduce((s, o) => s + (o.total || 0), 0)) +
      " total value" + (shown.length !== cloudOrders.length ? " · showing " + shown.length : "");
    box.innerHTML = cloudOrders.length ? cloudOrderRows(shown)
      : `<div class="empty">No online orders yet.</div>`;
    $$("[data-cloud-status]").forEach(select => select.addEventListener("change", () => {
      saveCloudOrder(select.dataset.cloudStatus, select);
    }));
    $$("[data-save-order]").forEach(btn => btn.addEventListener("click", () => {
      saveCloudOrder(btn.dataset.saveOrder, btn);
    }));
  }

  /* Saves status + courier + confirmation note in one batch with the
     public tracking copy. Cancelling an order returns its items to
     live stock (once); un-cancelling subtracts them again. Orders
     placed before live stock existed have no inventory doc and are
     skipped by the restock step. */
  async function saveCloudOrder(orderId, control){
    const order = cloudOrders.find(o => o.id === orderId);
    if (!order || !fb || !fb.db) return;
    const statusSel = document.querySelector(`[data-cloud-status="${orderId}"]`);
    const courierIn = document.querySelector(`[data-courier="${orderId}"]`);
    const noteIn = document.querySelector(`[data-confirm-note="${orderId}"]`);
    const next = {
      status: statusSel ? statusSel.value : order.status,
      courierTracking: courierIn ? courierIn.value.trim().slice(0, 80) : (order.courierTracking || ""),
      confirmationNote: noteIn ? noteIn.value.trim().slice(0, 300) : (order.confirmationNote || "")
    };
    if (control) control.disabled = true;
    try {
      const hash = await phoneHash(order.customer ? order.customer.phone : "", order.id);
      const updated = Object.assign({}, order, next);
      const tracking = Object.assign(trackingPayload(updated, hash),
        {serverCreatedAt: alqeesServerTimestamp()});
      const batch = fb.db.batch();
      batch.update(fb.db.collection("orders").doc(orderId), next);
      batch.set(fb.db.collection("tracking").doc(orderId), tracking, {merge: true});
      /* Restock on cancel / re-subtract on un-cancel, per size. */
      const wasCancelled = order.status === "Cancelled";
      const isCancelled = next.status === "Cancelled";
      if (wasCancelled !== isCancelled){
        const sign = isCancelled ? 1 : -1;
        for (const d of stockDecrements(order.items)){
          const ref = fb.db.collection("inventory").doc(String(d.id));
          const doc = await ref.get();
          if (!doc.exists) continue;
          const cur = doc.data().stock || {};
          const stock = {};
          ALQEES_SIZES.forEach(s => {
            stock[s] = Math.max(0, (Number(cur[s]) || 0) + sign * (d.sizes[s] || 0));
          });
          batch.update(ref, {stock, lastOrderId: orderId, updatedAt: alqeesServerTimestamp()});
        }
      }
      await batch.commit();
      Object.assign(order, next);
      drawCloudOrders();
      loadStock();
    } catch (error) {
      alert("The order could not be saved online, so nothing was changed. Please check your internet connection and try again.");
      drawCloudOrders();
    }
  }

  async function loadOrders(){
    const box = $("#cloudOrders");
    try {
      let snap;
      try {
        snap = await fb.db.collection("orders").orderBy("serverCreatedAt", "desc").limit(100).get();
      } catch (error) {
        snap = await fb.db.collection("orders").limit(100).get();
      }
      cloudOrders = sortNewestFirst(snap.docs.map(doc => Object.assign({id: doc.id}, doc.data())));
      drawCloudOrders();
    } catch (error) {
      box.innerHTML = `<div class="empty">Online orders could not be loaded. Please check your internet connection and Firestore rules, then try again.</div>`;
    }
  }

  /* --- Live stock editor (owner only; rules enforce it) --- */
  async function loadStock(){
    const box = $("#adminStock");
    if (!box) return;
    if (!ALQEES_PRODUCTS.length){
      box.innerHTML = `<div class="empty">No products yet. Add real products in js/products.js first, then initialize live stock here.</div>`;
      return;
    }
    if (!isOwnerSignedIn){
      box.innerHTML = `<div class="empty">Please sign in with the store owner account to view and edit live stock.</div>`;
      return;
    }
    try {
      const snap = await fb.db.collection("inventory").get();
      const live = {};
      snap.forEach(doc => { live[doc.id] = doc.data(); });
      box.innerHTML = `<div class="table-wrap"><table class="data-table">
        <thead><tr><th>Product</th><th>Unstitched</th><th>S</th><th>M</th><th>L</th><th></th></tr></thead><tbody>
        ${ALQEES_PRODUCTS.map(p => {
          const doc = live[String(p.id)];
          const stock = doc && doc.stock ? doc.stock : null;
          const cell = size => `<td><input type="number" min="0" max="10000" step="1"
            data-stock="${p.id}|${size}" value="${stock ? Number(stock[size]) || 0 : p.stock}"
            aria-label="${escapeHtml(p.code)} stock size ${size}"
            style="width:84px;min-height:44px;border:1px solid #ddd;border-radius:10px;padding:8px"></td>`;
          return `<tr><td><strong>${escapeHtml(p.code)}</strong><br><small>${escapeHtml(p.name)}</small>
            <br><small>${stock ? "Live stock" : "Not initialized (catalog stock shown)"}</small></td>
            ${ALQEES_SIZES.map(cell).join("")}
            <td><button class="btn light" data-save-stock="${p.id}">Save Stock</button></td></tr>`;
        }).join("")}</tbody></table></div>`;
      $$("[data-save-stock]").forEach(btn => btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.saveStock);
        const product = findProduct(id);
        const stock = {};
        let valid = true;
        ALQEES_SIZES.forEach(size => {
          const input = document.querySelector(`[data-stock="${id}|${size}"]`);
          const value = Math.floor(Number(input && input.value));
          if (!Number.isFinite(value) || value < 0 || value > 10000) valid = false;
          stock[size] = value;
        });
        const msg = $("#stockMsg");
        if (!valid){ if (msg) msg.textContent = "Stock must be a whole number from 0 to 10000 for every size."; return; }
        btn.disabled = true;
        try {
          await fb.db.collection("inventory").doc(String(id)).set({
            productId: id, code: product ? product.code : "",
            stock, lastOrderId: "", updatedAt: alqeesServerTimestamp()
          }, {merge: true});
          if (msg) msg.textContent = "Stock saved for " + (product ? product.code : id) + ".";
          loadStock();
        } catch (error) {
          if (msg) msg.textContent = "Stock could not be saved. Please check your internet connection and Firestore rules.";
          btn.disabled = false;
        }
      }));
    } catch (error) {
      box.innerHTML = `<div class="empty">Live stock could not be loaded. Please check your internet connection and Firestore rules.</div>`;
    }
  }

  $("#initStockBtn")?.addEventListener("click", async e => {
    const msg = $("#stockMsg");
    if (!ALQEES_PRODUCTS.length){
      if (msg) msg.textContent = "No products yet, so there is no stock to initialize. Add real products first.";
      return;
    }
    if (!isOwnerSignedIn){
      if (msg) msg.textContent = "Please sign in with the store owner account first.";
      return;
    }
    if (!confirm("Create live stock for products that do not have it yet, using the catalog stock number for every size? Existing live stock will not be changed.")) return;
    e.currentTarget.disabled = true;
    try {
      const snap = await fb.db.collection("inventory").get();
      const existing = new Set(snap.docs.map(doc => doc.id));
      const batch = fb.db.batch();
      let created = 0;
      ALQEES_PRODUCTS.forEach(p => {
        if (existing.has(String(p.id))) return;
        const stock = {};
        ALQEES_SIZES.forEach(s => { stock[s] = Math.max(0, Number(p.stock) || 0); });
        batch.set(fb.db.collection("inventory").doc(String(p.id)), {
          productId: p.id, code: p.code, stock,
          lastOrderId: "", updatedAt: alqeesServerTimestamp()
        });
        created++;
      });
      if (created) await batch.commit();
      if (msg) msg.textContent = created
        ? "Live stock initialized for " + created + " product(s). Edit the numbers above to match your real stock."
        : "All products already have live stock. Nothing was changed.";
      loadStock();
    } catch (error) {
      if (msg) msg.textContent = "Stock could not be initialized. Please check your internet connection and Firestore rules.";
    }
    e.currentTarget.disabled = false;
  });

  $("#orderSearch")?.addEventListener("input", drawCloudOrders);
  $("#orderStatusFilter")?.addEventListener("change", drawCloudOrders);

  /* One auth listener for the whole page (BUG-08 listener leak fixed). */
  function initCloud(){
    const box = $("#cloudOrders"), stats = $("#cloudStats");
    if (!fb || !fb.auth || !fb.db){
      if (box) box.innerHTML = `<div class="empty">Online orders could not be reached. Please check your internet connection.</div>`;
      loadStock();
      return;
    }
    fb.auth.onAuthStateChanged(user => {
      isOwnerSignedIn = Boolean(user && (user.email || "").toLowerCase() === ownerEmail);
      if (!user){
        if (stats) stats.textContent = "";
        if (box) box.innerHTML = `<div class="empty">Please <a href="../auth/Sign-in.html">sign in</a> with the store owner account to see online orders.</div>`;
        loadStock();
        return;
      }
      if (!isOwnerSignedIn){
        if (stats) stats.textContent = "";
        if (box) box.innerHTML = `<div class="empty">Access denied. This account is not the store owner account.</div>`;
        loadStock();
        return;
      }
      if (box) box.innerHTML = `<div class="empty">Loading online orders...</div>`;
      loadOrders();
      loadStock();
    });
  }

  $("#exportOrdersBtn").addEventListener("click", () => {
    const data = cloudOrders.length ? cloudOrders : getOrders();
    const blob = new Blob([JSON.stringify(data, null, 2)], {type: "application/json"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob); link.download = "alqees-orders.json"; link.click();
    URL.revokeObjectURL(link.href);
  });
  $("#adminProducts").innerHTML = ALQEES_PRODUCTS.length ? `<div class="table-wrap"><table class="data-table">
    <thead><tr><th>Code</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th></tr></thead><tbody>
    ${ALQEES_PRODUCTS.map(p => `<tr><td>${escapeHtml(p.code)}</td><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.category)}</td><td>${money(p.price)}</td><td>${p.stock}</td></tr>`).join("")}
    </tbody></table></div><p class="muted">To edit products, update <strong>js/products.js</strong>. Live per-size stock is edited in the Stock section above.</p>`
    : `<div class="empty">No products yet. The catalog is empty until real products are added in <strong>js/products.js</strong>.</div>`;
  drawLocal();
  initCloud();
});
