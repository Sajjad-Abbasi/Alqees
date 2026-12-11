const elements = document.querySelectorAll('.fade-in');

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('show');
    }else{
      entry.target.classList.remove('show');
    }
  });
}, {});

elements.forEach(el => observer.observe(el));

const products = document.querySelector(".products");

// Alqees - Local products (no DummyJSON, works offline)
const LOCAL_PRODUCTS = [
  { id: 1, title: "Men's Cotton Kurta - White", price: 2499, thumbnail: "assests/images/men.webp" },
  { id: 2, title: "Men's Printed T-Shirt - Black", price: 1299, thumbnail: "assests/images/tshirt.webp" },
  { id: 3, title: "Women's Lawn Suit - 3 Piece", price: 3999, thumbnail: "assests/images/women.webp" },
  { id: 4, title: "Women's Embroidered Kurti", price: 2799, thumbnail: "assests/images/clothing.webp" },
  { id: 5, title: "Men's Slim Fit Jeans", price: 2999, thumbnail: "assests/images/clothing.webp" },
  { id: 6, title: "Men's Cotton Trouser", price: 1999, thumbnail: "assests/images/men.webp" },
  { id: 7, title: "Women's Palazzo Pant", price: 1799, thumbnail: "assests/images/women.webp" },
  { id: 8, title: "Men's Running Shoes", price: 4499, thumbnail: "assests/images/footwear.webp" },
  { id: 9, title: "Women's Flat Sandals", price: 1599, thumbnail: "assests/images/footwear.webp" },
  { id: 10, title: "Men's Leather Wallet", price: 999, thumbnail: "assests/images/accessiories.webp" },
  { id: 11, title: "Women's Hand Bag", price: 2499, thumbnail: "assests/images/accessiories.webp" },
  { id: 12, title: "Unisex Hoodie - Winter", price: 2999, thumbnail: "assests/images/loveit.jpg" }
];

if (products) {
  LOCAL_PRODUCTS.forEach(product => {
    products.innerHTML += `
        <div class="card" data-id="${product.id}">
        <img src="${product.thumbnail}" width="150">
        <h3>${product.title}</h3>
        <p>Price: Rs. ${product.price.toLocaleString()}</p>
      </div>
    `;
  });
  document.querySelectorAll(".card").forEach(card => {
    card.addEventListener("click", () => {
      const id = card.dataset.id;
      const selected = LOCAL_PRODUCTS.find(item => String(item.id) === String(id));
      if (selected) localStorage.setItem("alqeesSelectedProduct", JSON.stringify(selected));
      window.location.href = `pages/Product/Product.html?id=${id}`;
    });
  });
}

const showProduct = document.getElementById("showProduct");
showProduct.addEventListener("click", () => {
  window.location.href = "pages/Shop/Shop.html";
})

document.getElementById('shopBtn').addEventListener('click', () => {
  window.location.href = "pages/Shop/Shop.html";
});

const slider = document.querySelector('.slider');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');

prevBtn.addEventListener('click', () => {
  slider.scrollBy({ left: -300, behavior: 'smooth' });
});

nextBtn.addEventListener('click', () => {
  slider.scrollBy({ left: 300, behavior: 'smooth' });
});

const subscribeBtn = document.getElementById('subscribeBtn');
const input = document.getElementById('email');

subscribeBtn.addEventListener('click', () => {
  input.value = '';
  const toast = document.querySelector('.toast');
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
});

//Page load and cart number rendering
document.addEventListener("DOMContentLoaded", () => {

  updateCartCount();

});
window.addEventListener("storage", () => {

  updateCartCount();

});
function updateCartCount(){

  const cartNum = document.querySelector(".cartNum");
  const cart =
  JSON.parse(localStorage.getItem("cart")) || [];

  cartNum.textContent =
  cart.length;

}

// Robust delegated handler for cart icon and profile dropdown navigation
document.addEventListener('click', (e) => {
  // Cart icon (anchor with class 'cart-link') -> dashboard checkout
  const cartAnchor = e.target.closest && e.target.closest('.cart-link');
  if (cartAnchor) {

      e.preventDefault();

      localStorage.setItem(
          "openDashboardSection",
          "addresses"
      );

      window.location.href =
      "pages/dashboard/dashboard.html";

      return;
  }

  // Profile dropdown links with hashes -> dashboard with that hash
  const dropdownLink = e.target.closest('.dropdown-items a');

  if(dropdownLink){

    const href = dropdownLink.getAttribute('href') || "";

    if(href.startsWith("#")){
      e.preventDefault();


      const section =
      href.replace("#","");


      localStorage.setItem("openDashboardSection", section);

      window.location.href =
      "pages/dashboard/dashboard.html";

    }

  }
});
