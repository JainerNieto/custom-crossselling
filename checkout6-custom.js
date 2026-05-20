
let isFetchingCrossSelling = false;
let currentCartFirstProductId = null;


$(document).ready(function () {
  $(window).on('orderFormUpdated.vtex', function (evt, orderForm) {
    initCrossSelling(orderForm);
  });
});

function initCrossSelling(orderForm) {
  
  if (!orderForm || !orderForm.items || orderForm.items.length === 0) {
    $('.custom-crossselling-container').remove();
    isFetchingCrossSelling = false;
    currentCartFirstProductId = null;
    return;
  }

  const firstItem = orderForm.items[0];
  const productId = firstItem.productId;

  
  if (currentCartFirstProductId !== productId) {
    $('.custom-crossselling-container').remove();
    isFetchingCrossSelling = false;
    currentCartFirstProductId = productId;
  }

  /
  if (isFetchingCrossSelling || $('.custom-crossselling-container').length > 0) {
    return;
  }

  
  isFetchingCrossSelling = true;

  
  const url = `/api/catalog_system/pub/products/crossselling/whosawalsosaw/${productId}`;

  fetch(url)
    .then(response => response.json())
    .then(products => {
      if (!products || products.length === 0) {
        isFetchingCrossSelling = false;
        return;
      }

      if ($('.custom-crossselling-container').length > 0) return;

      
      const recommendedProduct = products[0];
      renderCrossSellingCard(recommendedProduct);
    })
    .catch(err => {
      console.error("Error cargando Cross-selling:", err);
      isFetchingCrossSelling = false;
    });
}

function renderCrossSellingCard(product) {
  const item = product.items[0]; 
  const productName = product.productName;
  const productUrl = product.link;
  const imageUrl = item.images[0]?.imageUrl;
  const skuId = item.itemId;

  const activeSellerId = item.sellers?.[0]?.sellerId || '1';

  const commertialOffer = item.sellers[0]?.commertialOffer;
  const price = commertialOffer?.Price;
  const listPrice = commertialOffer?.ListPrice;

  if (!price) {
    isFetchingCrossSelling = false;
    return;
  }

  const formattedPrice = window.vtex?.checkout?.utils?.formatCurrency ? 
    window.vtex.checkout.utils.formatCurrency(price * 100) : `$${price.toFixed(0)}`;
    
  const formattedListPrice = listPrice && listPrice > price ? 
    (window.vtex?.checkout?.utils?.formatCurrency ? window.vtex.checkout.utils.formatCurrency(listPrice * 100) : `$${listPrice.toFixed(0)}`) : null;

  // Estructura HTML - Pasamos el seller dinámico como segundo argumento en el onclick
  const htmlTemplate = `
    <div class="custom-crossselling-container">
      <h3 class="crossselling-title">Recomendado para tí</h3>
      <div class="crossselling-card">
        <a href="${productUrl}" class="crossselling-link">
          <img src="${imageUrl}" alt="${productName}" class="crossselling-img" />
          <p class="crossselling-name">${productName}</p>
        </a>
        <div class="crossselling-prices">
          <span class="crossselling-price">${formattedPrice}</span>
          ${formattedListPrice ? `<span class="crossselling-list-price">${formattedListPrice}</span>` : ''}
        </div>
        <button class="crossselling-btn" onclick="addCrossSellingItem('${skuId}', '${activeSellerId}')">Agregar producto</button>
      </div>
    </div>
  `;

  $('.cart-links-bottom').before(htmlTemplate);
}

window.addCrossSellingItem = function(skuId, sellerId) {
  const itemToAdd = [{
    id: skuId,
    quantity: 1,
    seller: sellerId 
  }];

  vtexjs.checkout.addToCart(itemToAdd)
    .done(function() {
      
      $('.custom-crossselling-container').remove();
      isFetchingCrossSelling = false;
    })
    .fail(function() {
      alert('No se pudo agregar el producto recomendado. Inténtalo de nuevo.');
      isFetchingCrossSelling = false;
    });
};