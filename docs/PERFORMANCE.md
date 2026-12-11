# ALQEES Performance Rules

The store is built to open fast and use little RAM, even on low-end phones and slow internet.

## What is already optimized
- No heavy framework. Plain HTML, CSS and JavaScript only.
- Small shared CSS/JS files, loaded with `defer` so they do not block the page.
- Sample images are resized WebP files: 480px for product cards, 800px for normal hero/product views, and 1200px HD versions for large/high-DPI screens and zoom. The browser downloads only the size it needs, so images stay sharp without wasting RAM or data.
- Images below the first screen use lazy loading and async decoding.
- The first hero image is prioritized; other hero slides load later.
- Hero autoplay pauses when the tab is hidden, when reduced motion is on, or when Data Saver is on.
- No backdrop blur or heavy animation effects.
- Old checkout URLs are tiny instant redirects with no CSS or fonts.
- Fewer font weights are loaded.

## Rules for every new real product photo
1. Never upload a camera-original photo directly.
2. Start from a clear original of at least 1600 x 2133px if possible.
3. Export three WebP sizes: 480px for cards, 800px for product pages, and 1200px for HD zoom. Use quality about 80.
4. Keep each card image under about 60 KB and each HD image under about 180 KB.
5. Use portrait photos close to a 3:4 ratio for product cards.
6. Add one product at a time in `js/products.js` and test on a phone before adding the next.

## Keep it fast as the store grows
- Start with 8-12 products. Add products slowly.
- Do not add heavy sliders, popups, chat widgets, or tracking scripts without checking speed first.
- Test on a real low-end phone and slow mobile data, not only on a laptop.
- If a page feels slow, check image size first. Images are almost always the main cause.
