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
      }
    });
  }
  $("#statOrders").textContent = orders.length;
  $("#statWishlist").textContent = wishlist.length;
  $("#statCart").textContent = cart.reduce((s, i) => s + i.qty, 0);
  $("#ordersBox").innerHTML = orders.length ? orders.map(order =>
    `<article class="order-card"><div class="summary-row"><span><strong>${escapeHtml(order.id)}</strong><br><small>${new Date(order.createdAt).toLocaleString("en-PK")}</small></span>
     <span class="status-pill">${escapeHtml(order.status)}</span></div>${orderSummaryHtml(order)}</article>`).join("")
    : `<div class="empty">No orders on this device yet.</div>`;
  const wished = wishlist.map(findProduct).filter(Boolean);
  renderProducts($("#wishlistGrid"), wished);
  if (!wished.length) $("#wishlistGrid").innerHTML = `<div class="empty">Your wishlist is empty.</div>`;
  $("#cartBox").innerHTML = cart.length ? cart.map(item => { const p = findProduct(item.id);
      return `<div class="summary-row"><span>${escapeHtml(p.name)}<br><small>Size: ${escapeHtml(item.size)} × ${item.qty}</small></span><strong>${money(variantPrice(p, item.size) * item.qty)}</strong></div>`; }).join("")
      + `<p><a class="btn" href="../Checkout/Checkout.html">Go to Checkout</a></p>`
    : `<div class="empty">Your cart is empty.</div>`;
});
