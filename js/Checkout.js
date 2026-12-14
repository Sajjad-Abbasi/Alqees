document.addEventListener("DOMContentLoaded", () => {
  const form = $("#checkoutForm"), summary = $("#checkoutSummary"), emptyBox = $("#checkoutEmpty");
  const comingSoon = typeof storeComingSoon === "function" && storeComingSoon();
  if (comingSoon){
    form.style.display = "none";
    emptyBox.style.display = "block";
    emptyBox.innerHTML = "<h3>Opening Soon</h3><p>Our first collection is coming soon. Ordering will open at launch.</p>";
    summary.innerHTML = "";
    return;
  }
  function drawSummary(){
    const cart = getCart();
    emptyBox.style.display = cart.length ? "none" : "block";
    form.style.display = cart.length ? "grid" : "none";
    if (!cart.length){ summary.innerHTML = `<div class="empty">Your cart is empty.</div>`; return; }
    const subtotal = cartSubtotal(cart), delivery = deliveryChargeFor(subtotal);
    summary.innerHTML = cart.map(item => { const p = findProduct(item.id);
      return `<div class="summary-row"><span>${escapeHtml(p.name)}<br><small>Size: ${escapeHtml(item.size)} × ${item.qty}</small></span><strong>${money(variantPrice(p, item.size) * item.qty)}</strong></div>`; }).join("")
      + `<div class="summary-row"><span>Subtotal</span><strong>${money(subtotal)}</strong></div>
         <div class="summary-row"><span>Delivery</span><strong>${delivery === null ? "To be confirmed" : money(delivery)}</strong></div>
         <div class="summary-row total"><span>Total${delivery === null ? " (before delivery)" : ""}</span><strong>${money(delivery === null ? subtotal : subtotal + delivery)}</strong></div>
         ${delivery === null ? `<p class="muted">The delivery charge has not been set yet, so it is not included above.</p>` : ""}`;
  }
  const profile = getProfile();
  if (profile){ $("#fullName").value = profile.name || ""; $("#phone").value = profile.phone || ""; $("#city").value = profile.city || ""; const em = $("#email"); if (em) em.value = profile.email || ""; }
  function setValid(id, ok){ $("#" + id).closest(".field").classList.toggle("invalid", !ok); return ok; }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const customer = {
      name: $("#fullName").value.trim(), phone: $("#phone").value.trim(),
      city: $("#city").value.trim(), address: $("#address").value.trim(), note: $("#orderNote").value.trim(),
      email: ($("#email") ? $("#email").value.trim() : "")
    };
    const digits = customer.phone.replace(/\D/g, "");
    const checks = [
      setValid("fullName", customer.name.length >= 3),
      setValid("phone", digits.length >= 10 && digits.length <= 15),
      setValid("city", customer.city.length >= 2),
      setValid("address", customer.address.length >= 10),
      setValid("email", !customer.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email))
    ];
    if (checks.includes(false)){ $(".field.invalid input, .field.invalid textarea")?.focus(); return; }
    const cart = getCart(); if (!cart.length) return;
    const order = createOrder(customer, cart);
    const button = form.querySelector("button[type=submit]");
    if (button){ button.disabled = true; button.textContent = "Placing order..."; }
    order.cloudSaved = false;
    order.trackingSaved = false;
    try {
      const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
      if (fb && fb.db){
        const data = Object.assign({}, order, {cloudSaved: true, createdAt: order.createdAt, serverCreatedAt: alqeesServerTimestamp()});
        delete data.trackingSaved;
        const hash = await phoneHash(order.customer.phone);
        const tracking = Object.assign(trackingPayload(order, hash),
          {serverCreatedAt: alqeesServerTimestamp()});
        /* Atomic batch: the full order and its public tracking copy are
           saved together or not at all, so the two can never diverge. */
        const batch = fb.db.batch();
        batch.set(fb.db.collection("orders").doc(order.id), data);
        batch.set(fb.db.collection("tracking").doc(order.id), tracking);
        await batch.commit();
        order.cloudSaved = true;
        order.trackingSaved = true;
      }
    } catch (error) {
      /* Batch failed (or Firebase unreachable): neither document was
         saved online. Say so honestly via both flags. */
      order.cloudSaved = false;
      order.trackingSaved = false;
    }
    const list = getOrders(); const saved = list.find(o => o.id === order.id);
    if (saved){ saved.cloudSaved = order.cloudSaved; saved.trackingSaved = order.trackingSaved; saveOrders(list); }
    if (order.cloudSaved && typeof sendOrderEmail === "function") await sendOrderEmail(order, "Pending");
    saveCart([]); updateCartCount(); renderCart();
    location.href = "../SuccessPage/SuccessPage.html?order=" + encodeURIComponent(order.id);
  });
  document.addEventListener("alqees:cart-changed", drawSummary);
  drawSummary();
});
