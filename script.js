/* North Star Bakery: pre-order list, menu filter, form validation, and saved data */

/* ---------- Data ---------- */

// Every item a customer can add, keyed by the data-id used in the HTML
const PRODUCTS = {
  "country-sourdough": { name: "Country Sourdough", category: "breads", min: 7, max: 9 },
  "wheat-loaf": { name: "Whole Wheat Sandwich Loaf", category: "breads", min: 6, max: 8 },
  "signature-loaf": { name: "Signature Loaf", category: "breads", min: 9, max: 11 },
  "seeded-rye": { name: "Seeded Rye", category: "breads", min: 8, max: 10 },
  "croissant": { name: "Butter Croissant", category: "pastries", min: 3, max: 4 },
  "danish": { name: "Seasonal Fruit Danish", category: "pastries", min: 4, max: 5 },
  "cinnamon-roll": { name: "Cinnamon Roll", category: "pastries", min: 4, max: 5 },
  "everyday-cake": { name: "Everyday Cake", category: "cakes", min: 25, max: 40 },
  "celebration-cake": { name: "Celebration Cake", category: "cakes", min: 45, max: 150 },
  "event-platter": { name: "Event Platter", category: "cakes", min: 35, max: 90 },
  "cookies-half-dozen": { name: "Half Dozen Cookies", category: "featured", min: 16, max: 16 }
};

// Menu categories the filter buttons can show
const CATEGORIES = ["all", "breads", "pastries", "cakes"];

// localStorage keys in one place
const STORAGE_KEYS = {
  orderList: "nsb-order-list",
  filter: "nsb-menu-filter",
  customer: "nsb-customer"
};

/* ---------- Storage helpers ---------- */

// Backup copy for this visit in case localStorage is blocked (some private windows)
const memoryStore = {};

function readRaw(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return memoryStore[key] || null;
  }
}

function loadData(key, fallback) {
  try {
    const saved = readRaw(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    return fallback;
  }
}

function saveData(key, value) {
  const text = JSON.stringify(value);
  memoryStore[key] = text;
  try {
    localStorage.setItem(key, text);
  } catch (error) {
    // Storage is blocked, so the list is kept in memoryStore for this visit only
  }
}

/* ---------- Pre-order list ---------- */

// The list is an array of { id, qty } objects, for example [{ id: "croissant", qty: 2 }]
function getOrderList() {
  const saved = loadData(STORAGE_KEYS.orderList, []);
  if (!Array.isArray(saved)) {
    return [];
  }
  return saved.filter(function (entry) {
    return entry !== null && typeof entry === "object" &&
      Object.prototype.hasOwnProperty.call(PRODUCTS, entry.id) &&
      Number.isInteger(entry.qty) && entry.qty > 0;
  });
}

function addToOrder(id) {
  const list = getOrderList();
  const existing = list.find(function (entry) {
    return entry.id === id;
  });
  if (existing) {
    existing.qty += 1;
  } else {
    list.push({ id: id, qty: 1 });
  }
  saveData(STORAGE_KEYS.orderList, list);
  return list;
}

function changeQuantity(id, amount) {
  let list = getOrderList();
  list.forEach(function (entry) {
    if (entry.id === id) {
      entry.qty += amount;
    }
  });
  list = list.filter(function (entry) {
    return entry.qty > 0;
  });
  saveData(STORAGE_KEYS.orderList, list);
  renderOrderList();
}

function getEstimate(list) {
  return list.reduce(function (totals, entry) {
    const product = PRODUCTS[entry.id];
    totals.min += product.min * entry.qty;
    totals.max += product.max * entry.qty;
    totals.count += entry.qty;
    return totals;
  }, { min: 0, max: 0, count: 0 });
}

function formatRange(min, max) {
  return min === max ? "$" + min : "$" + min + " to $" + max;
}

function makeQtyButton(id, change, symbol, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "qty-button";
  button.dataset.id = id;
  button.dataset.change = String(change);
  button.setAttribute("aria-label", label);
  button.textContent = symbol;
  return button;
}

function renderOrderList() {
  const listElement = document.getElementById("order-items");
  if (!listElement) {
    return;
  }
  const status = document.getElementById("order-status");
  const total = document.getElementById("order-total");
  const actions = document.getElementById("order-actions");
  const list = getOrderList();
  const estimate = getEstimate(list);

  listElement.replaceChildren();
  list.forEach(function (entry) {
    const product = PRODUCTS[entry.id];
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.className = "order-name";
    name.textContent = product.name;
    const controls = document.createElement("span");
    controls.className = "qty-controls";
    const qty = document.createElement("span");
    qty.className = "qty";
    qty.textContent = entry.qty;
    controls.append(
      makeQtyButton(entry.id, -1, "\u2212", "Remove one " + product.name),
      qty,
      makeQtyButton(entry.id, 1, "+", "Add one more " + product.name)
    );
    item.append(name, controls);
    listElement.appendChild(item);
  });

  if (list.length === 0) {
    status.textContent = 'Your list is empty. Tap "Add" next to any item to start.';
    total.hidden = true;
    actions.hidden = true;
  } else {
    status.textContent = estimate.count + (estimate.count === 1 ? " item" : " items") + " saved on this device.";
    total.textContent = "Estimated total: " + formatRange(estimate.min, estimate.max);
    total.hidden = false;
    actions.hidden = false;
  }
}

function showAddedFeedback(button, id) {
  const entry = getOrderList().find(function (item) {
    return item.id === id;
  });
  const originalText = button.dataset.label || button.textContent;
  button.dataset.label = originalText;
  button.textContent = "Added (" + (entry ? entry.qty : 1) + ")";
  button.classList.add("is-added");
  clearTimeout(button.resetTimer);
  button.resetTimer = setTimeout(function () {
    button.textContent = originalText;
    button.classList.remove("is-added");
  }, 1200);
}

function setUpOrderList() {
  document.querySelectorAll(".add-button").forEach(function (button) {
    button.addEventListener("click", function () {
      addToOrder(button.dataset.id);
      renderOrderList();
      showAddedFeedback(button, button.dataset.id);
    });
  });

  const listElement = document.getElementById("order-items");
  if (listElement) {
    listElement.addEventListener("click", function (event) {
      const button = event.target.closest(".qty-button");
      if (button) {
        const id = button.dataset.id;
        const change = button.dataset.change;
        changeQuantity(id, Number(change));
        // The list was redrawn, so put focus back on the same button, or on the heading if the item is gone
        const sameButton = listElement.querySelector('.qty-button[data-id="' + id + '"][data-change="' + change + '"]');
        (sameButton || document.getElementById("order-heading")).focus();
      }
    });
    document.getElementById("clear-list").addEventListener("click", function () {
      saveData(STORAGE_KEYS.orderList, []);
      renderOrderList();
      document.getElementById("order-heading").focus();
    });
    renderOrderList();
  }
}

/* ---------- Menu filter ---------- */

function applyFilter(category) {
  if (CATEGORIES.indexOf(category) === -1) {
    category = "all";
  }
  document.querySelectorAll("[data-category]").forEach(function (section) {
    section.hidden = category !== "all" && section.dataset.category !== category;
  });
  document.querySelectorAll(".filter-button").forEach(function (button) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === category));
  });
  saveData(STORAGE_KEYS.filter, category);
}

function setUpFilter() {
  const buttons = document.querySelectorAll(".filter-button");
  if (buttons.length === 0) {
    return;
  }
  buttons.forEach(function (button) {
    button.addEventListener("click", function () {
      applyFilter(button.dataset.filter);
    });
  });
  applyFilter(loadData(STORAGE_KEYS.filter, "all"));
}

/* ---------- Form validation ---------- */

function todayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

// Each rule returns an error message, or an empty string when the field is valid
const VALIDATION_RULES = {
  name: function (form) {
    const value = form.name.value.trim();
    if (value === "") {
      return "Please enter your full name.";
    }
    if (value.length < 2) {
      return "Your name must be at least 2 characters.";
    }
    if (!/^[\p{L} .'-]+$/u.test(value)) {
      return "Use letters, spaces, apostrophes, or hyphens only.";
    }
    return "";
  },
  email: function (form) {
    const value = form.email.value.trim();
    if (value === "") {
      return "Please enter your email address.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      return "Enter a valid email address, such as name@example.com.";
    }
    return "";
  },
  "request-type": function (form) {
    return form.querySelector('input[name="request-type"]:checked') ? "" : "Choose Pre-order or General question.";
  },
  "pickup-date": function (form) {
    const isPreorder = form.querySelector('input[name="request-type"]:checked');
    const value = form["pickup-date"].value;
    if (isPreorder && isPreorder.value === "pre-order") {
      if (value === "") {
        return "Choose a pickup date for your pre-order.";
      }
      if (value < todayString()) {
        return "Pickup date cannot be in the past.";
      }
    }
    return "";
  },
  items: function (form) {
    const value = form.items.value.trim();
    if (value.length < 5) {
      return "Tell us what you would like (at least 5 characters).";
    }
    return "";
  }
};

function showFieldError(form, field, message) {
  const errorElement = document.getElementById(field + "-error");
  errorElement.textContent = message;
  const inputs = field === "request-type"
    ? form.querySelectorAll('input[name="request-type"]')
    : [form[field]];
  inputs.forEach(function (input) {
    if (message) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
  });
}

function validateField(form, field) {
  const message = VALIDATION_RULES[field](form);
  showFieldError(form, field, message);
  return message === "";
}

function validateForm(form) {
  let firstInvalid = null;
  Object.keys(VALIDATION_RULES).forEach(function (field) {
    const valid = validateField(form, field);
    if (!valid && !firstInvalid) {
      firstInvalid = field === "request-type" ? document.getElementById("preorder") : form[field];
    }
  });
  if (firstInvalid) {
    firstInvalid.focus();
  }
  return firstInvalid === null;
}

/* ---------- Contact page: pre-fill and remember ---------- */

function describeOrderList(list) {
  return list.map(function (entry) {
    return entry.qty + " x " + PRODUCTS[entry.id].name;
  }).join(", ");
}

function prefillForm(form) {
  const note = document.getElementById("prefill-note");
  const messages = [];
  const customer = loadData(STORAGE_KEYS.customer, null);
  if (customer && typeof customer.name === "string" && typeof customer.email === "string") {
    form.name.value = customer.name;
    form.email.value = customer.email;
    messages.push("Welcome back, " + customer.name.split(" ")[0] + ". We filled in your name and email.");
  }
  const list = getOrderList();
  if (list.length > 0 && form.items.value.trim() === "") {
    form.items.value = "Pre-order list: " + describeOrderList(list) + ".";
    document.getElementById("preorder").checked = true;
    const count = getEstimate(list).count;
    messages.push("We added the " + count + (count === 1 ? " item" : " items") + " from your saved pre-order list.");
  }
  if (messages.length > 0) {
    note.textContent = messages.join(" ");
    note.hidden = false;
  }
}

function setUpForm() {
  const form = document.getElementById("order-form");
  if (!form) {
    return;
  }
  form["pickup-date"].min = todayString();
  prefillForm(form);

  // After the first submit attempt, re-check a field as soon as the user changes or fixes it.
  // Checking earlier made error messages appear mid-click and push the submit button away.
  Object.keys(VALIDATION_RULES).forEach(function (field) {
    const inputs = field === "request-type"
      ? form.querySelectorAll('input[name="request-type"]')
      : [form[field]];
    inputs.forEach(function (input) {
      input.addEventListener("change", function () {
        if (form.dataset.attempted !== "true") {
          return;
        }
        validateField(form, field);
        if (field === "request-type") {
          validateField(form, "pickup-date");
        }
      });
      input.addEventListener("input", function () {
        if (input.getAttribute("aria-invalid") === "true") {
          validateField(form, field);
        }
      });
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    form.dataset.attempted = "true";
    const message = document.getElementById("form-message");
    if (!validateForm(form)) {
      message.textContent = "Please fix the highlighted fields below. Your other answers are still here.";
      message.hidden = false;
      return;
    }
    saveData(STORAGE_KEYS.customer, {
      name: form.name.value.trim(),
      email: form.email.value.trim()
    });
    const type = form.querySelector('input[name="request-type"]:checked').value;
    if (type === "pre-order") {
      saveData(STORAGE_KEYS.orderList, []);
    }
    message.textContent = "Thank you, " + form.name.value.trim().split(" ")[0] + "! Your " +
      (type === "pre-order" ? "pre-order request" : "question") +
      " was sent. We will reply to " + form.email.value.trim() + " within one business day.";
    message.hidden = false;
    form.items.value = "";
    form.allergies.value = "";
    form["pickup-date"].value = "";
    form.querySelectorAll('input[name="request-type"]').forEach(function (radio) {
      radio.checked = false;
    });
    document.getElementById("prefill-note").hidden = true;
    message.focus();
  });
}

/* ---------- Start ---------- */

function init() {
  setUpOrderList();
  setUpFilter();
  setUpForm();
}

document.addEventListener("DOMContentLoaded", init);
