document.addEventListener("DOMContentLoaded", () => {
  let profile = getProfile();
  const orders = getOrders(), cart = getCart(), wishlist = getWishlist();
  const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
  function drawProfile(){
    $("#profileBox").innerHTML = profile
      ? `<h3>${escapeHtml(profile.name || "Customer")}</h3><p class="muted">${escapeHtml(profile.email || "")}<br>${escapeHtml(profile.phone || "")}<br>${escapeHtml(profile.city || "")}</p>
         <button class="btn light" id="signOutBtn">Sign Out</button>`
      : `<h3>Guest</h3><p class="muted">You are not signed in yet.</p>
         <a class="btn" href="../auth/Sign-in.html">Sign In</a>`;
    $("#signOutBtn")?.addEventListener("click", async () => {
      try { if (fb && fb.auth) await fb.auth.signOut(); } catch (error) {}
      localStorage.removeItem("alqeesProfile"); location.reload();
    });
  }
  drawProfile();
  function orderCard(order){
    return `<article class="order-card"><div class="summary-row"><span><strong>${escapeHtml(order.id)}</strong><br><small>${new Date(order.createdAt).toLocaleString("en-PK")}</small></span>
     <span class="status-pill">${escapeHtml(order.status)}</span></div>
     ${order.courierTracking ? `<p>Courier tracking number: <strong>${escapeHtml(order.courierTracking)}</strong></p>` : ""}
     ${orderSummaryHtml(order)}</article>`;
  }
  function drawOrders(list, note){
    $("#statOrders").textContent = list.length;
    $("#ordersBox").innerHTML = (list.length ? list.map(orderCard).join("")
      : `<div class="empty">No orders yet. Orders you place while signed in will appear here on any device.</div>`)
      + (note ? `<p class="muted">${escapeHtml(note)}</p>` : "");
  }
  if (fb && fb.auth){
    fb.auth.onAuthStateChanged(async user => {
      const ownerEmail = (typeof ALQEES_OWNER_EMAIL !== "undefined" ? ALQEES_OWNER_EMAIL : "").toLowerCase();
      const adminBox = $("#ownerAdminBox");
      if (adminBox) adminBox.hidden = !(user && ownerEmail && (user.email || "").toLowerCase() === ownerEmail);
      if (user){
        profile = Object.assign({}, profile || {}, {name: (profile && profile.name) || user.displayName || "", email: user.email || ""});
        if (fb.db){
          try {
            const doc = await fb.db.collection("users").doc(user.uid).get();
            if (doc.exists) profile = Object.assign(profile, doc.data());
          } catch (error) {}
        }
        saveJSON("alqeesProfile", profile);
        drawProfile();
        /* Cloud order history: orders stamped with this account's uid
           at checkout, so history follows the customer across devices.
           Merged with device-local orders (guest orders on this device)
           and de-duplicated by order ID, cloud copy wins. */
        if (fb.db){
          try {
            const snap = await fb.db.collection("orders").where("uid", "==", user.uid).limit(50).get();
            const cloud = snap.docs.map(doc => Object.assign({id: doc.id}, doc.data()));
            const byId = {};
            orders.forEach(o => { byId[o.id] = o; });
            cloud.forEach(o => { byId[o.id] = o; });
            const merged = Object.values(byId)
              .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
            drawOrders(merged, cloud.length ? "" : "No online orders for this account yet. Guest orders stay on the device where they were placed; use Track Order with your order ID and phone number for those.");
          } catch (error) { /* keep device-local list below */ }
        }
      }
    });
  }
  $("#statWishlist").textContent = wishlist.map(findProduct).filter(Boolean).length;
  $("#statCart").textContent = cart.reduce((s, i) => s + i.qty, 0);
  drawOrders(orders, "");
  const wished = wishlist.map(findProduct).filter(Boolean);
  renderProducts($("#wishlistGrid"), wished);
  if (!wished.length) $("#wishlistGrid").innerHTML = `<div class="empty">Your wishlist is empty.</div>`;
  $("#cartBox").innerHTML = cart.length ? cart.map(item => { const p = findProduct(item.id);
      return `<div class="summary-row"><span>${escapeHtml(p.name)}<br><small>Size: ${escapeHtml(item.size)} × ${item.qty}</small></span><strong>${money(variantPrice(p, item.size) * item.qty)}</strong></div>`; }).join("")
      + `<p><a class="btn" href="../Checkout/Checkout.html">Go to Checkout</a></p>`
    : `<div class="empty">Your cart is empty.</div>`;
});
