/*
  ALQEES central store settings and product data.
  IMPORTANT: Every product below is SAMPLE data. Replace names, photos,
  prices, fabric details and stock with real products before launch.
  Edit this one file to update products across Home, Shop, Product,
  Search, Cart, Checkout, Dashboard and Admin pages.

  HOW TO ADD ONE REAL PRODUCT LATER:
  1. Put its photos in assests/images/ (keep this exact folder spelling).
  2. Copy one product block below, paste it before the closing ];
  3. Give it a new id number and code, then change name, category
     (winter or summer), price, oldPrice, fabric,
     pieces, description, stock and image file names.
  4. Add a comma after the previous product block.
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
  // Customer confirmation email (EmailJS free tier). Leave empty to
  // disable. See docs/EMAIL-SETUP.md for how to fill these three values.
  emailjs: { publicKey: "", serviceId: "", templateId: "" },
  businessEmail: "",
  instagramUrl: "",
  facebookUrl: "",
  tiktokUrl: "",
  // Delivery settings are not decided yet. null = shown as "to be confirmed".
  deliveryCharge: null,        // Example: 250
  freeDeliveryThreshold: null, // Example: 5000
  deliveryTime: "",            // Example: "3-5 working days"
  exchangePolicy: "",          // Add the final policy text here.
  returnPolicy: ""             // Add the final policy text here.
};

const ALQEES_SIZES = ["Unstitched", "S", "M", "L"];

/*
  SIZE PRICING (sample stitching charges - edit these numbers any time):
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

const ALQEES_PRODUCTS = [
  {id:1,code:"AQ-01",name:"AQ-01 | 3 PC Lawn",category:"summer",price:5499,oldPrice:7990,rating:4.8,stock:10,
   fabric:"Sample fabric details to be replaced.",pieces:"3 piece (sample)",
   description:"Sample product description. Replace with the real fabric, shirt, dupatta and trouser details before launch.",
   images:["women-480.webp","clothing-480.webp","loveit-480.webp"]},
  {id:2,code:"AQ-02",name:"AQ-02 | 3 PC Karandi",category:"winter",price:6999,oldPrice:9990,rating:4.9,stock:10,
   fabric:"Sample fabric details to be replaced.",pieces:"3 piece (sample)",
   description:"Sample product description. Replace with the real fabric, shirt, dupatta and trouser details before launch.",
   images:["clothing-480.webp","women-480.webp","loveit-480.webp"]},
  {id:3,code:"AQ-03",name:"AQ-03 | Embroidered Kurti",category:"summer",price:2799,oldPrice:3999,rating:4.7,stock:10,
   fabric:"Sample fabric details to be replaced.",pieces:"1 piece (sample)",
   description:"Sample product description. Replace with the real fabric and stitching details before launch.",
   images:["loveit-480.webp","women-480.webp","clothing-480.webp"]},
  {id:4,code:"AQ-04",name:"AQ-04 | Luxury Lawn",category:"summer",price:7499,oldPrice:10990,rating:4.9,stock:10,
   fabric:"Sample fabric details to be replaced.",pieces:"3 piece (sample)",
   description:"Sample product description. Replace with the real fabric, shirt, dupatta and trouser details before launch.",
   images:["women-480.webp","loveit-480.webp","clothing-480.webp"]},
  {id:5,code:"AQ-05",name:"AQ-05 | 2 Piece Suit",category:"winter",price:3499,oldPrice:4990,rating:4.6,stock:10,
   fabric:"Sample fabric details to be replaced.",pieces:"2 piece (sample)",
   description:"Sample product description. Replace with the real fabric and stitching details before launch.",
   images:["clothing-480.webp","loveit-480.webp","women-480.webp"]},
  {id:6,code:"AQ-06",name:"AQ-06 | Khaddar Suit",category:"winter",price:5999,oldPrice:8490,rating:4.8,stock:10,
   fabric:"Sample fabric details to be replaced.",pieces:"3 piece (sample)",
   description:"Sample product description. Replace with the real fabric, shirt, dupatta and trouser details before launch.",
   images:["loveit-480.webp","clothing-480.webp","women-480.webp"]},
  {id:7,code:"AQ-07",name:"AQ-07 | 3 PC Lawn Suit",category:"summer",price:4999,oldPrice:6990,rating:4.7,stock:10,
   fabric:"Sample fabric details to be replaced.",pieces:"3 piece (sample)",
   description:"Sample product description. Replace with the real fabric, shirt, dupatta and trouser details before launch.",
   images:["clothing-480.webp","women-480.webp","loveit-480.webp"]},
  {id:8,code:"AQ-08",name:"AQ-08 | Embroidered Suit",category:"winter",price:8999,oldPrice:12990,rating:5.0,stock:10,
   fabric:"Sample fabric details to be replaced.",pieces:"3 piece (sample)",
   description:"Sample product description. Replace with the real fabric, work and stitching details before launch.",
   images:["women-480.webp","clothing-480.webp","loveit-480.webp"]}
];
