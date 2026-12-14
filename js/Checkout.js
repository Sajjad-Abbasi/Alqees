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

  /* Saves one order online in a single Firestore transaction:
     order doc + public tracking doc + per-size inventory decrements
     commit together or not at all. Products without an inventory
     document yet fall back to the static stock in js/products.js and
     are not decremented (owner initializes stock in Admin).
     Throws an Error with code "alqees/out-of-stock" when a live
     inventory document does not have enough of a size. Re-running
     with the same order is safe: if the order document already
     exists (a previous attempt actually landed), nothing is written
     again and no stock is decremented twice. */
  async function saveOrderOnline(fb, order){
    const hash = await phoneHash(order.customer.phone, order.id);
    const data = Object.assign({}, order, {cloudSaved: true, serverCreatedAt: alqeesServerTimestamp()});
    delete data.trackingSaved;
    const tracking = Object.assign(trackingPayload(order, hash),
      {serverCreatedAt: alqeesServerTimestamp()});
    const decrements = stockDecrements(order.items);
    await fb.db.runTransaction(async tx => {
      const orderRef = fb.db.collection("orders").doc(order.id);
      /* Idempotency check reads the public tracking doc, not the order:
         guest checkout cannot read orders under the security rules.
         Order + tracking commit atomically, so tracking existing means
         this exact order already saved (and stock already decremented). */
      const existing = await tx.get(fb.db.collection("tracking").doc(order.id));
      if (existing.exists) return;
      const invRefs = decrements.map(d => fb.db.collection("inventory").doc(String(d.id)));
      const invDocs = [];
      for (const ref of invRefs) invDocs.push(await tx.get(ref));
      const updates = [];
      decrements.forEach((d, i) => {
        if (!invDocs[i].exists) return; /* no live stock doc: static fallback */
        const next = applyStockDecrement(invDocs[i].data().stock, d.sizes);
        if (!next){
          const err = new Error("Not enough stock");
          err.code = "alqees/out-of-stock";
          err.productId = d.id;
          throw err;
        }
        updates.push({ref: invRefs[i], stock: next});
      });
      tx.set(orderRef, data);
      tx.set(fb.db.collection("tracking").doc(order.id), tracking);
      updates.forEach(u => tx.update(u.ref,
        {stock: u.stock, lastOrderId: order.id, updatedAt: alqeesServerTimestamp()}));
    });
  }

  /* Retry a pending outbox order (cloud save failed last time) when
     the customer returns to checkout or the connection comes back.
     Uses the same order ID, so it can never duplicate the order. */
  let retrying = false;
  async function retryOutbox(){
    const pending = getOutbox();
    if (!pending || retrying) return;
    const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
    if (!fb || !fb.db) return;
    retrying = true;
    try {
      await saveOrderOnline(fb, pending.order);
      clearOutbox();
      const list = getOrders(); const saved = list.find(o => o.id === pending.order.id);
      if (saved){ saved.cloudSaved = true; saved.trackingSaved = true; saveOrders(list); }
    } catch (error) { /* still pending; next visit/online retries again */ }
    retrying = false;
  }
  retryOutbox();
  addEventListener("online", retryOutbox);

  let submitting = false;
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (submitting) return; /* double-tap / double-submit guard */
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
    submitting = true;
    const button = form.querySelector("button[type=submit]");
    if (button){ button.disabled = true; button.textContent = "Placing order..."; }

    const fb = typeof alqeesFirebase === "function" ? alqeesFirebase() : null;
    /* Stamp the signed-in customer's uid (null for guest checkout) so
       the order appears in their account history on any device. */
    let uid = null;
    try { if (fb && fb.auth && fb.auth.currentUser) uid = fb.auth.currentUser.uid; } catch (error) {}

    /* Idempotency: if a previous attempt with the same cart + phone is
       still in the outbox, retry THAT order (same ID) instead of
       creating a second one. */
    const pending = getOutbox();
    let order;
    if (pending && outboxMatches(pending.order, customer, cart)){
      order = pending.order;
      order.customer = customer;
      if (!order.uid && uid) order.uid = uid;
    } else {
      order = createOrder(customer, cart, {uid});
    }
    order.cloudSaved = false;
    order.trackingSaved = false;
    saveOutbox(order); /* before the network attempt, so a crash/retry reuses it */

    let outOfStock = null;
    try {
      if (fb && fb.db){
        await saveOrderOnline(fb, order);
        order.cloudSaved = true;
        order.trackingSaved = true;
        clearOutbox();
      }
    } catch (error) {
      order.cloudSaved = false;
      order.trackingSaved = false;
      if (error && error.code === "alqees/out-of-stock") outOfStock = error;
      /* Any other failure stays in the outbox for automatic retry. */
    }
    if (outOfStock){
      /* Nothing was saved online and no stock changed. Keep the cart,
         drop the outbox entry (this order can never succeed as-is),
         and tell the customer plainly. */
      clearOutbox();
      saveOrders(getOrders().filter(o => o.id !== order.id));
      const p = findProduct(outOfStock.productId);
      alert("Sorry, " + (p ? p.name : "one item") + " does not have enough stock left in the size you selected. Please reduce the quantity or choose another size.");
      submitting = false;
      if (button){ button.disabled = false; button.textContent = "Place Order"; }
      loadInventory();
      return;
    }
    const list = getOrders(); const saved = list.find(o => o.id === order.id);
    if (saved){ saved.cloudSaved = order.cloudSaved; saved.trackingSaved = order.trackingSaved; saved.uid = order.uid; saveOrders(list); }
    if (order.cloudSaved && typeof sendOrderEmail === "function") await sendOrderEmail(order, "Pending");
    saveCart([]); updateCartCount(); renderCart();
    location.href = "../SuccessPage/SuccessPage.html?order=" + encodeURIComponent(order.id);
  });
  document.addEventListener("alqees:cart-changed", drawSummary);
  drawSummary();
});
