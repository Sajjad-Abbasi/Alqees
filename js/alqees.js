/* ALQEES shared store logic. Data lives in js/products.js (sample products). */
const money = n => "Rs. " + Number(n || 0).toLocaleString("en-PK");
const $ = (s, root) => (root || document).querySelector(s);
const $$ = (s, root) => [...(root || document).querySelectorAll(s)];
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function readJSON(key, fallback){ try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } }
function saveJSON(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
function basePath(){ return document.body.dataset.base || ""; }
function imagePath(file){ return basePath() + "assests/images/" + file; }
function productUrl(id){ return (document.body.dataset.productUrl || "pages/Product/Product.html") + "?id=" + id; }
function checkoutUrl(){ return document.body.dataset.checkoutUrl || "pages/Checkout/Checkout.html"; }
function findProduct(id){ return ALQEES_PRODUCTS.find(p => p.id === Number(id)); }
function sizePriceAdd(size){ return Number((typeof ALQEES_SIZE_PRICE_ADD !== "undefined" && ALQEES_SIZE_PRICE_ADD[size]) || 0); }
function variantPrice(product, size){ return product ? Number(product.price) + sizePriceAdd(size || "Unstitched") : 0; }
function variantOldPrice(product, size){ return product && product.oldPrice ? Number(product.oldPrice) + sizePriceAdd(size || "Unstitched") : 0; }

/* Cart items: {id, size, qty}. Old carts without size are migrated. */
function getCart(){
  const raw = readJSON("cart", []);
  return (Array.isArray(raw) ? raw : []).map(item => ({
    id: Number(item.id), size: item.size || "Unstitched", qty: Math.max(1, Number(item.qty) || 1)
  })).filter(item => findProduct(item.id));
}
function saveCart(cart){ saveJSON("cart", cart); }
function getWishlist(){ const w = readJSON("wishlist", []); return Array.isArray(w) ? w.map(Number) : []; }
function getOrders(){ const o = readJSON("alqeesOrders", []); return Array.isArray(o) ? o : []; }
function saveOrders(orders){ saveJSON("alqeesOrders", orders); }
function getProfile(){ return readJSON("alqeesProfile", null); }
function cartSubtotal(cart){
  return (cart || getCart()).reduce((sum, item) => { const p = findProduct(item.id); return sum + (p ? variantPrice(p, item.size) * item.qty : 0); }, 0);
}
function deliveryChargeFor(subtotal){
  const charge = ALQEES_CONFIG.deliveryCharge, freeAt = ALQEES_CONFIG.freeDeliveryThreshold;
  if (charge === null || charge === undefined) return null;
  if (freeAt !== null && freeAt !== undefined && subtotal >= freeAt) return 0;
  return Number(charge);
}
function addToCart(id, size, qty, button){
  const product = findProduct(id);
  if (!product || !(product.stock > 0)) return getCart();
  size = ALQEES_SIZES.includes(size) ? size : "Unstitched";
  qty = Math.max(1, Number(qty) || 1);
  const cart = getCart();
  const item = cart.find(x => x.id === Number(id) && x.size === size);
  if (item) item.qty += qty; else cart.push({id: Number(id), size, qty});
  saveCart(cart); updateCartCount(); renderCart();
  if (button){ const old = button.textContent; button.textContent = "Added ✓"; button.classList.add("added");
    setTimeout(() => { button.textContent = old; button.classList.remove("added"); }, 1400); }
  return cart;
}
/* Order ID: AQ-XXXXXX (6 random chars, unambiguous set) - short so
   customers can write it easily. ~887 million combinations. */
const ORDER_ID_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function makeOrderId(){
  let suffix = "";
  const limit = Math.floor(256 / ORDER_ID_CHARS.length) * ORDER_ID_CHARS.length;
  while (suffix.length < 6){
    const bytes = new Uint8Array(16);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    for (const b of bytes){
      if (b < limit && suffix.length < 6) suffix += ORDER_ID_CHARS[b % ORDER_ID_CHARS.length];
    }
  }
  return "AQ-" + suffix;
}
/* SHA-256 hex of the normalized phone digits. Tracking docs store only
   this hash, never the phone number itself. */
async function phoneHash(phone){
  const digits = normalizePhone(phone);
  const data = new TextEncoder().encode(digits);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}
/* Public tracking document: status/items/totals only.
   No name, phone, city or address ever goes in here. */
function trackingPayload(order, hash){
  return {
    id: order.id, status: order.status,
    items: order.items.map(i => ({id: i.id, code: i.code, name: i.name, size: i.size, qty: i.qty, price: i.price})),
    subtotal: order.subtotal, total: order.total,
    deliveryCharge: order.deliveryCharge, deliveryNote: order.deliveryNote || "",
    paymentMethod: order.paymentMethod, createdAt: order.createdAt,
    phoneHash: hash
  };
}
function createOrder(customer, cart){
  const subtotal = cartSubtotal(cart);
  const delivery = deliveryChargeFor(subtotal);
  const order = {
    id: makeOrderId(), createdAt: new Date().toISOString(), status: "Pending",
    customer, paymentMethod: "Cash on Delivery",
    items: cart.map(item => { const p = findProduct(item.id);
      return {id:item.id, code:p.code, name:p.name, size:item.size, qty:item.qty, price:variantPrice(p, item.size)}; }),
    subtotal, deliveryCharge: delivery,
    total: delivery === null ? subtotal : subtotal + delivery,
    deliveryNote: delivery === null ? "Delivery charge to be confirmed." : ""
  };
  const orders = getOrders(); orders.unshift(order); saveOrders(orders);
  saveJSON("alqeesLastOrder", order.id);
  return order;
}
function normalizePhone(phone){ return String(phone || "").replace(/\D/g, "").replace(/^92/, "0"); }
function findOrder(orderId, phone){
  const id = String(orderId || "").trim().toUpperCase(), ph = normalizePhone(phone);
  return getOrders().find(o => o.id.toUpperCase() === id && normalizePhone(o.customer.phone) === ph) || null;
}

function productCard(p){
  const off = p.oldPrice > p.price ? Math.round((1 - p.price / p.oldPrice) * 100) : 0;
  const soldOut = !(p.stock > 0);
  const wished = getWishlist().includes(p.id);
  return `<article class="product-card">
    <div class="product-media">
      <a href="${productUrl(p.id)}" aria-label="View ${escapeHtml(p.name)}">
        <img src="${imagePath(p.images[0])}" srcset="${imagePath(p.images[0])} 480w, ${imagePath(p.images[0].replace("-480.webp","-800.webp"))} 800w" sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 300px" alt="${escapeHtml(p.name)} sample product" loading="lazy" decoding="async" width="600" height="800">
      </a>
      ${soldOut ? `<span class="sold-out-badge">Sold Out</span>` : (off ? `<span class="badge">-${off}%</span>` : "")}
      <span class="sample-badge">Sample</span>
      <button class="wishlist-btn ${wished ? "active" : ""}" data-wishlist="${p.id}" aria-label="Add ${escapeHtml(p.name)} to wishlist">${wished ? "♥" : "♡"}</button>
    </div>
    <div class="product-info">
      <h3><a href="${productUrl(p.id)}">${escapeHtml(p.name)}</a></h3>
      <div class="rating" aria-label="Sample rating ${p.rating} out of 5">★★★★★ ${Number(p.rating).toFixed(1)}</div>
      <div class="price-row"><span class="price">From ${money(p.price)}</span>${p.oldPrice > p.price ? `<span class="old-price">${money(p.oldPrice)}</span>` : ""}</div>
      <button class="add-btn" data-add="${p.id}" ${soldOut ? "disabled" : ""}>${soldOut ? "Sold Out" : "Add to Cart"}</button>
    </div>
  </article>`;
}
function renderProducts(el, products){
  if (el) el.innerHTML = products.length ? products.map(productCard).join("")
    : `<div class="empty">No products found. Please change the filters and try again.</div>`;
}
function updateCartCount(){
  const count = getCart().reduce((sum, item) => sum + item.qty, 0);
  $$("[data-cart-count]").forEach(el => { el.textContent = count; el.style.display = count ? "grid" : "none"; });
}
function renderCart(){
  const box = $("#cartItems"); if (!box) return;
  const cart = getCart();
  box.innerHTML = cart.length ? cart.map(item => {
    const p = findProduct(item.id);
    const key = item.id + "|" + item.size;
    return `<div class="cart-item"><img src="${imagePath(p.images[0])}" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async">
      <div><h3>${escapeHtml(p.name)}</h3><div class="muted">Size: ${escapeHtml(item.size)}</div><strong>${money(variantPrice(p, item.size))}</strong>
      <div class="qty"><button data-qty="${key}|-1" aria-label="Decrease quantity">−</button><span>${item.qty}</span><button data-qty="${key}|1" aria-label="Increase quantity">+</button></div></div>
      <button class="remove-btn" data-remove="${key}">Remove</button></div>`;
  }).join("") : `<div class="empty"><h3>Your cart is empty</h3><p>Add a dress you love and it will appear here.</p></div>`;
  const subtotal = $("#cartSubtotal"); if (subtotal) subtotal.textContent = money(cartSubtotal(cart));
  const checkoutBtn = $("#cartCheckoutBtn");
  if (checkoutBtn){ checkoutBtn.classList.toggle("disabled", !cart.length);
    checkoutBtn.setAttribute("aria-disabled", String(!cart.length)); }
}
function openPanel(id){
  closePanels(false);
  const panel = document.getElementById(id), overlay = $("#overlay");
  if (panel){ panel.classList.add("open"); panel.setAttribute("aria-hidden", "false"); }
  if (overlay) overlay.classList.add("open");
  document.body.classList.add("locked");
  const target = panel && panel.querySelector("input,button,a");
  if (target) setTimeout(() => target.focus(), 80);
}
function closePanels(unlock){
  $$(".drawer,.search-panel").forEach(p => { p.classList.remove("open"); p.setAttribute("aria-hidden", "true"); });
  const overlay = $("#overlay"); if (overlay) overlay.classList.remove("open");
  if (unlock !== false) document.body.classList.remove("locked");
}
function applyConfig(){
  $$("[data-config-text]").forEach(el => {
    const value = ALQEES_CONFIG[el.dataset.configText];
    if (value) el.textContent = value; else el.closest("[data-config-row]")?.remove();
  });
  $$("[data-config-link]").forEach(el => {
    const value = ALQEES_CONFIG[el.dataset.configLink];
    if (value) el.href = value; else el.remove();
  });
  const wa = $("#whatsappFloat");
  if (wa){ if (ALQEES_CONFIG.whatsappNumber) wa.href = "https://wa.me/" + ALQEES_CONFIG.whatsappNumber.replace(/\D/g,"");
    else wa.remove(); }
}
function orderSummaryHtml(order){
  const rows = order.items.map(item =>
    `<div class="summary-row"><span>${escapeHtml(item.name)}<br><small>Size: ${escapeHtml(item.size)} × ${item.qty}</small></span><strong>${money(item.price * item.qty)}</strong></div>`).join("");
  return `${rows}
    <div class="summary-row"><span>Subtotal</span><strong>${money(order.subtotal)}</strong></div>
    <div class="summary-row"><span>Delivery</span><strong>${order.deliveryCharge === null ? "To be confirmed" : money(order.deliveryCharge)}</strong></div>
    <div class="summary-row total"><span>Total${order.deliveryCharge === null ? " (before delivery)" : ""}</span><strong>${money(order.total)}</strong></div>
    <p class="muted">Payment: Cash on Delivery. Status: <strong>${escapeHtml(order.status)}</strong></p>`;
}
function initAlqees(){
  applyConfig(); updateCartCount(); renderCart();
  document.addEventListener("click", e => {
    const add = e.target.closest("[data-add]");
    if (add) addToCart(Number(add.dataset.add), "Unstitched", 1, add);
    const wish = e.target.closest("[data-wishlist]");
    if (wish){ const id = Number(wish.dataset.wishlist); let list = getWishlist();
      list = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
      saveJSON("wishlist", list); wish.classList.toggle("active"); wish.textContent = list.includes(id) ? "♥" : "♡"; }
    const qty = e.target.closest("[data-qty]");
    if (qty){ const [id, size, delta] = qty.dataset.qty.split("|");
      let cart = getCart(); const item = cart.find(x => x.id === Number(id) && x.size === size);
      if (item){ item.qty += Number(delta);
        if (item.qty < 1) cart = cart.filter(x => !(x.id === Number(id) && x.size === size));
        saveCart(cart); updateCartCount(); renderCart(); document.dispatchEvent(new CustomEvent("alqees:cart-changed")); } }
    const remove = e.target.closest("[data-remove]");
    if (remove){ const [id, size] = remove.dataset.remove.split("|");
      saveCart(getCart().filter(x => !(x.id === Number(id) && x.size === size)));
      updateCartCount(); renderCart(); document.dispatchEvent(new CustomEvent("alqees:cart-changed")); }
    if (e.target.closest("[data-open-menu]")) openPanel("menuDrawer");
    if (e.target.closest("[data-open-cart]")) openPanel("cartDrawer");
    if (e.target.closest("[data-open-search]")) openPanel("searchPanel");
    if (e.target.closest("[data-close]") || e.target.id === "overlay") closePanels();
    const disabled = e.target.closest("a.disabled"); if (disabled) e.preventDefault();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closePanels(); });
  const searchInput = $("#searchInput"), results = $("#searchResults");
  if (searchInput && results){
    const draw = q => {
      const list = ALQEES_PRODUCTS.filter(p => (p.name + " " + p.code + " " + p.category).toLowerCase().includes(q.toLowerCase())).slice(0, 6);
      results.innerHTML = list.length ? list.map(p =>
        `<a class="search-result" href="${productUrl(p.id)}"><img src="${imagePath(p.images[0])}" alt="" loading="lazy" decoding="async"><span><strong>${escapeHtml(p.name)}</strong><br><small>${escapeHtml(p.category)} · Sample</small></span><strong>${money(p.price)}</strong></a>`).join("")
        : `<div class="empty">No products found.</div>`;
    };
    draw(""); searchInput.addEventListener("input", () => draw(searchInput.value.trim()));
  }
  const header = $(".site-header"), topBtn = $("#backToTop");
  addEventListener("scroll", () => { header?.classList.toggle("compact", scrollY > 90);
    topBtn?.classList.toggle("show", scrollY > 600); }, {passive: true});
  topBtn?.addEventListener("click", () => scrollTo({top: 0, behavior: "smooth"}));
  $$(".newsletter").forEach(form => form.addEventListener("submit", e => {
    e.preventDefault();
    const email = form.querySelector("input[type=email]")?.value.trim();
    const list = readJSON("alqeesNewsletter", []); if (email && !list.includes(email)) list.push(email);
    saveJSON("alqeesNewsletter", list);
    form.innerHTML = "<p>Thank you! You have joined the list.</p>";
  }));
}
if (typeof document !== "undefined") document.addEventListener("DOMContentLoaded", initAlqees);
if (typeof module !== "undefined" && module.exports) module.exports = {money, getCart, addToCart, createOrder, findOrder, cartSubtotal, deliveryChargeFor, normalizePhone, variantPrice, variantOldPrice, sizePriceAdd, makeOrderId, phoneHash, trackingPayload};
