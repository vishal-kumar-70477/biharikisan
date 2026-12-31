// Handle cached failures as well as lazy and dynamically inserted photos.
(() => {
  const selector = '.listing-emoji img, .product-mini-img img, .card-image-wrap img, .crop-photo img, .buyer-thumbnail, .bk-cart-item__img, #itemImage';
  function fallback(image) {
    if (!image.matches?.(selector)) return;
    const message = document.createElement('span');
    message.textContent = 'No photo';
    image.replaceWith(message);
  }
  document.addEventListener('error', event => fallback(event.target), true);
  document.querySelectorAll(selector).forEach(image => {
    if (image.hasAttribute("src") && image.complete && !image.naturalWidth) fallback(image);
  });
})();
