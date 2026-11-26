const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});
const cartStorageKey = "foodzy-cart";
const restaurantId = Number(new URLSearchParams(location.search).get("id"));
const restaurant = window.foodzyRestaurants.find(item => item.id === restaurantId);
const menuGrid = document.querySelector("#restaurant-menu-grid");
const toast = document.querySelector("#toast");
let toastTimer;

function getMenuItems(item) {
  return item.menuItems || [{ dish: item.dish, price: item.price }];
}

function getFoodImageUrl(image) {
  return image.startsWith("assets/")
    ? image
    : `https://images.unsplash.com/${image}?auto=format&fit=crop&w=320&q=80`;
}

function updateCartCount() {
  const savedCart = new Map(JSON.parse(localStorage.getItem(cartStorageKey) || "[]"));
  const count = [...savedCart.values()].reduce((sum, item) => sum + item.quantity, 0);
  document.querySelector("#menu-cart-count").textContent = count;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

if (restaurant) {
  document.title = `${restaurant.name} menu — Foodzy`;
  document.querySelector("#restaurant-name").textContent = restaurant.name;
  document.querySelector("#restaurant-cuisine").textContent = restaurant.cuisine;
  menuGrid.innerHTML = getMenuItems(restaurant).map((item, index) => {
    const imageCredit = item.imageCredit
      ? `<p class="menu-image-credit">Photo: <a href="${item.imageCredit.sourceUrl}" target="_blank" rel="noopener noreferrer">${item.imageCredit.author}</a> · ${item.imageCredit.licenseUrl ? `<a href="${item.imageCredit.licenseUrl}" target="_blank" rel="noopener noreferrer">${item.imageCredit.license}</a>` : item.imageCredit.license}</p>`
      : "";
    const description = item.description
      ? `<p class="menu-item-description">${item.description}</p>`
      : "";
    const sizeSelector = restaurant.sizeOptions
      ? `<label class="pizza-size-control"><span>Size</span><select data-size-index="${index}" aria-label="Size for ${item.dish}">${restaurant.sizeOptions.map(size => `<option value="${size.name}">${size.name}${size.extra ? ` (+${inr.format(size.extra)})` : " (base)"}</option>`).join("")}</select></label>`
      : "";
    return `
      <article class="menu-item-card">
        <img src="${getFoodImageUrl(item.image || restaurant.image)}" alt="${item.dish}" loading="lazy">
        <div class="menu-item-details">
          <h3>${item.dish}</h3>
          ${description}
          ${imageCredit}
          ${sizeSelector}
          <div class="menu-item-footer"><strong data-item-price="${index}">${inr.format(item.price)}</strong><button class="add-button" type="button" data-menu-index="${index}">＋ Add</button></div>
        </div>
      </article>`;
  }).join("");
} else {
  document.querySelector("#restaurant-name").hidden = true;
  document.querySelector("#restaurant-cuisine").hidden = true;
  document.querySelector(".restaurant-page-menu").hidden = true;
  document.querySelector("#restaurant-not-found").hidden = false;
}

menuGrid.addEventListener("change", event => {
  const select = event.target.closest("[data-size-index]");
  if (!select || !restaurant?.sizeOptions) return;
  const index = Number(select.dataset.sizeIndex);
  const menuItem = getMenuItems(restaurant)[index];
  const size = restaurant.sizeOptions.find(option => option.name === select.value);
  if (!menuItem || !size) return;
  menuGrid.querySelector(`[data-item-price="${index}"]`).textContent = inr.format(menuItem.price + size.extra);
});

menuGrid.addEventListener("click", event => {
  const button = event.target.closest("[data-menu-index]");
  if (!button || !restaurant) return;
  const index = Number(button.dataset.menuIndex);
  const menuItem = getMenuItems(restaurant)[index];
  if (!menuItem) return;
  const sizeSelect = menuGrid.querySelector(`[data-size-index="${index}"]`);
  const selectedSize = sizeSelect && restaurant.sizeOptions
    ? restaurant.sizeOptions.find(option => option.name === sizeSelect.value)
    : null;
  const price = menuItem.price + (selectedSize?.extra || 0);
  const cartKey = `${restaurant.id}-${index}${selectedSize ? `-${selectedSize.name}` : ""}`;
  const cart = new Map(JSON.parse(localStorage.getItem(cartStorageKey) || "[]"));
  const existing = cart.get(cartKey);
  cart.set(cartKey, {
    ...restaurant,
    ...menuItem,
    price,
    size: selectedSize?.name,
    image: menuItem.image || restaurant.image,
    cartKey,
    quantity: (existing?.quantity || 0) + 1
  });
  localStorage.setItem(cartStorageKey, JSON.stringify([...cart.entries()]));
  updateCartCount();
  showToast(`${menuItem.dish}${selectedSize ? ` (${selectedSize.name})` : ""} added to your cart`);
});

updateCartCount();
