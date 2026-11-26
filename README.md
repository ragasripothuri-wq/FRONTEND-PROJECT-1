# Foodzy

Foodzy is a demo online food-delivery website for local restaurants in Andhra Pradesh. It is built with HTML, CSS, and vanilla JavaScript, with a small React component for the sample-account picker. Menu prices are shown in Indian rupees (INR).

## Run locally

1. Download or clone this repository.
2. Open `index.html` in a browser, or open the folder in VS Code and use a local server extension such as Live Server.
3. Use the **Login** button in the top-right corner to open the demo accounts.

The React account picker, Google Fonts, and some food photos load from external URLs, so an internet connection is needed for those assets. The rest of the site is static and requires no package installation or build step.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Customer | `customer@foodzy.demo` | `customer123` |
| Admin | `admin@foodzy.demo` | `admin123` |
| Delivery partner | `delivery@foodzy.demo` | `delivery123` |

## Features

- Browse restaurants and their menus, including Andhra cuisine, pizzas, Asian dishes, bakery items, and café food.
- Add items to a persistent cart, choose delivery timing, and place a demo order.
- **Customer:** browse restaurants and see orders and their current status.
- **Admin:** review orders, update their status, and add or remove restaurant menu items.
- **Delivery partner:** see active orders and advance ready orders through delivery.
- Pizza size options and add-on prices are applied to the cart total.

## Project files

- `index.html`, `style.css`, `script.js` — home page, styling, cart, checkout, and login.
- `restaurant.html`, `restaurant-page.js`, `restaurants-data.js` — restaurant menu page and menu data.
- `account.html`, `account.js` — customer, admin, and delivery dashboards.
- `demo-accounts-react.js` — React-rendered sample-account picker.
- `assets/` — local dish photos and image credits in [`assets/IMAGE-SOURCES.md`](assets/IMAGE-SOURCES.md).

## Demo limitations

This is a front-end demonstration, not a production ordering service. Sessions, orders, cart contents, and menu edits are stored in the browser's `localStorage`; they are not shared across devices and can be changed by the browser user. There is no real authentication, backend, payment processing, or live delivery tracking. Do not use real credentials or sensitive information.
