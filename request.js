// // request.js
// import { renderProducts } from "./app.js";

// export async function getProducts() {
//   try {
//     const response = await fetch("https://dummyjson.com/products?limit=12");

//     if (!response.ok) {
//       throw new Error("Ошибка при загрузке товаров");
//     }

//     const data = await response.json();
//     console.log(data); // для проверки

//     renderProducts(data.products);

//   } catch (error) {
//     console.error("Ошибка:", error);

//     const container = document.getElementById("productsGrid");
//     if (container) {
//       container.innerHTML = `
//         <p style="grid-column: 1 / -1; text-align: center; color: #e8192c; padding: 60px;">
//           Не удалось загрузить товары. Попробуйте обновить страницу.
//         </p>`;
//     }
//   }
// }

import { renderProducts, cacheProducts } from "./app.js";

// ─────────────────────────────────────────────
//  КОНФИГУРАЦИЯ
// ─────────────────────────────────────────────

const API_BASE = "https://dummyjson.com";
const PRODUCTS_LIMIT = 12;

// ─────────────────────────────────────────────
//  ЗАГРУЗКА ТОВАРОВ
// ─────────────────────────────────────────────

/**
 * Загружает товары из API и рендерит карточки.
 * Вызывается из index.html при DOMContentLoaded.
 */
export async function getProducts() {
  const container = document.getElementById("productsGrid");

  // Скелетон-лоадер
  if (container) showSkeletons(container, PRODUCTS_LIMIT);

  try {
    const res = await fetch(`${API_BASE}/products?limit=${PRODUCTS_LIMIT}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const { products } = await res.json();

    cacheProducts(products); // Кэшируем для wishlist
    renderProducts(products);

  } catch (err) {
    console.error("[Mshop] Ошибка загрузки товаров:", err);

    if (container) {
      container.innerHTML = `
        <div style="
          grid-column: 1 / -1;
          text-align: center;
          padding: 60px 20px;
          color: #e8192c;
        ">
          <div style="font-size: 48px; margin-bottom: 16px;">😕</div>
          <p style="font-size: 16px; font-weight: 700;">
            Не удалось загрузить товары
          </p>
          <p style="font-size: 13px; color: #888; margin: 8px 0 20px;">
            Проверьте подключение к интернету и попробуйте снова
          </p>
          <button
            onclick="location.reload()"
            style="
              background: #e8192c; color: #fff;
              border: none; padding: 10px 24px;
              border-radius: 4px; cursor: pointer;
              font-size: 14px; font-weight: 700;
            "
          >Обновить страницу</button>
        </div>
      `;
    }
  }
}

// ─────────────────────────────────────────────
//  СКЕЛЕТОН-ЛОАДЕР
// ─────────────────────────────────────────────

/**
 * Вставляет placeholder-карточки во время загрузки.
 * @param {HTMLElement} container
 * @param {number} count
 */
function showSkeletons(container, count) {
  container.innerHTML = Array.from({ length: count }, () => `
    <div class="skeleton-card">
      <div class="skeleton skeleton-img"></div>
      <div class="skeleton skeleton-title"></div>
      <div class="skeleton skeleton-price"></div>
    </div>
  `).join("");
}

// ─────────────────────────────────────────────
//  ЗАГРУЗКА КОНТЕНТА ИЗ API — динамические секции
// ─────────────────────────────────────────────

/**
 * Загружает категории из API и обновляет секцию Category Cards.
 * Использует dummyjson /products/categories.
 */
export async function loadCategories() {
  try {
    const res = await fetch(`${API_BASE}/products/categories`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const categories = await res.json();

    // Обновляем dropdowns в nav
    updateNavDropdowns(categories);

  } catch (err) {
    console.warn("[Mshop] Не удалось загрузить категории:", err);
    // Fallback — оставляем статичный контент
  }
}

/**
 * Обновляет выпадающее меню «Бренды» реальными категориями из API.
 * @param {Array<{slug, name, url}>} categories
 */
function updateNavDropdowns(categories) {
  // Находим dropdown «Бренды»
  const brandNav = [...document.querySelectorAll(".nav-item")].find(
    (item) => item.querySelector("span")?.textContent.includes("Бренды")
  );
  if (!brandNav) return;

  const dropdown = brandNav.querySelector(".dropdown");
  if (!dropdown) return;

  // Берём первые 5 категорий как «бренды»
  const slice = categories.slice(0, 5);
  dropdown.innerHTML = slice
    .map(
      (cat) =>
        `<a href="#" data-category="${cat.slug}">${capitalize(cat.name)}</a>`
    )
    .join("");

  // При клике загружаем товары этой категории
  dropdown.addEventListener("click", async (e) => {
    const link = e.target.closest("a[data-category]");
    if (!link) return;
    e.preventDefault();

    const slug = link.dataset.category;
    await loadProductsByCategory(slug);
  });
}

/**
 * Загружает товары выбранной категории.
 * @param {string} categorySlug
 */
async function loadProductsByCategory(categorySlug) {
  const container = document.getElementById("productsGrid");
  if (container) showSkeletons(container, PRODUCTS_LIMIT);

  // Обновляем заголовок секции
  const title = document.querySelector(".section-title");
  if (title) title.textContent = `Категория: ${capitalize(categorySlug)}`;

  try {
    const res = await fetch(
      `${API_BASE}/products/category/${categorySlug}?limit=${PRODUCTS_LIMIT}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const { products } = await res.json();
    cacheProducts(products);
    renderProducts(products);

  } catch (err) {
    console.error("[Mshop] Ошибка загрузки категории:", err);
  }
}

// ─────────────────────────────────────────────
//  ПОИСК ТОВАРОВ
// ─────────────────────────────────────────────

let searchDebounce = null;

/**
 * Инициализирует поиск по полю ввода в хедере.
 */
export function initSearch() {
  const searchInput = document.querySelector(".search-box input");
  if (!searchInput) return;

  searchInput.addEventListener("input", (e) => {
    clearTimeout(searchDebounce);
    const query = e.target.value.trim();

    if (!query) {
      // Восстанавливаем все товары
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => getProducts(), 500);
      return;
    }

    // Debounce 400ms
    searchDebounce = setTimeout(() => searchProducts(query), 400);
  });
}

/**
 * Ищет товары по строке.
 * @param {string} query
 */
async function searchProducts(query) {
  const container = document.getElementById("productsGrid");
  if (container) showSkeletons(container, 4);

  const title = document.querySelector(".section-title");
  if (title) title.textContent = `Поиск: «${query}»`;

  try {
    const res = await fetch(
      `${API_BASE}/products/search?q=${encodeURIComponent(query)}&limit=${PRODUCTS_LIMIT}`
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const { products } = await res.json();

    if (products.length === 0 && container) {
      container.innerHTML = `
        <div style="
          grid-column: 1 / -1;
          text-align: center;
          padding: 48px 20px;
          color: #888;
        ">
          <div style="font-size: 40px; margin-bottom: 12px;">🔍</div>
          <p>Ничего не найдено по запросу «${query}»</p>
        </div>
      `;
      return;
    }

    cacheProducts(products);
    renderProducts(products);

  } catch (err) {
    console.error("[Mshop] Ошибка поиска:", err);
  }
}

// ─────────────────────────────────────────────
//  ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ
// ─────────────────────────────────────────────

/** Capitalize первой буквы */
const capitalize = (str) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1).replace(/-/g, " ") : str;
