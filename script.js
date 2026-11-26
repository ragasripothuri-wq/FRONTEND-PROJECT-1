const categories = [
  { name: "All good things", emoji: "🍽️" },
  { name: "Indian", emoji: "🍛" },
  { name: "Pizza", emoji: "🍕" },
  { name: "Burgers", emoji: "🍔" },
  { name: "Asian", emoji: "🥢" },
  { name: "Healthy", emoji: "🥗" },
  { name: "Desserts", emoji: "🍰" },
  { name: "Coffee", emoji: "☕" }
];

const restaurants = window.foodzyRestaurants;

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});
const cartStorageKey = "foodzy-cart";
const ordersStorageKey = "foodzy-orders";
const sessionStorageKey = "foodzy-session";
const cart = new Map(JSON.parse(localStorage.getItem(cartStorageKey) || "[]"));
let activeCategory = "All good things";
let searchTerm = "";
let toastTimer;

const categoryList = document.querySelector("#category-list");
const restaurantGrid = document.querySelector("#restaurant-grid");
const searchInput = document.querySelector("#food-search");
const cartDrawer = document.querySelector("#cart-drawer");
const overlay = document.querySelector("#overlay");
const toast = document.querySelector("#toast");
const orderDialog = document.querySelector("#order-dialog");
const loginDialog = document.querySelector("#login-dialog");

const demoAccounts = window.foodzyDemoAccounts;

function getMenuItems(restaurant) {
  return restaurant.menuItems || [{ dish: restaurant.dish, price: restaurant.price }];
}

function getFoodImageUrl(image, width, quality) {
  return image.startsWith("assets/")
    ? image
    : `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=${quality}`;
}

function renderCategories() {
  categoryList.innerHTML = categories.map(category => `
    <button class="category-card${activeCategory === category.name ? " selected" : ""}" type="button" data-category="${category.name}" aria-pressed="${activeCategory === category.name}">
      <span class="category-emoji" aria-hidden="true">${category.emoji}</span><strong>${category.name}</strong>
    </button>`).join("");
}

function getVisibleRestaurants() {
  return restaurants.filter(restaurant => {
    const matchesCategory = activeCategory === "All good things" || restaurant.category === activeCategory;
    const menuItems = getMenuItems(restaurant);
    const haystack = `${restaurant.name} ${restaurant.cuisine} ${restaurant.category} ${menuItems.map(item => item.dish).join(" ")}`.toLowerCase();
    return matchesCategory && haystack.includes(searchTerm.toLowerCase());
  });
}

function renderRestaurants() {
  const visible = getVisibleRestaurants();
  restaurantGrid.innerHTML = visible.map(restaurant => {
    return `
    <article class="restaurant-card">
      <div class="restaurant-image">
        <a class="restaurant-open-image" href="restaurant.html?id=${restaurant.id}" aria-label="View menu for ${restaurant.name}">
          <img src="https://images.unsplash.com/${restaurant.image}?auto=format&fit=crop&w=700&q=80" alt="" loading="lazy">
        </a>
        <span class="food-badge">${restaurant.badge}</span>
        <button class="favorite-button" type="button" aria-label="Add ${restaurant.name} to favorites" aria-pressed="false">♡</button>
      </div>
      <div class="restaurant-info">
        <div class="restaurant-title-row"><h3><a class="restaurant-name-link" href="restaurant.html?id=${restaurant.id}">${restaurant.name}</a></h3><span class="rating-pill"><span>★</span> ${restaurant.rating}</span></div>
        <p class="restaurant-cuisine">${restaurant.cuisine}</p>
        <div class="card-meta"><span class="eta">${restaurant.time}</span><span class="delivery-price">${inr.format(restaurant.delivery)} delivery</span></div>
      </div>
    </article>`;
  }).join("");
  document.querySelector("#empty-state").hidden = visible.length > 0;
  document.querySelector("#restaurant-grid").hidden = visible.length === 0;
  document.querySelector("#result-label").textContent = searchTerm
    ? `${visible.length} ${visible.length === 1 ? "match" : "matches"} nearby`
    : `${visible.length} lovely local spots`;
}

function addMenuItem(restaurantId, menuIndex) {
  const restaurant = restaurants.find(item => item.id === restaurantId);
  if (!restaurant) return;
  const menuItem = getMenuItems(restaurant)[menuIndex];
  if (!menuItem) return;
  const cartKey = `${restaurant.id}-${menuIndex}`;
  const existing = cart.get(cartKey);
  cart.set(cartKey, {
    ...restaurant,
    ...menuItem,
    image: menuItem.image || restaurant.image,
    cartKey,
    quantity: (existing?.quantity || 0) + 1
  });
  renderCart();
  showToast(`${menuItem.dish} added to your cart`);
}

function renderCart() {
  const itemCount = [...cart.values()].reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = [...cart.values()].reduce((sum, item) => sum + item.price * item.quantity, 0);
  const delivery = [...new Map([...cart.values()].map(item => [item.id, item.delivery])).values()]
    .reduce((sum, fee) => sum + fee, 0);
  document.querySelector("#cart-count").textContent = itemCount;
  document.querySelector("#cart-empty").hidden = cart.size > 0;
  document.querySelector("#cart-summary").hidden = cart.size === 0;
  document.querySelector("#cart-items").innerHTML = [...cart.values()].map(item => `
    <article class="cart-row">
      <img src="${getFoodImageUrl(item.image, 130, 70)}" alt="">
      <div><h3>${item.dish}${item.size ? ` · ${item.size}` : ""}</h3><p>${item.name}</p><div class="quantity-control">
        <button type="button" data-quantity="${item.cartKey}" data-change="-1" aria-label="Remove one ${item.dish}${item.size ? ` ${item.size}` : ""}">−</button>
        <span>${item.quantity}</span>
        <button type="button" data-quantity="${item.cartKey}" data-change="1" aria-label="Add one ${item.dish}${item.size ? ` ${item.size}` : ""}">＋</button>
      </div></div>
      <strong class="cart-row-price">${inr.format(item.price * item.quantity)}</strong>
    </article>`).join("");
  document.querySelector("#cart-subtotal").textContent = inr.format(subtotal);
  document.querySelector("#delivery-fee").textContent = inr.format(delivery);
  document.querySelector("#cart-total").textContent = inr.format(subtotal + delivery);
  localStorage.setItem(cartStorageKey, JSON.stringify([...cart.entries()]));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2300);
}

function setCartOpen(open) {
  cartDrawer.classList.toggle("open", open);
  cartDrawer.setAttribute("aria-hidden", String(!open));
  overlay.hidden = !open;
  document.body.classList.toggle("drawer-open", open);
  if (open) document.querySelector("#cart-close").focus();
}

function updateLoginLabel() {
  const session = JSON.parse(localStorage.getItem(sessionStorageKey) || "null");
  document.querySelector("#login-label").textContent = session ? "My account" : "Login";
}

document.querySelector("#login-open").addEventListener("click", () => {
  const session = JSON.parse(localStorage.getItem(sessionStorageKey) || "null");
  if (session) {
    window.location.href = "account.html";
    return;
  }
  loginDialog.showModal();
});

document.querySelector("#login-close").addEventListener("click", () => loginDialog.close());

document.querySelector("#login-form").addEventListener("submit", event => {
  event.preventDefault();
  const email = document.querySelector("#login-email").value.trim().toLowerCase();
  const password = document.querySelector("#login-password").value;
  const account = demoAccounts.find(item => item.email === email && item.password === password);
  const error = document.querySelector("#login-error");
  if (!account) {
    error.hidden = false;
    return;
  }
  localStorage.setItem(sessionStorageKey, JSON.stringify({
    email: account.email,
    role: account.role,
    name: account.name
  }));
  error.hidden = true;
  loginDialog.close();
  window.location.href = "account.html";
});

document.querySelector(".demo-accounts").addEventListener("click", event => {
  const button = event.target.closest("[data-demo-login]");
  if (!button) return;
  const account = demoAccounts.find(item => item.role === button.dataset.demoLogin);
  if (!account) return;
  document.querySelector("#login-email").value = account.email;
  document.querySelector("#login-password").value = account.password;
  document.querySelector("#login-error").hidden = true;
});

categoryList.addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderCategories();
  renderRestaurants();
});

document.querySelector("#clear-filter").addEventListener("click", () => {
  activeCategory = "All good things";
  searchTerm = "";
  searchInput.value = "";
  renderCategories();
  renderRestaurants();
});

document.querySelector("#empty-reset").addEventListener("click", () => {
  activeCategory = "All good things";
  searchTerm = "";
  searchInput.value = "";
  renderCategories();
  renderRestaurants();
});

document.querySelector("#search-form").addEventListener("submit", event => {
  event.preventDefault();
  searchTerm = searchInput.value.trim();
  renderRestaurants();
  document.querySelector("#restaurants").scrollIntoView({ behavior: "smooth" });
});

searchInput.addEventListener("input", () => {
  searchTerm = searchInput.value.trim();
  renderRestaurants();
});

document.querySelector("#search-toggle").addEventListener("click", () => searchInput.focus());

restaurantGrid.addEventListener("click", event => {
  const favoriteButton = event.target.closest(".favorite-button");
  if (favoriteButton) {
    const isFavorite = favoriteButton.getAttribute("aria-pressed") !== "true";
    favoriteButton.setAttribute("aria-pressed", String(isFavorite));
    favoriteButton.classList.toggle("is-favorite", isFavorite);
    favoriteButton.textContent = isFavorite ? "♥" : "♡";
    showToast(isFavorite ? "Saved to your favorites" : "Removed from your favorites");
  }
});

document.querySelector("#cart-items").addEventListener("click", event => {
  const button = event.target.closest("[data-quantity]");
  if (!button) return;
  const cartKey = button.dataset.quantity;
  const item = cart.get(cartKey);
  if (!item) return;
  item.quantity += Number(button.dataset.change);
  if (item.quantity <= 0) cart.delete(cartKey);
  renderCart();
});

document.querySelector("#cart-open").addEventListener("click", () => setCartOpen(true));
document.querySelector("#cart-close").addEventListener("click", () => setCartOpen(false));
overlay.addEventListener("click", () => setCartOpen(false));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") setCartOpen(false);
});
document.querySelector("#browse-food").addEventListener("click", () => {
  setCartOpen(false);
  document.querySelector("#restaurants").scrollIntoView({ behavior: "smooth" });
});

document.querySelector("#checkout-button").addEventListener("click", () => {
  if (!cart.size) return;
  setCartOpen(false);
  const schedule = document.querySelector("#delivery-schedule").value;
  const estimate = document.querySelector("#tracking-estimate");
  const update = document.querySelector("#tracking-update");
  estimate.textContent = schedule === "asap" ? "~ 30 min" : `In about ${schedule} hour${schedule === "1" ? "" : "s"}`;
  update.textContent = "Your order has been received. Sign in to follow its status.";
  const orderId = `FZ${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`;
  const session = JSON.parse(localStorage.getItem(sessionStorageKey) || "null");
  const subtotal = [...cart.values()].reduce((sum, item) => sum + item.price * item.quantity, 0);
  const delivery = [...new Map([...cart.values()].map(item => [item.id, item.delivery])).values()]
    .reduce((sum, fee) => sum + fee, 0);
  const orders = JSON.parse(localStorage.getItem(ordersStorageKey) || "[]");
  if (!Array.isArray(orders)) throw new Error("Saved orders must be a list.");
  orders.unshift({
    id: orderId,
    customerEmail: session?.role === "customer" ? session.email : "",
    customerName: session?.role === "customer" ? session.name : "Guest",
    items: [...cart.values()].map(item => ({
      restaurantId: item.id,
      restaurantName: item.name,
      dish: item.dish,
      size: item.size || "",
      price: item.price,
      quantity: item.quantity
    })),
    total: subtotal + delivery,
    status: "Received",
    schedule,
    createdAt: new Date().toISOString()
  });
  localStorage.setItem(ordersStorageKey, JSON.stringify(orders));
  document.querySelector("#order-number").textContent = orderId;
  orderDialog.showModal();
  cart.clear();
  renderCart();
});

function closeOrderDialog() {
  orderDialog.close();
  document.querySelector("#tracking-estimate").textContent = "~ 30 min";
  document.querySelector("#tracking-update").textContent = "Your restaurant is preparing something delicious.";
  document.querySelectorAll(".tracking-step")[1].classList.add("current");
  document.querySelectorAll(".tracking-step")[1].querySelector("strong").textContent = "Preparing";
  document.querySelectorAll(".tracking-step")[1].querySelector("span").textContent = "●";
  document.querySelectorAll(".tracking-step")[2].classList.remove("current");
  document.querySelectorAll(".tracking-step")[2].querySelector("strong").textContent = "On its way";
  document.querySelectorAll(".tracking-step")[2].querySelector("span").textContent = "○";
}

document.querySelector("#dialog-close").addEventListener("click", closeOrderDialog);
document.querySelector("#done-button").addEventListener("click", closeOrderDialog);
document.querySelector("#next-restaurants").addEventListener("click", () => {
  document.querySelector("#popular").scrollIntoView({ behavior: "smooth" });
});
document.querySelector("#location-button").addEventListener("click", () => {
  showToast("Delivering to MVP Colony, Visakhapatnam, Andhra Pradesh");
});

renderCategories();
renderRestaurants();
renderCart();
updateLoginLabel();
if (new URLSearchParams(location.search).get("login") === "required") loginDialog.showModal();
if (new URLSearchParams(location.search).get("cart") === "open") setCartOpen(true);
