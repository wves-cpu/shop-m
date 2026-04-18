// // app.js

// export function renderProducts(products) {
//   const container = document.getElementById("productsGrid");
//   if (!container) return;

  
//   while (container.firstChild) {
//     container.removeChild(container.firstChild);
//   }

//   products.forEach((product) => {
    
//     const currentPrice = Math.round(product.price * 12600).toLocaleString("ru-RU");
//     const oldPrice = product.discountPercentage > 0
//       ? Math.round(product.price * 12600 / (1 - product.discountPercentage / 100)).toLocaleString("ru-RU")
//       : null;

    
//     const card = document.createElement("div");
//     card.className = "product-card";

    
//     const productImg = document.createElement("div");
//     productImg.className = "product-img";

//     const img = document.createElement("img");
//     img.src = product.thumbnail;
//     img.alt = product.title;

    
//     img.onerror = () => {
//       img.src = "https://via.placeholder.com/400x400?text=Нет+фото";
//     };

//     const actions = document.createElement("div");
//     actions.className = "product-actions";

//     const btn1 = document.createElement("button");
//     btn1.title = "Нравится";
//     btn1.textContent = "♡";

//     const btn2 = document.createElement("button");
//     btn2.title = "В избранное";
//     btn2.textContent = "☆";

//     actions.appendChild(btn1);
//     actions.appendChild(btn2);

    
//     if (product.discountPercentage > 5) {
//       const badge = document.createElement("span");
//       badge.className = "badge-new";
//       badge.textContent = "SALE";
//       productImg.appendChild(badge);
//     }

//     productImg.appendChild(img);
//     productImg.appendChild(actions);

//     // === Информация о товаре ===
//     const productInfo = document.createElement("div");
//     productInfo.className = "product-info";

//     const name = document.createElement("div");
//     name.className = "product-name";
//     name.textContent = product.title.toUpperCase();   // ← как ты просил

//     const priceRow = document.createElement("div");
//     priceRow.className = "product-price-row";

//     const priceContainer = document.createElement("div");

//     // Старая цена (если есть скидка)
//     if (oldPrice) {
//       const oldSpan = document.createElement("span");
//       oldSpan.className = "price old";
//       oldSpan.textContent = `${oldPrice} `;
//       priceContainer.appendChild(oldSpan);
//     }

//     const newSpan = document.createElement("span");
//     newSpan.className = "price new";
//     newSpan.textContent = `${currentPrice} СУМ`;
//     priceContainer.appendChild(newSpan);

//     const inlineActions = document.createElement("div");
//     inlineActions.className = "inline-actions";

//     const heart1 = document.createElement("button");
//     heart1.textContent = "♡";
//     const heart2 = document.createElement("button");
//     heart2.textContent = "☆";

//     inlineActions.appendChild(heart1);
//     inlineActions.appendChild(heart2);

//     priceRow.appendChild(priceContainer);
//     priceRow.appendChild(inlineActions);

//     productInfo.appendChild(name);
//     productInfo.appendChild(priceRow);

//     // Собираем всю карточку
//     card.appendChild(productImg);
//     card.appendChild(productInfo);

//     // Добавляем карточку в сетку
//     container.appendChild(card);
//   });
// }
/** @type {Map<number, {product: object, qty: number}>} */
const cartMap = new Map(
  JSON.parse(localStorage.getItem("cart") || "[]")
);

/** @type {Set<number>} */
const wishlistSet = new Set(
  JSON.parse(localStorage.getItem("wishlist") || "[]")
);

// ─────────────────────────────────────────────
//  УТИЛИТЫ
// ─────────────────────────────────────────────

/** Конвертация USD → UZS с форматированием */
const toUZS = (usd) =>
  Math.round(usd * 12600).toLocaleString("ru-RU");

/** Сохранить корзину в localStorage */
function saveCart() {
  localStorage.setItem("cart", JSON.stringify([...cartMap]));
}

/** Сохранить wishlist в localStorage */
function saveWishlist() {
  localStorage.setItem("wishlist", JSON.stringify([...wishlistSet]));
}

/** Общее количество товаров в корзине */
const cartTotal = () =>
  [...cartMap.values()].reduce((sum, { qty }) => sum + qty, 0);

/** Сумма заказа */
const cartSum = () =>
  [...cartMap.values()].reduce(
    (sum, { product, qty }) => sum + product.price * qty,
    0
  );

// ─────────────────────────────────────────────
//  BADGE КОРЗИНЫ
// ─────────────────────────────────────────────

function updateCartBadge() {
  const badge = document.querySelector(".cart-badge");
  if (!badge) return;
  const total = cartTotal();
  badge.textContent = total;
  badge.style.display = total > 0 ? "flex" : "none";
}

// ─────────────────────────────────────────────
//  РЕНДЕР КАРТОЧЕК ТОВАРОВ
// ─────────────────────────────────────────────

/**
 * Рендерит список товаров в сетку.
 * @param {Array} products — массив объектов товаров из dummyjson
 */
export function renderProducts(products) {
  const container = document.getElementById("productsGrid");
  if (!container) return;

  // Очищаем контейнер (без innerHTML для производительности)
  while (container.firstChild) container.removeChild(container.firstChild);

  const fragment = document.createDocumentFragment();

  products.forEach((product) => {
    const card = buildProductCard(product);
    fragment.appendChild(card);
  });

  container.appendChild(fragment);

  // Event delegation — один обработчик на весь грид
  if (!container.dataset.delegated) {
    container.dataset.delegated = "true";
    container.addEventListener("click", handleGridClick);
  }
}

/**
 * Создаёт DOM-узел карточки товара.
 * @param {object} product
 * @returns {HTMLElement}
 */
function buildProductCard(product) {
  const inWishlist = wishlistSet.has(product.id);
  const hasDiscount = product.discountPercentage > 5;

  const currentPrice = toUZS(product.price);
  const oldPrice = hasDiscount
    ? toUZS(product.price / (1 - product.discountPercentage / 100))
    : null;

  const card = document.createElement("article");
  card.className = "product-card";
  card.dataset.id = product.id;
  card.dataset.price = product.price;
  card.dataset.title = product.title;
  card.dataset.thumbnail = product.thumbnail;
  card.dataset.discount = product.discountPercentage;

  card.innerHTML = `
    <div class="product-img">
      ${hasDiscount ? `<span class="badge-new">SALE −${Math.round(product.discountPercentage)}%</span>` : ""}
      <img
        src="${product.thumbnail}"
        alt="${product.title}"
        loading="lazy"
        onerror="this.src='https://placehold.co/400x400/f0f0f0/888?text=No+photo'"
      />
      <div class="product-actions">
        <button
          class="btn-wishlist ${inWishlist ? "active" : ""}"
          title="${inWishlist ? "Убрать из избранного" : "В избранное"}"
          data-action="wishlist"
          aria-label="Добавить в избранное"
        >${inWishlist ? "♥" : "♡"}</button>
        <button
          class="btn-add-cart"
          title="В корзину"
          data-action="cart"
          aria-label="Добавить в корзину"
        >🛒</button>
      </div>
    </div>

    <div class="product-info">
      <div class="product-name">${product.title.toUpperCase()}</div>
      <div class="product-price-row">
        <div class="price-group">
          ${oldPrice ? `<span class="price old">${oldPrice} сум</span>` : ""}
          <span class="price new">${currentPrice} сум</span>
        </div>
        <div class="inline-actions">
          <button
            class="btn-wishlist-inline ${inWishlist ? "active" : ""}"
            data-action="wishlist"
            aria-label="В избранное"
          >${inWishlist ? "♥" : "♡"}</button>
          <button
            class="btn-cart-inline"
            data-action="cart"
            aria-label="В корзину"
          >🛒</button>
        </div>
      </div>
    </div>
  `;

  return card;
}

// ─────────────────────────────────────────────
//  EVENT DELEGATION — сетка товаров
// ─────────────────────────────────────────────

/**
 * Единый обработчик кликов по сетке товаров.
 * Определяет действие по data-action.
 */
function handleGridClick(e) {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;

  const card = btn.closest(".product-card");
  if (!card) return;

  const product = {
    id: +card.dataset.id,
    price: +card.dataset.price,
    title: card.dataset.title,
    thumbnail: card.dataset.thumbnail,
    discountPercentage: +card.dataset.discount,
  };

  switch (btn.dataset.action) {
    case "wishlist":
      toggleWishlist(product, card);
      break;
    case "cart":
      addToCart(product, btn);
      break;
  }
}

// ─────────────────────────────────────────────
//  WISHLIST
// ─────────────────────────────────────────────

/**
 * Переключает товар в избранном.
 * @param {object} product
 * @param {HTMLElement} card — родительская карточка для обновления кнопок
 */
function toggleWishlist(product, card) {
  const isAdded = wishlistSet.has(product.id);

  if (isAdded) {
    wishlistSet.delete(product.id);
  } else {
    wishlistSet.add(product.id);
    animateWishlist(card);
  }

  // Обновляем все кнопки wishlist в этой карточке
  card.querySelectorAll("[data-action='wishlist']").forEach((btn) => {
    btn.textContent = wishlistSet.has(product.id) ? "♥" : "♡";
    btn.classList.toggle("active", wishlistSet.has(product.id));
    btn.title = wishlistSet.has(product.id)
      ? "Убрать из избранного"
      : "В избранное";
  });

  saveWishlist();
  showToast(
    wishlistSet.has(product.id)
      ? `"${product.title}" добавлен в избранное`
      : `"${product.title}" удалён из избранного`,
    "❤️"
  );
}

/** CSS-анимация сердечка при добавлении */
function animateWishlist(card) {
  const heart = card.querySelector(".btn-wishlist");
  if (!heart) return;
  heart.classList.add("heart-pop");
  heart.addEventListener("animationend", () =>
    heart.classList.remove("heart-pop"), { once: true }
  );
}

// ─────────────────────────────────────────────
//  КОРЗИНА — добавление
// ─────────────────────────────────────────────

/**
 * Добавляет товар в корзину или увеличивает qty.
 * @param {object} product
 * @param {HTMLElement} triggerBtn — кнопка, с которой летит анимация
 */
function addToCart(product, triggerBtn) {
  if (cartMap.has(product.id)) {
    cartMap.get(product.id).qty += 1;
  } else {
    cartMap.set(product.id, { product, qty: 1 });
  }

  saveCart();
  updateCartBadge();
  animateFlyToCart(triggerBtn);
  showToast(`"${product.title}" добавлен в корзину`, "🛒");
}

/**
 * Анимация «лёта» товара в иконку корзины.
 * @param {HTMLElement} origin — элемент-источник
 */
function animateFlyToCart(origin) {
  const cartIcon = document.querySelector(".header-actions .icon-btn:last-of-type");
  if (!cartIcon || !origin) return;

  const from = origin.getBoundingClientRect();
  const to = cartIcon.getBoundingClientRect();

  const bubble = document.createElement("div");
  bubble.className = "fly-bubble";
  bubble.textContent = "🛒";
  bubble.style.cssText = `
    position: fixed;
    left: ${from.left + from.width / 2}px;
    top: ${from.top + from.height / 2}px;
    font-size: 20px;
    z-index: 9999;
    pointer-events: none;
    transition: all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94);
    transform: scale(1);
    opacity: 1;
  `;
  document.body.appendChild(bubble);

  // Запускаем после paint
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      bubble.style.left = `${to.left + to.width / 2}px`;
      bubble.style.top = `${to.top + to.height / 2}px`;
      bubble.style.transform = "scale(0.3)";
      bubble.style.opacity = "0";
    });
  });

  bubble.addEventListener("transitionend", () => bubble.remove(), { once: true });
}

// ─────────────────────────────────────────────
//  TOAST-УВЕДОМЛЕНИЯ
// ─────────────────────────────────────────────

let toastTimer = null;

/**
 * Показывает всплывающее уведомление.
 * @param {string} message
 * @param {string} icon
 */
function showToast(message, icon = "✅") {
  let toast = document.getElementById("mshop-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "mshop-toast";
    document.body.appendChild(toast);
  }

  toast.innerHTML = `<span>${icon}</span> ${message}`;
  toast.classList.add("show");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3000);
}

// ─────────────────────────────────────────────
//  МОДАЛЬНОЕ ОКНО КОРЗИНЫ
// ─────────────────────────────────────────────

/**
 * Создаёт и вставляет HTML модального окна корзины (один раз).
 */
function initCartModal() {
  if (document.getElementById("cartModal")) return;

  const modal = document.createElement("div");
  modal.id = "cartModal";
  modal.className = "modal-overlay";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Корзина");
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h2>🛒 Корзина</h2>
        <button class="modal-close" id="cartClose" aria-label="Закрыть">✕</button>
      </div>
      <div class="modal-body" id="cartItems"></div>
      <div class="modal-footer">
        <div class="cart-total-row">
          <span>Итого:</span>
          <strong id="cartTotalPrice">0 сум</strong>
        </div>
        <button class="btn-checkout" id="btnCheckout">Оформить заказ</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  // Закрытие по оверлею и крестику
  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.id === "cartClose") closeCartModal();
  });

  // Закрытие по Escape
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeCartModal();
  });

  // Event delegation внутри модалки
  document.getElementById("cartItems").addEventListener("click", handleCartModalClick);

  document.getElementById("btnCheckout").addEventListener("click", () => {
    if (cartMap.size === 0) {
      showToast("Корзина пуста!", "⚠️");
      return;
    }
    showToast("Заказ оформлен! Спасибо! 🎉", "✅");
    cartMap.clear();
    saveCart();
    updateCartBadge();
    renderCartModal();
  });
}

/**
 * Event delegation для кнопок внутри списка корзины.
 */
function handleCartModalClick(e) {
  const btn = e.target.closest("[data-cart-action]");
  if (!btn) return;

  const id = +btn.dataset.id;
  const action = btn.dataset.cartAction;

  if (!cartMap.has(id)) return;

  if (action === "remove") {
    cartMap.delete(id);
  } else if (action === "inc") {
    cartMap.get(id).qty += 1;
  } else if (action === "dec") {
    const item = cartMap.get(id);
    if (item.qty > 1) item.qty -= 1;
    else cartMap.delete(id);
  }

  saveCart();
  updateCartBadge();
  renderCartModal();
}

/**
 * Рендерит содержимое модального окна корзины.
 */
function renderCartModal() {
  const container = document.getElementById("cartItems");
  const totalEl = document.getElementById("cartTotalPrice");
  if (!container) return;

  if (cartMap.size === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🛒</div>
        <p>Корзина пуста</p>
        <span>Добавьте товары из каталога</span>
      </div>
    `;
    if (totalEl) totalEl.textContent = "0 сум";
    return;
  }

  const fragment = document.createDocumentFragment();

  cartMap.forEach(({ product, qty }) => {
    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `
      <img src="${product.thumbnail}" alt="${product.title}"
        onerror="this.src='https://placehold.co/64x64/f0f0f0/888?text=?'" />
      <div class="cart-item-info">
        <div class="cart-item-name">${product.title}</div>
        <div class="cart-item-price">${toUZS(product.price)} сум / шт.</div>
      </div>
      <div class="cart-item-controls">
        <button data-cart-action="dec" data-id="${product.id}" aria-label="Уменьшить">−</button>
        <span class="cart-item-qty">${qty}</span>
        <button data-cart-action="inc" data-id="${product.id}" aria-label="Увеличить">+</button>
      </div>
      <div class="cart-item-subtotal">${toUZS(product.price * qty)} сум</div>
      <button class="cart-item-remove" data-cart-action="remove" data-id="${product.id}" aria-label="Удалить">✕</button>
    `;
    fragment.appendChild(row);
  });

  container.innerHTML = "";
  container.appendChild(fragment);

  if (totalEl) totalEl.textContent = `${toUZS(cartSum())} сум`;
}

/** Открыть модалку корзины */
function openCartModal() {
  const modal = document.getElementById("cartModal");
  if (!modal) return;
  renderCartModal();
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}

/** Закрыть модалку корзины */
function closeCartModal() {
  const modal = document.getElementById("cartModal");
  if (!modal) return;
  modal.classList.remove("open");
  document.body.style.overflow = "";
}

// ─────────────────────────────────────────────
//  МОДАЛЬНОЕ ОКНО WISHLIST
// ─────────────────────────────────────────────

/** Хранилище полных данных товаров для wishlist-модалки */
const productsCache = new Map();

/**
 * Кэшируем продукты при рендере, чтобы показывать в wishlist.
 * @param {Array} products
 */
export function cacheProducts(products) {
  products.forEach((p) => productsCache.set(p.id, p));
}

function initWishlistModal() {
  if (document.getElementById("wishlistModal")) return;

  const modal = document.createElement("div");
  modal.id = "wishlistModal";
  modal.className = "modal-overlay";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Избранное");
  modal.innerHTML = `
    <div class="modal-box">
      <div class="modal-header">
        <h2>❤️ Избранное</h2>
        <button class="modal-close" id="wishlistClose" aria-label="Закрыть">✕</button>
      </div>
      <div class="modal-body" id="wishlistItems"></div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.id === "wishlistClose") closeWishlistModal();
  });

  document.getElementById("wishlistItems").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-wl-action]");
    if (!btn) return;
    const id = +btn.dataset.id;

    if (btn.dataset.wlAction === "remove") {
      wishlistSet.delete(id);
      saveWishlist();
      renderWishlistModal();
      // Синхронизируем кнопки на карточках
      syncWishlistButtons(id, false);
    } else if (btn.dataset.wlAction === "cart") {
      const product = productsCache.get(id);
      if (product) addToCart(product, btn);
    }
  });
}

function renderWishlistModal() {
  const container = document.getElementById("wishlistItems");
  if (!container) return;

  if (wishlistSet.size === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <div class="cart-empty-icon">🤍</div>
        <p>Избранное пусто</p>
        <span>Нажмите ♡ на товаре, чтобы добавить</span>
      </div>
    `;
    return;
  }

  const fragment = document.createDocumentFragment();

  wishlistSet.forEach((id) => {
    const p = productsCache.get(id);
    if (!p) return;

    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `
      <img src="${p.thumbnail}" alt="${p.title}"
        onerror="this.src='https://placehold.co/64x64/f0f0f0/888?text=?'" />
      <div class="cart-item-info">
        <div class="cart-item-name">${p.title}</div>
        <div class="cart-item-price">${toUZS(p.price)} сум</div>
      </div>
      <button class="btn-wl-cart" data-wl-action="cart" data-id="${id}">🛒 В корзину</button>
      <button class="cart-item-remove" data-wl-action="remove" data-id="${id}" aria-label="Убрать">✕</button>
    `;
    fragment.appendChild(row);
  });

  container.innerHTML = "";
  container.appendChild(fragment);
}

/** Обновляет кнопки wishlist на карточках после удаления из избранного */
function syncWishlistButtons(productId, isActive) {
  const card = document.querySelector(`.product-card[data-id="${productId}"]`);
  if (!card) return;
  card.querySelectorAll("[data-action='wishlist']").forEach((btn) => {
    btn.textContent = isActive ? "♥" : "♡";
    btn.classList.toggle("active", isActive);
  });
}

function openWishlistModal() {
  const modal = document.getElementById("wishlistModal");
  if (!modal) return;
  renderWishlistModal();
  modal.classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeWishlistModal() {
  const modal = document.getElementById("wishlistModal");
  if (!modal) return;
  modal.classList.remove("open");
  document.body.style.overflow = "";
}

// ─────────────────────────────────────────────
//  HERO СЛАЙДЕР
// ─────────────────────────────────────────────

/**
 * Инициализирует слайдер.
 * Слайды уже в HTML — просто навешиваем логику.
 */
function initSlider() {
  const slides = document.getElementById("slides");
  const dots = document.querySelectorAll(".dot");
  const total = document.querySelectorAll(".slide").length;
  let current = 0;
  let autoTimer;

  function goTo(n) {
    current = ((n % total) + total) % total;
    slides.style.transform = `translateX(-${current * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle("active", i === current));
  }

  function startAuto() {
    autoTimer = setInterval(() => goTo(current + 1), 5000);
  }
  function stopAuto() {
    clearInterval(autoTimer);
  }

  document.getElementById("prevBtn")?.addEventListener("click", () => {
    stopAuto(); goTo(current - 1); startAuto();
  });
  document.getElementById("nextBtn")?.addEventListener("click", () => {
    stopAuto(); goTo(current + 1); startAuto();
  });

  dots.forEach((d) =>
    d.addEventListener("click", () => {
      stopAuto(); goTo(+d.dataset.i); startAuto();
    })
  );

  // Touch-свайп
  let startX = 0;
  slides.addEventListener("touchstart", (e) => (startX = e.touches[0].clientX), { passive: true });
  slides.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) { stopAuto(); goTo(current + (dx < 0 ? 1 : -1)); startAuto(); }
  });

  startAuto();
}

// ─────────────────────────────────────────────
//  НАВИГАЦИЯ — мобильное меню
// ─────────────────────────────────────────────

function initMobileNav() {
  const hamburger = document.getElementById("hamburger");
  const nav = document.querySelector("nav");
  if (!hamburger || !nav) return;

  hamburger.addEventListener("click", () => {
    nav.classList.toggle("active");
    hamburger.textContent = nav.classList.contains("active") ? "✕" : "☰";
  });

  // Закрыть при клике вне меню
  document.addEventListener("click", (e) => {
    if (!nav.contains(e.target) && e.target !== hamburger) {
      nav.classList.remove("active");
      hamburger.textContent = "☰";
    }
  });
}

// ─────────────────────────────────────────────
//  ИКОНКИ В ШАПКЕ — корзина и избранное
// ─────────────────────────────────────────────

function initHeaderActions() {
  const actions = document.querySelector(".header-actions");
  if (!actions) return;

  // Иконки — cart (последняя .icon-btn) и star (вторая .icon-btn)
  const iconBtns = actions.querySelectorAll(".icon-btn");

  // Корзина — последняя иконка-кнопка (bag icon)
  if (iconBtns.length >= 1) {
    iconBtns[iconBtns.length - 1].addEventListener("click", openCartModal);
    iconBtns[iconBtns.length - 1].style.cursor = "pointer";
  }

  // Звёздочка/избранное — первая icon-btn (star icon)
  if (iconBtns.length >= 2) {
    iconBtns[0].addEventListener("click", openWishlistModal);
    iconBtns[0].style.cursor = "pointer";
  }
}

// ─────────────────────────────────────────────
//  ИНИЦИАЛИЗАЦИЯ
// ─────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
  initSlider();
  initMobileNav();
  initCartModal();
  initWishlistModal();
  initHeaderActions();
  updateCartBadge();
});
