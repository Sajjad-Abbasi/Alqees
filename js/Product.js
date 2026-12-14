document.addEventListener("DOMContentLoaded", () => {
  const params = new URLSearchParams(location.search);
  const product = findProduct(params.get("id"));
  if (!product){
    document.title = "Product Not Found - ALQEES";
    $("#productCode").textContent = "ALQEES";
    $("#productName").textContent = "Product Not Found";
    $("#productStock").textContent = "This product could not be found. Please view the Winter or Summer collection.";
    ["#addToCartBtn", "#buyNowBtn", "#stickyAddBtn", "#qtyMinus", "#qtyPlus"].forEach(sel => {
      const b = $(sel); if (b){ b.disabled = true; if (b.id !== "qtyMinus" && b.id !== "qtyPlus") b.textContent = "Not Available"; }
    });
    renderProducts($("#relatedProducts"), ALQEES_PRODUCTS.slice(0, 4));
    return;
  }
  let size = "Unstitched", qty = 1;
  document.title = product.name + " - ALQEES";
  $("#breadcrumbCategory").textContent = product.category;
  $("#breadcrumbCategory").href = "../Shop/Shop.html?category=" + product.category;
  $("#productCode").textContent = product.code + " · Sample product";
  $("#productName").textContent = product.name;
  $("#productRating").textContent = "★★★★★ " + product.rating.toFixed(1) + " (sample rating)";
  function updatePrice(){
    const price = variantPrice(product, size), old = variantOldPrice(product, size);
    $("#productPrice").textContent = money(price);
    $("#stickyPrice").textContent = money(price);
    if (old > price){
      $("#productOldPrice").textContent = money(old);
      $("#productSale").textContent = "Save " + Math.round((1 - price / old) * 100) + "%";
    }
    const note = $("#sizePriceNote");
    if (note) note.textContent = size === "Unstitched"
      ? "Unstitched price. Select S, M or L for stitched price."
      : "Stitched size " + size + " includes " + money(sizePriceAdd(size)) + " stitching.";
  }
  const soldOut = !(product.stock > 0);
  const comingSoon = typeof storeComingSoon === "function" && storeComingSoon();
  $("#productStock").textContent = comingSoon ? "Coming soon. Our first collection is on its way \u2014 ordering opens at launch." : (soldOut ? "Sold out. This piece is not available to order right now." : "In stock (sample stock: " + product.stock + ")");
  if (comingSoon || soldOut){
    ["#addToCartBtn", "#buyNowBtn", "#stickyAddBtn"].forEach(sel => {
      const b = $(sel); if (b){ b.disabled = true; b.textContent = comingSoon ? "Coming Soon" : "Sold Out"; }
    });
  }
  $("#productDescription").textContent = product.description;
  $("#productFabric").textContent = product.fabric;
  $("#productPieces").textContent = product.pieces;
  const delivery = [];
  if (ALQEES_CONFIG.deliveryTime) delivery.push("Delivery time: " + ALQEES_CONFIG.deliveryTime + ".");
  if (ALQEES_CONFIG.deliveryCharge !== null) delivery.push("Delivery charge: " + money(ALQEES_CONFIG.deliveryCharge) + ".");
  if (ALQEES_CONFIG.freeDeliveryThreshold !== null) delivery.push("Free delivery on orders of " + money(ALQEES_CONFIG.freeDeliveryThreshold) + " or more.");
  $("#shippingText").textContent = delivery.length ? delivery.join(" ")
    : "Delivery charge and delivery time will be confirmed before launch. Cash on Delivery will be available at checkout.";
  $("#returnsText").textContent = [ALQEES_CONFIG.exchangePolicy, ALQEES_CONFIG.returnPolicy].filter(Boolean).join(" ")
    || "The final exchange and return policy will be added before launch. Please do not place a real order until the policy is published here.";

  const main = $("#galleryMain"), thumbs = $("#galleryThumbs");
  function showImage(index){
    const large = product.images[index].replace("-480.webp", "-800.webp");
    main.src = imagePath(large);
    const hd = product.images[index].replace("-480.webp", "-1200.webp");
    main.srcset = imagePath(product.images[index]) + " 480w, " + imagePath(large) + " 800w, " + imagePath(hd) + " 1200w";
    main.sizes = "(max-width: 700px) 100vw, 50vw";
    main.alt = product.name + " sample photo " + (index + 1);
    $$(".thumb", thumbs).forEach((t, i) => t.classList.toggle("active", i === index));
  }
  thumbs.innerHTML = product.images.map((img, i) =>
    `<button class="thumb ${i === 0 ? "active" : ""}" data-thumb="${i}" aria-label="Show photo ${i + 1}"><img src="${imagePath(img)}" alt="" loading="lazy" decoding="async"></button>`).join("");
  thumbs.addEventListener("click", e => { const b = e.target.closest("[data-thumb]"); if (b) showImage(Number(b.dataset.thumb)); });
  showImage(0);
  $("#galleryBox").addEventListener("click", () => { $("#lightboxImg").src = imagePath(product.images[$$(".thumb", thumbs).findIndex(x => x.classList.contains("active"))].replace("-480.webp", "-1200.webp")); $("#lightbox").classList.add("open"); });
  $("#lightboxClose").addEventListener("click", () => $("#lightbox").classList.remove("open"));
  $("#lightbox").addEventListener("click", e => { if (e.target.id === "lightbox") e.target.classList.remove("open"); });

  const sizeRow = $("#sizeRow");
  sizeRow.innerHTML = ALQEES_SIZES.map(s =>
    `<button class="size-btn ${s === size ? "active" : ""}" data-size="${s}">${s}<small>${money(variantPrice(product, s))}</small></button>`).join("");
  sizeRow.addEventListener("click", e => { const b = e.target.closest("[data-size]"); if (!b) return;
    size = b.dataset.size; $$(".size-btn", sizeRow).forEach(x => x.classList.toggle("active", x === b)); updatePrice(); });
  updatePrice();
  $("#qtyMinus").addEventListener("click", () => { qty = Math.max(1, qty - 1); $("#qtyValue").textContent = qty; });
  $("#qtyPlus").addEventListener("click", () => { qty = Math.min(maxCartQty(product) || 1, qty + 1); $("#qtyValue").textContent = qty; });
  const add = btn => { if (!comingSoon && !soldOut) addToCart(product.id, size, qty, btn); };
  $("#addToCartBtn").addEventListener("click", e => add(e.currentTarget));
  $("#stickyAddBtn").addEventListener("click", e => add(e.currentTarget));
  $("#buyNowBtn").addEventListener("click", () => { if (comingSoon || soldOut) return; addToCart(product.id, size, qty); location.href = checkoutUrl(); });
  const related = ALQEES_PRODUCTS.filter(p => p.id !== product.id && p.category === product.category)
    .concat(ALQEES_PRODUCTS.filter(p => p.id !== product.id && p.category !== product.category)).slice(0, 4);
  renderProducts($("#relatedProducts"), related);
});
