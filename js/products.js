/*
  ALQEES central store settings and product data.
  The catalog is intentionally EMPTY while the first real collection
  is prepared. There are no sample products. The store shows an
  elegant "First Collection Coming Soon" empty state until real
  products are added here. Edit this one file to update products
  across Home, Shop, Product, Search, Cart, Checkout, Dashboard
  and Admin pages.

  HOW TO ADD ONE REAL PRODUCT LATER:
  1. Put its photos in assests/images/ (keep this exact folder spelling).
     Each photo needs -480.webp, -800.webp and -1200.webp versions;
     list only the -480.webp name in "images" below.
  2. Add one product object inside ALQEES_PRODUCTS, following the
     commented example at the bottom of this file.
  3. Give it a new id number and code, then set name, category
     (winter or summer), price (unstitched), oldPrice (0 if none),
     fabric, pieces, description, stock and image file names.
     Add "rating" only when it is a real rating.
  4. Put a comma between product objects.
  The store is designed for a small starting catalog of about 8-12
  products and still looks complete with fewer.
*/
const ALQEES_CONFIG = {
  storeName: "ALQEES",
  // COMING SOON GUARD (one-line launch switch):
  // "coming-soon" = orders closed, "Coming Soon" shown, placeholder
  // WhatsApp number hidden. At real launch change this ONE line to
  // launchMode: "live", after real products + real WhatsApp number
  // + delivery/exchange settings are in.
  launchMode: "coming-soon",
  // Fill these only with real, public business details. Empty means hidden.
  // Placeholder number shown in the top bar for now.
  // Replace with real WhatsApp number before launch (format: 923001234567).
  whatsappNumber: "0300 0000000",
  // Customer confirmation email (EmailJS free tier), live since
  // 2026-12-26 via the business Gmail alqees.store@gmail.com.
  // Public key only here - never put the EmailJS private key in code.
  // See docs/EMAIL-SETUP.md. Test email pending at launch test order
  // (guard on + empty catalog, so no order email can send yet).
  emailjs: { publicKey: "bBul1IHZFxr3pGNmu", serviceId: "service_zua35f5", templateId: "template_ag01adp" },
  businessEmail: "alqees.store@gmail.com",
  instagramUrl: "",
  facebookUrl: "",
  tiktokUrl: "",
  // Delivery settings are not decided yet. null = shown as "to be confirmed".
  deliveryCharge: null,        // Example: 250
  freeDeliveryThreshold: null, // Example: 5000
  deliveryTime: "",            // Example: "3-5 working days"
  exchangePolicy: "No returns and no refunds. Exchange is available only if your item arrives damaged or defective, within 7 days of delivery, for the same dress. Please contact us within 7 days with your order ID and clear photos of the damage. The item must be unused, with its tags and original packaging. Exchange is not available for size, colour or change of mind. Please check the Size Guide before ordering.",
  returnPolicy: ""             // No returns/refunds: covered in exchangePolicy above.
};

const ALQEES_SIZES = ["Unstitched", "S", "M", "L"];

/*
  SIZE PRICING (stitching charges - edit these numbers any time):
  Product "price" is the UNSTITCHED price.
  When a customer selects S, M or L, this stitching charge is added
  and the price changes instantly on the product page, before Add to Cart.
  S, M and L all have the SAME stitched price.
  Example: Unstitched Rs. 5,499 -> S Rs. 6,999, M Rs. 6,999, L Rs. 6,999.
*/
const ALQEES_SIZE_PRICE_ADD = {
  "Unstitched": 0,
  "S": 1500,
  "M": 1500,
  "L": 1500
};

/* Real products go here. Empty until the first collection is ready.
   Example shape (comment only, not a live product):
   {id:101, code:"AQ-101", name:"Real product name", category:"winter",
    price:0, oldPrice:0, stock:0,
    fabric:"Real fabric details.", pieces:"3 piece",
    description:"Real product description.",
    images:["your-photo-480.webp"]}
*/
const ALQEES_PRODUCTS = [];
