document.addEventListener("DOMContentLoaded", () => {
  const profile = getProfile(), orders = getOrders(), cart = getCart(), wishlist = getWishlist();
  $("#profileBox").innerHTML = profile
    ? `<h3>${escapeHtml(profile.name || "Customer")}</h3><p class="muted">${escapeHtml(profile.email || "")}<br>${escapeHtml(profile.phone || "")}<br>${escapeHtml(profile.city || "")}</p>
       <button class="btn light" id="signOutBtn">Sign Out on This Device</button>`
    : `<h3>Guest</h3><p class="muted">You have not saved a profile on this device yet.</p>
       <a class="btn" href="../auth/Sign-in.html">Sign In</a>`;
  $("#signOutBtn")?.addEventListener("click", () => { localStorage.removeItem("alqeesProfile"); location.reload(); });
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
