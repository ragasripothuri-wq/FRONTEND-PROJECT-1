window.foodzyDemoAccounts = [
  { email: "customer@foodzy.demo", password: "customer123", role: "customer", name: "Foodzy Customer", label: "Customer" },
  { email: "admin@foodzy.demo", password: "admin123", role: "admin", name: "Foodzy Admin", label: "Admin" },
  { email: "delivery@foodzy.demo", password: "delivery123", role: "delivery", name: "Foodzy Delivery Partner", label: "Delivery partner" }
];

const demoAccountMount = document.querySelector("#react-demo-accounts");
if (demoAccountMount && window.React && window.ReactDOM) {
  const createElement = window.React.createElement;
  const DemoAccountPicker = () => createElement(
    window.React.Fragment,
    null,
    createElement("h3", null, "Sample accounts"),
    ...window.foodzyDemoAccounts.map(account => createElement(
      "button",
      { type: "button", "data-demo-login": account.role, key: account.role },
      createElement("span", null, account.label),
      createElement("small", null, `${account.email} · ${account.password}`)
    ))
  );
  window.ReactDOM.createRoot(demoAccountMount).render(createElement(DemoAccountPicker));
}
