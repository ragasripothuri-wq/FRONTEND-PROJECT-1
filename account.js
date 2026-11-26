const sessionStorageKey = "foodzy-session";
const ordersStorageKey = "foodzy-orders";
const menuOverridesStorageKey = "foodzy-menu-overrides";
const accountSession = JSON.parse(localStorage.getItem(sessionStorageKey) || "null");
const validRoles = ["customer", "admin", "delivery"];
const accountCurrency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function loadOrders() {
  const orders = JSON.parse(localStorage.getItem(ordersStorageKey) || "[]");
  if (!Array.isArray(orders)) throw new Error("Saved orders must be a list.");
  return orders;
}

function getMenuItems(restaurant) {
  return restaurant.menuItems || [{ dish: restaurant.dish, price: restaurant.price }];
}

function showEmptyMessage(message) {
  return `<div class="account-empty-state"><span>♡</span><p>${message}</p></div>`;
}

function renderOrderItems(items) {
  return `<ul class="account-order-items">${items.map(item => `
    <li>
      <span>${Number(item.quantity)} × ${escapeHtml(item.dish)}${item.size ? ` · ${escapeHtml(item.size)}` : ""}<small>${escapeHtml(item.restaurantName || "")}</small></span>
      <strong>${accountCurrency.format(Number(item.price) * Number(item.quantity))}</strong>
    </li>`).join("")}</ul>`;
}

function renderOrderCard(order, controls = "") {
  const orderId = escapeHtml(order.id);
  const createdAt = order.createdAt ? new Date(order.createdAt).toLocaleString() : "";
  const customer = order.customerName
    ? `<p class="account-order-customer">${escapeHtml(order.customerName)}${order.customerEmail ? ` · ${escapeHtml(order.customerEmail)}` : ""}</p>`
    : "";
  return `
    <article class="account-order-card">
      <div class="account-order-header">
        <div><p class="section-kicker">ORDER ${orderId}</p><p class="account-order-date">${escapeHtml(createdAt)}</p></div>
        <span class="order-status-badge">${escapeHtml(order.status)}</span>
      </div>
      ${customer}
      ${renderOrderItems(order.items || [])}
      <div class="account-order-total"><span>Total</span><strong>${accountCurrency.format(Number(order.total))}</strong></div>
      ${controls}
    </article>`;
}

function startAccount(session) {
  const restaurants = window.foodzyRestaurants;
  const roleLabels = {
    customer: "Customer account",
    admin: "Admin dashboard",
    delivery: "Delivery partner"
  };
  document.querySelector("#account-role").textContent = roleLabels[session.role];
  document.querySelector("#account-heading").innerHTML = `Welcome, ${escapeHtml(session.name)}<span>.</span>`;
  document.querySelector("#account-email").textContent = session.email;

  const customerPanel = document.querySelector("#customer-panel");
  const customerShortcuts = document.querySelector("#customer-shortcuts");
  const adminPanel = document.querySelector("#admin-panel");
  const deliveryPanel = document.querySelector("#delivery-panel");
  const customerOrders = document.querySelector("#customer-orders");
  const adminOrders = document.querySelector("#admin-orders");
  const deliveryOrders = document.querySelector("#delivery-orders");

  function renderCustomerOrders() {
    const orders = loadOrders().filter(order => order.customerEmail === session.email);
    customerOrders.innerHTML = orders.length
      ? orders.map(order => renderOrderCard(order)).join("")
      : showEmptyMessage("No orders yet. Browse restaurants to place your first order.");
  }

  function renderAdminOrders() {
    const orders = loadOrders();
    adminOrders.innerHTML = orders.length
      ? orders.map(order => {
        const orderId = escapeHtml(order.id);
        const statusOptions = ["Received", "Preparing", "Ready for pickup", "Out for delivery", "Delivered"];
        const controls = `
          <label class="account-field order-status-field" for="order-status-${orderId}">Update status</label>
          <select class="account-input order-status-select" id="order-status-${orderId}" data-order-status="${orderId}">
            ${statusOptions.map(status => `<option value="${status}"${order.status === status ? " selected" : ""}>${status}</option>`).join("")}
          </select>`;
        return renderOrderCard(order, controls);
      }).join("")
      : showEmptyMessage("New customer orders will appear here.");
  }

  function renderDeliveryOrders() {
    const orders = loadOrders().filter(order => order.status !== "Delivered");
    deliveryOrders.innerHTML = orders.length
      ? orders.map(order => {
        let controls = "";
        if (order.status === "Ready for pickup") {
          controls = `<button class="checkout-button delivery-action" type="button" data-delivery-order="${escapeHtml(order.id)}" data-next-status="Out for delivery">Start delivery <span>→</span></button>`;
        } else if (order.status === "Out for delivery") {
          controls = `<button class="checkout-button delivery-action" type="button" data-delivery-order="${escapeHtml(order.id)}" data-next-status="Delivered">Mark delivered <span>✓</span></button>`;
        } else {
          controls = `<p class="delivery-waiting">Waiting for the restaurant to prepare this order.</p>`;
        }
        return renderOrderCard(order, controls);
      }).join("")
      : showEmptyMessage("No active orders are waiting for delivery.");
  }

  function saveOrderStatus(orderId, status) {
    const orders = loadOrders();
    const order = orders.find(item => String(item.id) === String(orderId));
    if (!order) return;
    order.status = status;
    localStorage.setItem(ordersStorageKey, JSON.stringify(orders));
    renderAdminOrders();
    renderDeliveryOrders();
    renderCustomerOrders();
  }

  function saveMenuOverride(restaurant) {
    const overrides = JSON.parse(localStorage.getItem(menuOverridesStorageKey) || "{}");
    overrides[restaurant.id] = restaurant.menuItems;
    localStorage.setItem(menuOverridesStorageKey, JSON.stringify(overrides));
  }

  const restaurantSelect = document.querySelector("#menu-restaurant");
  const managedMenuList = document.querySelector("#managed-menu-list");
  const menuFeedback = document.querySelector("#menu-feedback");

  function renderManagedMenu() {
    const restaurant = restaurants.find(item => String(item.id) === restaurantSelect.value);
    if (!restaurant) {
      managedMenuList.innerHTML = showEmptyMessage("Choose a restaurant to manage its menu.");
      return;
    }
    const items = getMenuItems(restaurant);
    managedMenuList.innerHTML = items.length
      ? items.map((item, index) => `
        <div class="managed-menu-row">
          <span><strong>${escapeHtml(item.dish)}</strong><small>${accountCurrency.format(Number(item.price))}</small></span>
          <button class="remove-menu-button" type="button" data-remove-menu="${index}" aria-label="Delete ${escapeHtml(item.dish)}">Delete</button>
        </div>`).join("")
      : showEmptyMessage("This menu is empty. Add an item above.");
  }

  if (session.role === "customer") {
    customerPanel.hidden = false;
    customerShortcuts.hidden = false;
    renderCustomerOrders();
  } else if (session.role === "admin") {
    adminPanel.hidden = false;
    restaurantSelect.innerHTML = restaurants.map(restaurant => `<option value="${restaurant.id}">${escapeHtml(restaurant.name)}</option>`).join("");
    renderAdminOrders();
    renderManagedMenu();
    restaurantSelect.addEventListener("change", renderManagedMenu);

    document.querySelector("#add-menu-form").addEventListener("submit", event => {
      event.preventDefault();
      const restaurant = restaurants.find(item => String(item.id) === restaurantSelect.value);
      const dishInput = document.querySelector("#menu-item-name");
      const priceInput = document.querySelector("#menu-item-price");
      const dish = dishInput.value.trim();
      const price = Number(priceInput.value);
      if (!restaurant) {
        menuFeedback.textContent = "Choose a restaurant before adding a menu item.";
        menuFeedback.hidden = false;
        return;
      }
      if (!dish) {
        menuFeedback.textContent = "Enter a dish name.";
        menuFeedback.hidden = false;
        return;
      }
      if (!Number.isInteger(price) || price < 1) {
        menuFeedback.textContent = "Enter a whole-number price greater than zero.";
        menuFeedback.hidden = false;
        return;
      }
      restaurant.menuItems = [...getMenuItems(restaurant), { dish, price }];
      saveMenuOverride(restaurant);
      renderManagedMenu();
      event.currentTarget.reset();
      menuFeedback.textContent = `${dish} added to ${restaurant.name}.`;
      menuFeedback.hidden = false;
    });

    managedMenuList.addEventListener("click", event => {
      const button = event.target.closest("[data-remove-menu]");
      if (!button) return;
      const restaurant = restaurants.find(item => String(item.id) === restaurantSelect.value);
      if (!restaurant) return;
      const items = [...getMenuItems(restaurant)];
      const index = Number(button.dataset.removeMenu);
      if (!Number.isInteger(index) || !items[index]) return;
      const [removedItem] = items.splice(index, 1);
      restaurant.menuItems = items;
      saveMenuOverride(restaurant);
      renderManagedMenu();
      menuFeedback.textContent = `${removedItem.dish} removed from ${restaurant.name}.`;
      menuFeedback.hidden = false;
    });

    adminOrders.addEventListener("change", event => {
      const select = event.target.closest("[data-order-status]");
      if (select) saveOrderStatus(select.dataset.orderStatus, select.value);
    });
  } else {
    deliveryPanel.hidden = false;
    renderDeliveryOrders();
    deliveryOrders.addEventListener("click", event => {
      const button = event.target.closest("[data-delivery-order]");
      if (button) saveOrderStatus(button.dataset.deliveryOrder, button.dataset.nextStatus);
    });
  }

  document.querySelector("#logout-button").addEventListener("click", () => {
    localStorage.removeItem(sessionStorageKey);
    window.location.href = "index.html";
  });

  window.addEventListener("storage", event => {
    if (event.key === ordersStorageKey) {
      renderCustomerOrders();
      renderAdminOrders();
      renderDeliveryOrders();
    }
  });
}

if (accountSession && validRoles.includes(accountSession.role)) {
  startAccount(accountSession);
} else {
  window.location.replace("index.html?login=required");
}
