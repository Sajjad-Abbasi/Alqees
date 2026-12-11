// Alqees - Local products (no DummyJSON, works offline)
// Replace titles, prices and images with your own products later.

const LOCAL_PRODUCTS = [
  { id: 1, title: "Men's Cotton Kurta - White", category: "tops", categoryLabel: "Men Kurta", price: 2499, rating: 4.8, size: "M", color: "white", thumbnail: "../../assests/images/men.webp" },
  { id: 2, title: "Men's Printed T-Shirt - Black", category: "tops", categoryLabel: "Men T-Shirt", price: 1299, rating: 4.6, size: "L", color: "black", thumbnail: "../../assests/images/tshirt.webp" },
  { id: 3, title: "Women's Lawn Suit - 3 Piece", category: "tops", categoryLabel: "Women Lawn", price: 3999, rating: 4.9, size: "M", color: "green", thumbnail: "../../assests/images/women.webp" },
  { id: 4, title: "Women's Embroidered Kurti", category: "tops", categoryLabel: "Women Kurti", price: 2799, rating: 4.7, size: "S", color: "red", thumbnail: "../../assests/images/clothing.webp" },
  { id: 5, title: "Men's Slim Fit Jeans", category: "bottoms", categoryLabel: "Men Jeans", price: 2999, rating: 4.5, size: "L", color: "black", thumbnail: "../../assests/images/clothing.webp" },
  { id: 6, title: "Men's Cotton Trouser", category: "bottoms", categoryLabel: "Men Trouser", price: 1999, rating: 4.4, size: "M", color: "black", thumbnail: "../../assests/images/men.webp" },
  { id: 7, title: "Women's Palazzo Pant", category: "bottoms", categoryLabel: "Women Bottom", price: 1799, rating: 4.3, size: "M", color: "white", thumbnail: "../../assests/images/women.webp" },
  { id: 8, title: "Men's Running Shoes", category: "footwear", categoryLabel: "Men Shoes", price: 4499, rating: 4.8, size: "L", color: "white", thumbnail: "../../assests/images/footwear.webp" },
  { id: 9, title: "Women's Flat Sandals", category: "footwear", categoryLabel: "Women Sandals", price: 1599, rating: 4.2, size: "M", color: "red", thumbnail: "../../assests/images/footwear.webp" },
  { id: 10, title: "Men's Leather Wallet", category: "accessories", categoryLabel: "Wallet", price: 999, rating: 4.6, size: "M", color: "black", thumbnail: "../../assests/images/accessiories.webp" },
  { id: 11, title: "Women's Hand Bag", category: "accessories", categoryLabel: "Women Bag", price: 2499, rating: 4.7, size: "M", color: "red", thumbnail: "../../assests/images/accessiories.webp" },
  { id: 12, title: "Unisex Hoodie - Winter", category: "tops", categoryLabel: "Hoodie", price: 2999, rating: 4.9, size: "XL", color: "black", thumbnail: "../../assests/images/loveit.jpg" }
];

const container = document.querySelector(".products-grid");
const slider = document.getElementById("countSlider");
const countDisplay = document.getElementById("count-value");
const categoryBoxes = document.querySelectorAll('input[name="option"]');
const sizeButtons = document.querySelectorAll(".size-btn");
const colorButtons = document.querySelectorAll(".color-btn");
const rating4 = document.getElementById("r4");
const rating3 = document.getElementById("r3");

let defaultProducts = LOCAL_PRODUCTS;
let allProducts = LOCAL_PRODUCTS;
let selectedCategory = "all";
let selectedSize = null;
let selectedColor = null;
let selectedRating = 0;
let selectedPrice = 5000;

document.addEventListener("DOMContentLoaded", () => {
  if (slider && countDisplay) {
    slider.min = "0";
    slider.max = "5000";
    slider.value = "5000";
    countDisplay.textContent = "Rs. 5000";
  }
  loadDefaultProducts();
  updateCartCount();
});

window.addEventListener("storage", () => { updateCartCount(); });

function updateCartCount() {
  const cartNum = document.querySelector(".cartNum");
  if (!cartNum) return;
  const cart = JSON.parse(localStorage.getItem("cart")) || [];
  cartNum.textContent = cart.length;
}

function loadDefaultProducts() {
  defaultProducts = LOCAL_PRODUCTS;
  allProducts = LOCAL_PRODUCTS;
  renderProducts(allProducts);
}

if (slider && countDisplay) {
  slider.addEventListener("input", () => {
    selectedPrice = Number(slider.value);
    countDisplay.textContent = "Rs. " + slider.value;
    applyFilters();
  });
}

categoryBoxes.forEach(box => {
  box.addEventListener("change", () => { handleCategory(box.value); });
});

function handleCategory(category) {
  selectedCategory = category;
  if (category === "all") {
    allProducts = defaultProducts;
  } else {
    allProducts = defaultProducts.filter(product => product.category === category);
  }
  applyFilters();
}

sizeButtons.forEach(button => {
  button.addEventListener("click", () => {
    sizeButtons.forEach(btn => { btn.classList.remove("active"); });
    button.classList.add("active");
    selectedSize = button.dataset.style;
    applyFilters();
  });
});

colorButtons.forEach(button => {
  button.addEventListener("click", () => {
    colorButtons.forEach(btn => { btn.classList.remove("active"); });
    button.classList.add("active");
    selectedColor = button.dataset.style;
    applyFilters();
  });
});

function updateRating() {
  selectedRating = Math.max(
    rating4 && rating4.checked ? 4 : 0,
    rating3 && rating3.checked ? 3 : 0
  );
  applyFilters();
}

if (rating4) rating4.addEventListener("change", updateRating);
if (rating3) rating3.addEventListener("change", updateRating);

function applyFilters() {
  const filteredProducts = allProducts.filter(product => {
    const matchPrice = product.price <= selectedPrice;
    const matchRating = product.rating >= selectedRating;
    const matchSize = selectedSize ? product.size === selectedSize : true;
    const matchColor = selectedColor ? product.color === selectedColor : true;
    return matchPrice && matchRating && matchSize && matchColor;
  });
  renderProducts(filteredProducts);
}

function isInWishlist(id) {
  const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
  return wishlist.some(item => item.id === id);
}

function renderProducts(products) {
  if (!container) return;
  container.innerHTML = "";
  if (products.length === 0) {
    container.innerHTML = "<h2>No Products Found</h2>";
    return;
  }
  products.forEach(product => {
    const card = document.createElement("div");
    card.classList.add("product-card");
    card.innerHTML = `
      <div class="card-hero">
        <span class="material-symbols-outlined favorite-icon">favorite</span>
      </div>
      <div class="card-content">
        <img src="${product.thumbnail}" alt="${product.title}">
      </div>
      <div class="card-info">
        <div class="prod-cat">${product.categoryLabel || product.category}</div>
        <div class="prod-name">${product.title}</div>
        <div class="prod-rating">⭐ ${product.rating}</div>
        <div class="prod-price-low">
          <div class="prod-price">Rs. ${product.price.toLocaleString()}</div>
          <button class="add-cart-btn">
            <span class="material-symbols-outlined">local_mall</span>
          </button>
        </div>
      </div>
    `;
    card.addEventListener("click", () => {
      localStorage.setItem("alqeesSelectedProduct", JSON.stringify(product));
      window.location.href = `../Product/Product.html?id=${product.id}`;
    });
    const favoriteIcon = card.querySelector(".favorite-icon");
    favoriteIcon.classList.toggle("active", isInWishlist(product.id));
    favoriteIcon.addEventListener("click", (e) => {
      e.stopPropagation();
      const wishlist = JSON.parse(localStorage.getItem("wishlist")) || [];
      const idx = wishlist.findIndex(item => item.id === product.id);
      if (idx === -1) {
        wishlist.push(product);
        favoriteIcon.classList.add("active");
      } else {
        wishlist.splice(idx, 1);
        favoriteIcon.classList.remove("active");
      }
      localStorage.setItem("wishlist", JSON.stringify(wishlist));
    });
    container.appendChild(card);
  });
}

document.addEventListener('click', (e) => {
  const cartTrigger = e.target.closest && e.target.closest('.Cart, .cart-link');
  if (cartTrigger) {
    e.preventDefault();
    localStorage.setItem('openDashboardSection', 'addresses');
    window.location.href = '../dashboard/dashboard.html';
    return;
  }
  const dropdownLink = e.target.closest && e.target.closest('.dropdown-items a');
  if (dropdownLink) {
    const href = dropdownLink.getAttribute('href') || '';
    if (href.startsWith('#')) {
      e.preventDefault();
      const section = href.replace('#', '');
      localStorage.setItem('openDashboardSection', section);
      window.location.href = '../dashboard/dashboard.html';
    }
  }
});
