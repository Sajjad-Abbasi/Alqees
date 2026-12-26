/* ALQEES shared store logic. Data lives in js/products.js (catalog empty until real products are added). */
const money = n => "Rs. " + Number(n || 0).toLocaleString("en-PK");
const $ = (s, root) => (root || document).querySelector(s);
const $$ = (s, root) => [...(root || document).querySelectorAll(s)];
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function readJSON(key, fallback){ try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } }
function saveJSON(key, value){ localStorage.setItem(key, JSON.stringify(value)); }
function basePath(){ return (typeof document !== "undefined" && document.body && document.body.dataset.base) || ""; }
function imagePath(file){ return basePath() + "assests/images/" + file; }
function productUrl(id){ return (document.body.dataset.productUrl || "pages/Product/Product.html") + "?id=" + id; }
function checkoutUrl(){ return document.body.dataset.checkoutUrl || "pages/Checkout/Checkout.html"; }
function storeComingSoon(){ return typeof ALQEES_CONFIG !== "undefined" && (ALQEES_CONFIG.launchMode === "coming-soon" || ALQEES_CONFIG.comingSoon === true); }
/* Live per-size inventory (Firestore "inventory/{productId}"), loaded
   lazily by loadInventory() below. Shape: {productId: {Unstitched,S,M,L}}.
   Until it loads (or if a product has no inventory document yet) the
   static "stock" number in js/products.js is the fallback. */
let ALQEES_INVENTORY = null;
function inventoryFor(product){
  if (!product || !ALQEES_INVENTORY) return null;
  const doc = ALQEES_INVENTORY[product.id];
  return doc && typeof doc === "object" ? doc : null;
}
/* Stock for one size: live inventory when present, else static stock. */
function sizeStock(product, size){
  const inv = inventoryFor(product);
  if (inv) return Math.max(0, Number(inv[size || "Unstitched"]) || 0);
  return product ? Math.max(0, Number(product.stock) || 0) : 0;
}
function productTotalStock(product){
  const inv = inventoryFor(product);
  if (inv) return ALQEES_SIZES.reduce((sum, s) => sum + Math.max(0, Number(inv[s]) || 0), 0);
  return product ? Math.max(0, Number(product.stock) || 0) : 0;
}
function maxCartQty(product, size){
  if (!product) return 0;
  return Math.max(0, Math.min(10, size ? sizeStock(product, size) : productTotalStock(product)));
}
function findProduct(id){ return ALQEES_PRODUCTS.find(p => p.id === Number(id)); }
function sizePriceAdd(size){ return Number((typeof ALQEES_SIZE_PRICE_ADD !== "undefined" && ALQEES_SIZE_PRICE_ADD[size]) || 0); }
function variantPrice(product, size){ return product ? Number(product.price) + sizePriceAdd(size || "Unstitched") : 0; }
function variantOldPrice(product, size){ return product && product.oldPrice ? Number(product.oldPrice) + sizePriceAdd(size || "Unstitched") : 0; }

/* Cart items: {id, size, qty}. Old carts without size are migrated. */
function getCart(){
  const raw = readJSON("cart", []);
  return (Array.isArray(raw) ? raw : []).map(item => {
    const p = findProduct(item.id);
    return {id: Number(item.id), size: item.size || "Unstitched",
      qty: Math.min(Math.max(1, Number(item.qty) || 1), Math.max(1, maxCartQty(p, item.size || "Unstitched")))};
  }).filter(item => findProduct(item.id));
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
  size = ALQEES_SIZES.includes(size) ? size : "Unstitched";
  if (storeComingSoon() || !product || !(sizeStock(product, size) > 0)) return getCart();
  qty = Math.max(1, Number(qty) || 1);
  const cart = getCart();
  const item = cart.find(x => x.id === Number(id) && x.size === size);
  const cap = maxCartQty(product, size);
  if (item) item.qty = Math.min(cap, item.qty + qty);
  else cart.push({id: Number(id), size, qty: Math.min(cap, qty)});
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
/* SHA-256 hex, salted with the order ID: hash(orderId + phone digits).
   Tracking docs store only this hash, never the phone number itself.
   Salting with the order ID stops offline dictionary attacks against a
   predictable PK mobile number using a precomputed table (SEC-03).
   phoneHash(phone) without an order ID is the OLD unsalted form, kept
   only so Track Order can still verify orders placed before Phase 2. */
async function phoneHash(phone, orderId){
  const digits = normalizePhone(phone);
  const text = orderId ? String(orderId).trim().toUpperCase() + ":" + digits : digits;
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}
/* True when the entered phone matches a tracking doc, accepting both
   the new salted hash and the old unsalted hash (transition period). */
async function phoneMatchesHash(phone, orderId, hash){
  if (!hash) return false;
  if (await phoneHash(phone, orderId) === hash) return true;
  return await phoneHash(phone) === hash;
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
    courierTracking: order.courierTracking || "",
    phoneHash: hash
  };
}
function createOrder(customer, cart, options){
  options = options || {};
  const subtotal = cartSubtotal(cart);
  const delivery = deliveryChargeFor(subtotal);
  const order = {
    id: options.id || makeOrderId(), createdAt: new Date().toISOString(), status: "Pending",
    uid: options.uid || null, courierTracking: "", confirmationNote: "",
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
  const soldOut = !(productTotalStock(p) > 0);
  const comingSoon = storeComingSoon();
  const wished = getWishlist().includes(p.id);
  return `<article class="product-card">
    <div class="product-media">
      <a href="${productUrl(p.id)}" aria-label="View ${escapeHtml(p.name)}">
        <img src="${imagePath(p.images[0])}" srcset="${imagePath(p.images[0])} 480w, ${imagePath(p.images[0].replace("-480.webp","-800.webp"))} 800w" sizes="(max-width: 640px) 50vw, (max-width: 1280px) 33vw, 300px" alt="${escapeHtml(p.name)}" loading="lazy" decoding="async" width="600" height="800">
      </a>
      ${comingSoon ? `<span class="sold-out-badge">Coming Soon</span>` : (soldOut ? `<span class="sold-out-badge">Sold Out</span>` : (off ? `<span class="badge">-${off}%</span>` : ""))}
      <button class="wishlist-btn ${wished ? "active" : ""}" data-wishlist="${p.id}" aria-label="Add ${escapeHtml(p.name)} to wishlist">${wished ? "♥" : "♡"}</button>
    </div>
    <div class="product-info">
      <h3><a href="${productUrl(p.id)}">${escapeHtml(p.name)}</a></h3>
      ${p.rating ? `<div class="rating" aria-label="Rated ${p.rating} out of 5">★★★★★ ${Number(p.rating).toFixed(1)}</div>` : ""}
      <div class="price-row"><span class="price">From ${money(p.price)}</span>${p.oldPrice > p.price ? `<span class="old-price">${money(p.oldPrice)}</span>` : ""}</div>
      <button class="add-btn" data-add="${p.id}" ${(comingSoon || soldOut) ? "disabled" : ""}>${comingSoon ? "Coming Soon" : (soldOut ? "Sold Out" : "Add to Cart")}</button>
    </div>
  </article>`;
}
/* Elegant empty state shown while the catalog has no real products
   yet, and whenever a filter/search matches nothing. */
function catalogEmptyState(){
  const emptyCatalog = !(typeof ALQEES_PRODUCTS !== "undefined" && ALQEES_PRODUCTS.length);
  return `<div class="empty empty-catalog">
    ${emptyCatalog ? `<img class="empty-catalog-img" src="${imagePath("eastern-hero-480.webp")}" srcset="${imagePath("eastern-hero-480.webp")} 480w, ${imagePath("eastern-hero-800.webp")} 800w" sizes="(max-width: 640px) 80vw, 420px" alt="Woman in a black embroidered eastern suit with a pink dupatta" loading="lazy" decoding="async" width="480" height="720">` : ""}
    <div class="eyebrow">ALQEES</div>
    <h3>${emptyCatalog ? "First Collection Coming Soon" : "No Products Found"}</h3>
    <p>${emptyCatalog
      ? "Our first collection is being prepared with care. Please check back soon."
      : "Please change the filters and try again."}</p>
  </div>`;
}
function renderProducts(el, products){
  if (el) el.innerHTML = products.length ? products.map(productCard).join("")
    : catalogEmptyState();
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
      <div class="qty"><button data-qty="${key}|-1" aria-label="Decrease quantity">−</button><span>${item.qty}</span><button data-qty="${key}|1" aria-label="Increase quantity" ${item.qty >= maxCartQty(p, item.size) ? "disabled title=\"Maximum available quantity\"" : ""}>+</button></div></div>
      <button class="remove-btn" data-remove="${key}">Remove</button></div>`;
  }).join("") : `<div class="empty"><h3>Your cart is empty</h3><p>Add a dress you love and it will appear here.</p></div>`;
  const subtotal = $("#cartSubtotal"); if (subtotal) subtotal.textContent = money(cartSubtotal(cart));
  const checkoutBtn = $("#cartCheckoutBtn");
  if (checkoutBtn){ const blocked = !cart.length || storeComingSoon();
    checkoutBtn.classList.toggle("disabled", blocked);
    checkoutBtn.setAttribute("aria-disabled", String(blocked)); }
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

/* --- WhatsApp top bar + customer confirmation email (EmailJS) --- */
const WHATSAPP_PLACEHOLDER_DIGITS = ["03000000000", "923000000000"];
function whatsappDigits(){ return String((typeof ALQEES_CONFIG !== "undefined" && ALQEES_CONFIG.whatsappNumber) || "").replace(/\D/g, ""); }
function whatsappIsPlaceholder(){ const d = whatsappDigits(); return !d || WHATSAPP_PLACEHOLDER_DIGITS.includes(d); }
function whatsappDisplay(){
  const raw = String((typeof ALQEES_CONFIG !== "undefined" && ALQEES_CONFIG.whatsappNumber) || "").trim();
  return raw || "0300 0000000";
}
const WHATSAPP_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z"/></svg>';
function buildTopBar(){
  const bar = $(".announcement"); if (!bar) return;
  if (storeComingSoon()){
    const item = `<span class="announcement-item">Opening Soon \u2014 First Collection Coming Soon &nbsp;\u2022&nbsp;</span>`;
    const track = `<div class="announcement-track" aria-hidden="true">${item.repeat(3)}</div>`;
    bar.setAttribute("aria-label", "Opening Soon. First collection coming soon.");
    bar.innerHTML = track + track;
    return;
  }
  const number = whatsappDisplay();
  const numberHtml = whatsappIsPlaceholder()
    ? `<span>${escapeHtml(number)}</span>`
    : `<a href="https://wa.me/${whatsappDigits()}" target="_blank" rel="noopener">${escapeHtml(number)}</a>`;
  const item = `<span class="announcement-item">${WHATSAPP_SVG}Order on WhatsApp: ${numberHtml} &nbsp;\u2022&nbsp; Cash on Delivery across Pakistan &nbsp;\u2022</span>`;
  const track = `<div class="announcement-track" aria-hidden="true">${item.repeat(3)}</div>`;
  bar.setAttribute("aria-label", `Order on WhatsApp: ${number}. Cash on Delivery across Pakistan.`);
  bar.innerHTML = track + track;
}
function emailjsConfig(){
  const c = (typeof ALQEES_CONFIG !== "undefined" && ALQEES_CONFIG.emailjs) || {};
  return {publicKey: c.publicKey || "", serviceId: c.serviceId || "", templateId: c.templateId || ""};
}
function emailjsConfigured(){ const c = emailjsConfig(); return Boolean(c.publicKey && c.serviceId && c.templateId); }
function orderEmailParams(order, status){
  return {
    to_email: (order.customer && order.customer.email) || "",
    customer_name: (order.customer && order.customer.name) || "",
    order_id: order.id,
    order_total: money(order.total),
    order_status: status || order.status || "Pending",
    items_summary: (order.items || []).map(i => `${i.name} (Size: ${i.size} x ${i.qty})`).join(", ")
  };
}
let emailjsSdkPromise = null;
function loadEmailjsSdk(){
  if (typeof emailjs !== "undefined") return Promise.resolve(emailjs);
  if (!emailjsSdkPromise){
    emailjsSdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";
      script.onload = () => resolve(emailjs);
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  return emailjsSdkPromise;
}
/* Sends a confirmation email if EmailJS is configured and the order has
   an email address. Never throws and never blocks the order flow. */
async function sendOrderEmail(order, status){
  try {
    if (!emailjsConfigured()) return false;
    const params = orderEmailParams(order, status);
    if (!params.to_email) return false;
    const sdk = await loadEmailjsSdk();
    const c = emailjsConfig();
    sdk.init({publicKey: c.publicKey});
    await Promise.race([
      sdk.send(c.serviceId, c.templateId, params),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Email send timed out")), 6000))
    ]);
    return true;
  } catch (error) {
    console.warn("ALQEES confirmation email could not be sent.", error);
    return false;
  }
}
function applyConfig(){
  $$("[data-config-text]").forEach(el => {
    if (storeComingSoon() && el.dataset.configText === "whatsappNumber"){ el.closest("[data-config-row]")?.remove(); return; }
    const value = ALQEES_CONFIG[el.dataset.configText];
    if (value) el.textContent = value; else el.closest("[data-config-row]")?.remove();
  });
  $$("[data-config-link]").forEach(el => {
    const value = ALQEES_CONFIG[el.dataset.configLink];
    if (value) el.href = value; else el.remove();
  });
  buildTopBar();
  const wa = $("#whatsappFloat");
  if (wa){ if (!storeComingSoon() && !whatsappIsPlaceholder()) wa.href = "https://wa.me/" + whatsappDigits();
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
function initAccountButton(){
  const btn = document.querySelector(".account-btn"); if (!btn) return;
  const label = btn.querySelector("[data-account-label]");
  const profile = getProfile();
  if (profile && (profile.name || profile.email)){
    const first = String(profile.name || "").trim().split(/\s+/)[0];
    if (label) label.textContent = first ? first.slice(0, 10) : "My Account";
    btn.setAttribute("aria-label", "My account");
  } else {
    if (label) label.textContent = "Sign In";
    btn.href = btn.getAttribute("href").replace("dashboard/dashboard.html", "auth/Sign-in.html");
    btn.setAttribute("aria-label", "Sign in or create account");
  }
}
/* --- Newsletter signup (footer form on every page) ---
   The Firebase SDK is not loaded on most pages (to stay light), so it is
   lazy-loaded here only when someone actually subscribes, the same way
   the EmailJS SDK is lazy-loaded above. The email is written to the
   Firestore "newsletter" collection; the thank-you message is shown
   only after that write succeeds. */
function isValidNewsletterEmail(email){
  return typeof email === "string" && email.length >= 5 && email.length <= 120
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
/* Site-root-relative prefix for this page, derived from how alqees.js
   itself was loaded ("" on Home, "../../" on pages/*, "/Alqees/" style
   absolute base on the 404 page), falling back to body data-base. */
function newsletterBasePath(){
  if (typeof document !== "undefined"){
    const script = document.querySelector('script[src$="js/alqees.js"]');
    const src = script && script.getAttribute("src");
    if (src) return src.slice(0, src.length - "js/alqees.js".length);
    return basePath();
  }
  return "";
}
function loadScriptOnce(src){
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load " + src));
    document.head.appendChild(script);
  });
}
let newsletterFirebasePromise = null;
function loadNewsletterFirebase(){
  if (typeof alqeesFirebase === "function" && typeof firebase !== "undefined" && firebase.firestore){
    const fb = alqeesFirebase();
    if (fb && fb.db) return Promise.resolve(fb);
  }
  if (!newsletterFirebasePromise){
    newsletterFirebasePromise = (async () => {
      const base = newsletterBasePath();
      if (typeof firebase === "undefined")
        await loadScriptOnce("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js");
      if (!firebase.firestore)
        await loadScriptOnce("https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js");
      if (typeof alqeesFirebase !== "function")
        await loadScriptOnce(base + "firebase.js");
      const fb = alqeesFirebase();
      if (!fb || !fb.db) throw new Error("Firebase is not available.");
      return fb;
    })().catch(error => { newsletterFirebasePromise = null; throw error; });
  }
  return newsletterFirebasePromise;
}
async function saveNewsletterEmail(email){
  const fb = await loadNewsletterFirebase();
  /* Firestore queues writes while offline and may never settle the
     promise; time out so the customer gets an honest message instead
     of a spinner forever. A timed-out write may still land later, so
     a retry can create a duplicate entry - harmless for a mailing list. */
  await Promise.race([
    fb.db.collection("newsletter").add({
      email,
      createdAt: new Date().toISOString(),
      serverCreatedAt: alqeesServerTimestamp()
    }),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Newsletter save timed out")), 12000))
  ]);
}
/* --- Live inventory + checkout outbox helpers (Phase 2) --- */
/* Loads Firestore inventory docs (public read) using the same lazy SDK
   loader as the newsletter, so Home/Shop/Product stay light until the
   fetch actually runs. Fires "alqees:inventory-loaded" so pages can
   re-render with real per-size stock / sold-out states. Any failure
   (offline, rules not published yet, no docs) silently keeps the
   static stock fallback from js/products.js. */
let inventoryLoadPromise = null;
function loadInventory(){
  if (ALQEES_INVENTORY) return Promise.resolve(ALQEES_INVENTORY);
  if (!inventoryLoadPromise){
    inventoryLoadPromise = (async () => {
      const fb = await loadNewsletterFirebase();
      const snap = await fb.db.collection("inventory").get();
      const map = {};
      snap.forEach(doc => { const d = doc.data() || {}; if (d.stock) map[doc.id] = d.stock; });
      ALQEES_INVENTORY = map;
      if (typeof document !== "undefined")
        document.dispatchEvent(new CustomEvent("alqees:inventory-loaded"));
      return map;
    })().catch(error => { inventoryLoadPromise = null; return null; });
  }
  return inventoryLoadPromise;
}
/* Deterministic stock decrements for a cart: one entry per product,
   {id, sizes:{Unstitched,S,M,L}} with the qty to subtract per size.
   Pure function so checkout, Admin restock and tests share it. */
function stockDecrements(items){
  const byId = {};
  (items || []).forEach(item => {
    const id = Number(item.id);
    if (!byId[id]) byId[id] = {id, sizes: {Unstitched: 0, S: 0, M: 0, L: 0}};
    const size = ALQEES_SIZES.includes(item.size) ? item.size : "Unstitched";
    byId[id].sizes[size] += Math.max(0, Number(item.qty) || 0);
  });
  return Object.values(byId).sort((a, b) => a.id - b.id);
}
/* Applies decrements to a stock map; returns the new map, or null when
   any size would go below zero (not enough stock). Pure + tested. */
function applyStockDecrement(stock, sizes){
  const next = {};
  for (const size of ALQEES_SIZES){
    const have = Math.max(0, Number(stock && stock[size]) || 0);
    const take = Math.max(0, Number(sizes && sizes[size]) || 0);
    if (take > have) return null;
    next[size] = have - take;
  }
  return next;
}
/* Checkout outbox: a placed order whose cloud save has not succeeded
   yet, kept in localStorage so a retry (next visit, back online, or
   pressing Place Order again) reuses the SAME order ID and payload
   instead of creating a duplicate order (BUG-03/BUG-09). */
const OUTBOX_KEY = "alqeesOrderOutbox";
function getOutbox(){ const o = readJSON(OUTBOX_KEY, null); return o && o.order ? o : null; }
function saveOutbox(order){ saveJSON(OUTBOX_KEY, {order, savedAt: new Date().toISOString()}); }
function clearOutbox(){ try { localStorage.removeItem(OUTBOX_KEY); } catch (error) {} }
/* Same cart + same customer phone as the pending outbox order? Then a
   re-submit is a retry of that order, not a new order. */
function outboxMatches(order, customer, cart){
  if (!order || !customer) return false;
  if (normalizePhone(order.customer && order.customer.phone) !== normalizePhone(customer.phone)) return false;
  const key = items => (items || []).map(i => i.id + "|" + i.size + "|" + i.qty).sort().join(",");
  return key(order.items) === key(cart);
}
function initAlqees(){
  applyConfig(); updateCartCount(); renderCart(); initAccountButton();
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
      if (item){ item.qty = Math.min(maxCartQty(findProduct(item.id), item.size), item.qty + Number(delta));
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
        `<a class="search-result" href="${productUrl(p.id)}"><img src="${imagePath(p.images[0])}" alt="" loading="lazy" decoding="async"><span><strong>${escapeHtml(p.name)}</strong><br><small>${escapeHtml(p.category)}</small></span><strong>${money(p.price)}</strong></a>`).join("")
        : (ALQEES_PRODUCTS.length ? `<div class="empty">No products found.</div>` : `<div class="empty">First Collection Coming Soon. Please check back soon.</div>`);
    };
    draw(""); searchInput.addEventListener("input", () => draw(searchInput.value.trim()));
  }
  const header = $(".site-header"), topBtn = $("#backToTop");
  addEventListener("scroll", () => { header?.classList.toggle("compact", scrollY > 90);
    topBtn?.classList.toggle("show", scrollY > 600); }, {passive: true});
  topBtn?.addEventListener("click", () => scrollTo({top: 0, behavior: "smooth"}));
  $$(".newsletter").forEach(form => form.addEventListener("submit", async e => {
    e.preventDefault();
    const input = form.querySelector("input[type=email]");
    const button = form.querySelector("button[type=submit]");
    const email = (input?.value || "").trim().toLowerCase();
    let status = form.querySelector(".newsletter-status");
    if (!status){
      status = document.createElement("p");
      status.className = "newsletter-status";
      status.setAttribute("role", "status");
      form.appendChild(status);
    }
    if (!isValidNewsletterEmail(email)){
      status.textContent = "Please add a valid email address.";
      input?.focus();
      return;
    }
    if (button){ button.disabled = true; button.textContent = "Joining..."; }
    status.textContent = "";
    try {
      /* Real save to Firestore (SDK lazy-loaded on submit, see below).
         Success is shown only after the write is confirmed. */
      await saveNewsletterEmail(email);
      const list = readJSON("alqeesNewsletter", []);
      if (Array.isArray(list) && !list.includes(email)) list.push(email);
      saveJSON("alqeesNewsletter", Array.isArray(list) ? list : [email]);
      form.innerHTML = "<p>Thank you! You have joined the list.</p>";
    } catch (error) {
      console.warn("ALQEES newsletter signup could not be saved.", error);
      status.textContent = "We could not save your email. Please check your internet connection and try again.";
      if (button){ button.disabled = false; button.textContent = "Subscribe"; }
    }
  }));
}
if (typeof document !== "undefined"){
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAlqees);
  else initAlqees();
}
if (typeof module !== "undefined" && module.exports) module.exports = {money, getCart, addToCart, createOrder, findOrder, cartSubtotal, deliveryChargeFor, normalizePhone, variantPrice, variantOldPrice, sizePriceAdd, makeOrderId, phoneHash, phoneMatchesHash, trackingPayload, orderEmailParams, emailjsConfigured, whatsappIsPlaceholder, storeComingSoon, maxCartQty, sizeStock, productTotalStock, stockDecrements, applyStockDecrement, outboxMatches, isValidNewsletterEmail, findProduct, renderProducts, catalogEmptyState, productCard};
