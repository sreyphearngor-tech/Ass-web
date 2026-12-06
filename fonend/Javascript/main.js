const CART_KEY = "tastehub_cart";
const FAVORITES_KEY = "tastehub_favorites";
const REVIEWS_KEY = "tastehub_reviews";
const SELECTED_DISH_KEY = "tastehub_selected_dish";
const DISCOUNTED_DISH_IDS = new Set(["ramen", "sushi"]);
const DISCOUNT_PERCENT = 28;
const NUTRITION_BY_DISH = {
  "terk-kreoung": { calories: 460, protein: 28, carbs: 56, fat: 12, sodium: 850 },
  "kuy-teav": { calories: 420, protein: 24, carbs: 60, fat: 8, sodium: 1050 },
  "beef-lok-lak": { calories: 520, protein: 34, carbs: 48, fat: 19, sodium: 900 },
  "fish-amok": { calories: 410, protein: 31, carbs: 35, fat: 16, sodium: 720 },
  "udon": { calories: 480, protein: 18, carbs: 75, fat: 12, sodium: 1200 },
  "tempura": { calories: 520, protein: 15, carbs: 54, fat: 27, sodium: 900 },
  "takoyaki": { calories: 430, protein: 19, carbs: 48, fat: 18, sodium: 960 },
  "sushi": { calories: 420, protein: 20, carbs: 62, fat: 9, sodium: 780 },
  "ramen": { calories: 650, protein: 28, carbs: 78, fat: 24, sodium: 1600 },
  "chicken-katsu": { calories: 680, protein: 35, carbs: 62, fat: 30, sodium: 1100 },
  "dumplings": { calories: 450, protein: 21, carbs: 52, fat: 17, sodium: 950 },
  "tteokbokki": { calories: 520, protein: 11, carbs: 95, fat: 8, sodium: 1300 },
  "kimbap": { calories: 430, protein: 16, carbs: 64, fat: 12, sodium: 800 },
  "hobakjuk": { calories: 250, protein: 4, carbs: 58, fat: 1, sodium: 160 },
  "gamjatang": { calories: 580, protein: 38, carbs: 30, fat: 34, sodium: 1400 },
  "classic-lemonade": { calories: 130, protein: 0, carbs: 33, fat: 0, sodium: 15 },
  "watermelon-lemonade": { calories: 145, protein: 0, carbs: 36, fat: 0, sodium: 15 },
  "raspberry-lemonade": { calories: 150, protein: 0, carbs: 38, fat: 0, sodium: 10 },
  "peach-lemonade": { calories: 155, protein: 0, carbs: 39, fat: 0, sodium: 10 },
  "passion-fruit-lemonade": { calories: 160, protein: 0, carbs: 40, fat: 0, sodium: 10 },
  "mango-lemonade": { calories: 165, protein: 0, carbs: 42, fat: 0, sodium: 10 },
  "lychee-lemonade": { calories: 158, protein: 0, carbs: 40, fat: 0, sodium: 12 },
  "green-apple-lemonade": { calories: 150, protein: 0, carbs: 38, fat: 0, sodium: 15 }
};
const AUTH_API_BASE = window.TASTEHUB_AUTH_API_BASE ||
  `${window.location.protocol}//${window.location.hostname}:5501`;

if (window.location.pathname.split("/").pop() === "Detailpape.html") {
  if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
  const resetDetailScroll = () => {
    window.requestAnimationFrame(() => window.requestAnimationFrame(() => window.scrollTo(0, 0)));
  };
  window.addEventListener("pageshow", resetDetailScroll);
  window.addEventListener("load", resetDetailScroll, { once: true });
}

function getCart() {
  return JSON.parse(localStorage.getItem(CART_KEY)) || [];
}

function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateBadge();
}

function addToCart(item, qty = 1) {
  const cart = getCart();
  const found = cart.find(i => i.id === item.id);
  if (found) found.qty += qty;
  else cart.push({ ...item, qty });
  saveCart(cart);
}

function updateQty(id, delta) {
  const cart = getCart().map(i =>
    i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i
  );
  saveCart(cart);
}

function removeFromCart(id) {
  saveCart(getCart().filter(i => i.id !== id));
}

function getTotals() {
  const cart = getCart();
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discount = cart.reduce((sum, item) =>
    sum + (item.price - getUnitPrice(item)) * item.qty, 0
  );
  const delivery = subtotal > 0 ? 1 : 0;
  return { subtotal, discount, delivery, total: subtotal - discount + delivery };
}

function updateBadge() {
  const count = getCart().length;
  document.querySelectorAll(".cart-link").forEach(link => {
    const badge = link.querySelector(".badge");
    if (badge) badge.textContent = count;
    link.setAttribute("aria-label", `View cart with ${count} different ${count === 1 ? "dish" : "dishes"}`);
  });
}

function getFavorites() {
  const favorites = JSON.parse(localStorage.getItem(FAVORITES_KEY) || "[]");
  return Array.isArray(favorites) ? favorites : [];
}

function getDishFromCard(card) {
  const addButton = card.querySelector("[data-add]");
  const image = card.querySelector("img");
  if (!addButton || !image) return null;

  return {
    id: addButton.dataset.id,
    name: addButton.dataset.name,
    price: parseFloat(addButton.dataset.price),
    img: addButton.dataset.img || image.getAttribute("src"),
    category: card.dataset.category || ""
  };
}

function getDiscountPercent(dish) {
  return DISCOUNTED_DISH_IDS.has(dish.id) ? DISCOUNT_PERCENT : 0;
}

function getUnitPrice(dish) {
  const discountPercent = getDiscountPercent(dish);
  return discountPercent
    ? Math.round(dish.price * (1 - discountPercent / 100) * 100) / 100
    : dish.price;
}

function renderPrice(element, dish) {
  if (!element) return;
  const discountPercent = getDiscountPercent(dish);
  if (!discountPercent) {
    element.textContent = `$${Number(dish.price).toFixed(2)}`;
    return;
  }

  const original = document.createElement("span");
  original.className = "old-price";
  original.textContent = `$${Number(dish.price).toFixed(2)}`;

  const discounted = document.createElement("span");
  discounted.className = "sale-price";
  discounted.textContent = `$${getUnitPrice(dish).toFixed(2)}`;

  const badge = document.createElement("span");
  badge.className = "discount-tag";
  badge.textContent = `${discountPercent}% OFF`;
  element.replaceChildren(original, discounted, badge);
}

function updateDishPriceDisplays() {
  document.querySelectorAll(".dish[data-category]").forEach(card => {
    const dish = getDishFromCard(card);
    if (dish) renderPrice(card.querySelector(".price"), dish);
  });
}

function updateFavoriteUI() {
  const favorites = getFavorites();
  const count = document.getElementById("favorite-count");
  if (count) {
    count.textContent = favorites.length;
    count.hidden = favorites.length === 0;
  }

  document.querySelectorAll("[data-favorite]").forEach(button => {
    const card = button.closest(".dish");
    const dish = button.dataset.id
      ? { id: button.dataset.id }
      : card && getDishFromCard(card);
    if (!dish) return;

    const isFavorite = favorites.some(item => item.id === dish.id);
    button.textContent = isFavorite ? "♥" : "♡";
    button.setAttribute("aria-pressed", String(isFavorite));
    button.setAttribute("aria-label", `${isFavorite ? "Remove" : "Add"} ${button.dataset.name || (card && card.dataset.name) || "dish"} ${isFavorite ? "from" : "to"} favorites`);
  });
}

async function getAuthSession() {
  const response = await fetch(`${AUTH_API_BASE}/api/auth/session`, {
    credentials: "include",
    headers: { Accept: "application/json" }
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error(`Authentication service returned ${response.status}.`);
  const result = await response.json();
  return result.user;
}

function updateProfileUI(user) {
  document.querySelectorAll(".avatar").forEach(profile => {
    profile.replaceChildren();
    if (user && user.picture) {
      const image = document.createElement("img");
      image.src = user.picture;
      image.alt = "";
      image.referrerPolicy = "no-referrer";
      profile.append(image);
    } else {
      profile.textContent = "👤";
    }

    profile.href = user ? "Profilepage.html" : "Loginpage.html?next=Profilepage.html";
    profile.title = user ? `${user.name} (${user.email})` : "Log in";
    profile.setAttribute("aria-label", user ? `Open profile for ${user.name}` : "Log in to view your profile");
  });
}

function redirectToLogin(page) {
  window.location.replace(`Loginpage.html?next=${encodeURIComponent(page)}`);
}

function renderAccountProfile(user) {
  const content = document.getElementById("profile-content");
  if (!content) return;

  const name = user.name || user.email;
  document.getElementById("profile-name").textContent = name;
  document.getElementById("profile-email").textContent = user.email;
  document.getElementById("profile-detail-name").textContent = name;
  document.getElementById("profile-detail-email").textContent = user.email;

  const avatar = document.getElementById("profile-image");
  if (user.picture) {
    const image = document.createElement("img");
    image.src = user.picture;
    image.alt = "";
    image.referrerPolicy = "no-referrer";
    avatar.replaceChildren(image);
  } else {
    avatar.textContent = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  }

  content.hidden = false;
  document.getElementById("profile-loading").hidden = true;
}

async function initializeAuthentication() {
  const protectedPages = ["Checkoutpage.html", "Paymentpage.html", "Orderpage.html", "Profilepage.html"];
  const page = window.location.pathname.split("/").pop();
  try {
    const user = await getAuthSession();
    updateProfileUI(user);
    if (protectedPages.includes(page) && !user) redirectToLogin(page);
    if (user && page === "Profilepage.html") renderAccountProfile(user);
  } catch (error) {
    console.error("Could not check the Yummy KH sign-in session:", error);
    if (protectedPages.includes(page)) redirectToLogin(page);
  }
}

window.TasteHubAuth = { apiBase: AUTH_API_BASE, getSession: getAuthSession };

document.addEventListener("DOMContentLoaded", () => {
  const logoutButton = document.getElementById("logout-button");
  if (!logoutButton) return;

  logoutButton.addEventListener("click", async () => {
    const error = document.getElementById("profile-error");
    logoutButton.disabled = true;
    error.textContent = "";
    try {
      const response = await fetch(`${AUTH_API_BASE}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: { Accept: "application/json" }
      });
      if (!response.ok) throw new Error(`Sign-out failed (${response.status}).`);
      window.location.replace("Mainpage.html");
    } catch (exception) {
      console.error("Could not sign out of Yummy KH:", exception);
      error.textContent = exception.message || "Could not sign out. Please try again.";
      logoutButton.disabled = false;
    }
  });
});

if (window.location.pathname.split("/").pop() !== "Loginpage.html") initializeAuthentication();

function saveSelectedDish(dish) {
  localStorage.setItem(SELECTED_DISH_KEY, JSON.stringify(dish));
}

// Any element with data-add (on a product card) adds that product to the cart
document.addEventListener("click", e => {
  const btn = e.target.closest("[data-add]");
  if (!btn) return;
  e.preventDefault();
  addToCart({
    id: btn.dataset.id,
    name: btn.dataset.name,
    price: parseFloat(btn.dataset.price),
    img: btn.dataset.img
  });
  const original = btn.textContent;
  btn.textContent = "Added ✓";
  setTimeout(() => (btn.textContent = original), 1200);
});

document.addEventListener("click", e => {
  const promoLink = e.target.closest("[data-promo-dish]");
  if (promoLink) {
    const card = [...document.querySelectorAll(".dish[data-category]")].find(item =>
      getDishFromCard(item).id === promoLink.dataset.promoDish
    );
    const dish = card && getDishFromCard(card);
    if (dish) saveSelectedDish(dish);
    return;
  }

  const favoriteButton = e.target.closest("[data-favorite]");
  if (favoriteButton) {
    const card = favoriteButton.closest(".dish");
    const dish = favoriteButton.dataset.id
      ? {
          id: favoriteButton.dataset.id,
          name: favoriteButton.dataset.name,
          price: parseFloat(favoriteButton.dataset.price),
          img: favoriteButton.dataset.img
        }
      : card && getDishFromCard(card);
    if (!dish) return;

    const favorites = getFavorites();
    const existingIndex = favorites.findIndex(item => item.id === dish.id);
    if (existingIndex === -1) favorites.push(dish);
    else favorites.splice(existingIndex, 1);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    updateFavoriteUI();
    updateDishPriceDisplays();
    renderFavorites();
    e.preventDefault();
    e.stopPropagation();
    return;
  }

  const detailLink = e.target.closest("[data-open-dish]");
  if (detailLink) {
    const card = detailLink.closest(".dish");
    const dish = card && getDishFromCard(card);
    if (dish) saveSelectedDish(dish);
    return;
  }

  const dishCard = e.target.closest(".dish[data-category]");
  if (dishCard && !e.target.closest("button, a")) {
    const dish = getDishFromCard(dishCard);
    if (!dish) return;
    saveSelectedDish(dish);
    window.location.href = `Detailpape.html?id=${encodeURIComponent(dish.id)}`;
  }
});

function renderFavorites() {
  const list = document.getElementById("favorite-items");
  const empty = document.getElementById("favorites-empty");
  if (!list) return;

  const favorites = getFavorites();
  list.replaceChildren();
  if (empty) empty.hidden = favorites.length > 0;

  favorites.forEach(dish => {
    const card = document.createElement("article");
    card.className = "dish card";
    card.dataset.category = dish.category || "";
    card.dataset.name = dish.name;

    const favoriteButton = document.createElement("button");
    favoriteButton.className = "favorite-toggle";
    favoriteButton.type = "button";
    favoriteButton.dataset.favorite = "";
    favoriteButton.dataset.id = dish.id;
    favoriteButton.dataset.name = dish.name;
    favoriteButton.dataset.price = dish.price;
    favoriteButton.dataset.img = dish.img;
    favoriteButton.setAttribute("aria-pressed", "true");
    favoriteButton.setAttribute("aria-label", `Remove ${dish.name} from favorites`);
    favoriteButton.textContent = "♥";
    card.append(favoriteButton);

    const detailUrl = `Detailpape.html?id=${encodeURIComponent(dish.id)}`;
    const imageLink = document.createElement("a");
    imageLink.href = detailUrl;
    imageLink.dataset.openDish = "";
    const image = document.createElement("img");
    image.src = dish.img;
    image.alt = dish.name;
    imageLink.append(image);
    card.append(imageLink);

    const title = document.createElement("h3");
    const titleLink = document.createElement("a");
    titleLink.href = detailUrl;
    titleLink.dataset.openDish = "";
    titleLink.textContent = dish.name;
    title.append(titleLink);
    card.append(title);

    const category = document.createElement("p");
    category.className = "muted";
    category.textContent = dish.category ? `${dish.category} cuisine` : "Favorite dish";
    card.append(category);

    const bottom = document.createElement("div");
    bottom.className = "dish-bottom";
    const price = document.createElement("span");
    price.className = "price";
    renderPrice(price, dish);
    bottom.append(price);

    const addButton = document.createElement("button");
    addButton.className = "btn";
    addButton.type = "button";
    addButton.dataset.add = "";
    addButton.dataset.id = dish.id;
    addButton.dataset.name = dish.name;
    addButton.dataset.price = dish.price;
    addButton.dataset.img = dish.img;
    addButton.textContent = "+ Add";
    bottom.append(addButton);
    card.append(bottom);
    list.append(card);
  });
  updateFavoriteUI();
  updateDishPriceDisplays();
}

function getDishReviews(dishId) {
  const storedReviews = JSON.parse(localStorage.getItem(REVIEWS_KEY) || "{}");
  if (!storedReviews || typeof storedReviews !== "object" || Array.isArray(storedReviews)) return [];
  const reviews = storedReviews[dishId];
  if (!Array.isArray(reviews)) return [];
  return reviews.filter(review =>
    review &&
    Number.isInteger(Number(review.rating)) &&
    Number(review.rating) >= 1 &&
    Number(review.rating) <= 5 &&
    typeof review.text === "string"
  );
}

function updateDetailRating(dish) {
  const rating = document.getElementById("detail-rating");
  if (!rating) return;
  const reviews = getDishReviews(dish.id);
  if (!reviews.length) {
    rating.textContent = "No reviews yet";
    return;
  }
  const average = reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length;
  rating.textContent = `★ ${average.toFixed(1)} · ${reviews.length} ${reviews.length === 1 ? "review" : "reviews"}`;
}

function renderNutritionTab(panel, dish) {
  const nutrition = NUTRITION_BY_DISH[dish.id];
  if (!nutrition) {
    const unavailable = document.createElement("p");
    unavailable.className = "muted";
    unavailable.textContent = "Nutrition information is not available for this item.";
    panel.append(unavailable);
    return;
  }

  const note = document.createElement("p");
  note.className = "nutrition-note";
  note.textContent = "Approximate values per serving. Recipes and portion sizes vary; confirm ingredients with staff if you have dietary or allergy concerns.";
  panel.append(note);

  const list = document.createElement("dl");
  list.className = "nutrition-grid";
  [
    ["Calories", `${nutrition.calories} kcal`],
    ["Protein", `${nutrition.protein} g`],
    ["Carbohydrates", `${nutrition.carbs} g`],
    ["Fat", `${nutrition.fat} g`],
    ["Sodium", `${nutrition.sodium} mg`]
  ].forEach(([label, value]) => {
    const item = document.createElement("div");
    item.className = "nutrition-item";
    const term = document.createElement("dt");
    term.textContent = label;
    const amount = document.createElement("dd");
    amount.textContent = value;
    item.append(term, amount);
    list.append(item);
  });
  panel.append(list);
}

function renderReviewsTab(panel, dish) {
  const reviews = getDishReviews(dish.id);
  if (!reviews.length) {
    const empty = document.createElement("p");
    empty.className = "muted review-list";
    empty.textContent = "No reviews yet. Be the first to review this item.";
    panel.append(empty);
  } else {
    const list = document.createElement("div");
    list.className = "review-list";
    reviews.slice().reverse().forEach(review => {
      const entry = document.createElement("article");
      entry.className = "review-entry";
      const header = document.createElement("div");
      header.className = "review-entry-head";
      const score = document.createElement("span");
      score.className = "review-entry-rating";
      score.textContent = `${"★".repeat(Number(review.rating))} (${review.rating}/5)`;
      const date = document.createElement("time");
      date.className = "review-entry-date";
      if (review.date) {
        const parsedDate = new Date(review.date);
        if (!Number.isNaN(parsedDate.getTime())) {
          date.dateTime = parsedDate.toISOString();
          date.textContent = parsedDate.toLocaleDateString();
        }
      }
      header.append(score, date);
      const text = document.createElement("p");
      text.textContent = review.text;
      entry.append(header, text);
      list.append(entry);
    });
    panel.append(list);
  }

  const form = document.createElement("form");
  form.className = "review-form";
  const ratingLabel = document.createElement("label");
  ratingLabel.htmlFor = "review-rating";
  ratingLabel.textContent = "Your rating";
  const ratingSelect = document.createElement("select");
  ratingSelect.id = "review-rating";
  ratingSelect.name = "rating";
  ratingSelect.required = true;
  for (let score = 5; score >= 1; score--) {
    const option = document.createElement("option");
    option.value = String(score);
    option.textContent = `${score} out of 5`;
    ratingSelect.append(option);
  }

  const reviewLabel = document.createElement("label");
  reviewLabel.htmlFor = "review-text";
  reviewLabel.textContent = "Your review";
  const reviewInput = document.createElement("textarea");
  reviewInput.id = "review-text";
  reviewInput.name = "review";
  reviewInput.minLength = 3;
  reviewInput.maxLength = 500;
  reviewInput.required = true;
  reviewInput.placeholder = "Share what you liked about this item";

  const submit = document.createElement("button");
  submit.className = "btn";
  submit.type = "submit";
  submit.textContent = "Submit review";
  const status = document.createElement("p");
  status.className = "review-status";
  status.id = "review-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.textContent = "Reviews are saved in this browser only.";
  form.append(ratingLabel, ratingSelect, reviewLabel, reviewInput, submit, status);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const text = reviewInput.value.trim();
    if (text.length < 3) {
      status.textContent = "Write at least 3 characters for your review.";
      reviewInput.focus();
      return;
    }

    try {
      const storedReviews = JSON.parse(localStorage.getItem(REVIEWS_KEY) || "{}");
      if (!storedReviews || typeof storedReviews !== "object" || Array.isArray(storedReviews)) {
        throw new Error("Stored reviews are not in a valid format.");
      }
      const dishReviews = Array.isArray(storedReviews[dish.id]) ? storedReviews[dish.id] : [];
      dishReviews.push({
        rating: Number(ratingSelect.value),
        text,
        date: new Date().toISOString()
      });
      storedReviews[dish.id] = dishReviews;
      localStorage.setItem(REVIEWS_KEY, JSON.stringify(storedReviews));
      renderDetailTab("reviews", dish);
      updateDetailRating(dish);
      const updatedStatus = document.getElementById("review-status");
      if (updatedStatus) updatedStatus.textContent = "Your review was saved in this browser.";
    } catch (error) {
      console.error("Could not save this review:", error);
      status.textContent = "Could not save your review. Check browser storage and try again.";
    }
  });
  panel.append(form);
}

function renderDetailTab(tabName, dish) {
  const panel = document.getElementById("detail-tab-body");
  if (!panel) return;
  const tabs = [...document.querySelectorAll(".tab[data-detail-tab]")];
  tabs.forEach(tab => {
    const active = tab.dataset.detailTab === tabName;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  panel.setAttribute("aria-labelledby", `tab-${tabName}`);
  panel.replaceChildren();

  if (tabName === "reviews") {
    renderReviewsTab(panel, dish);
  } else if (tabName === "nutrition") {
    renderNutritionTab(panel, dish);
  } else {
    const description = document.createElement("p");
    description.textContent = `Our ${dish.name} is freshly prepared and served as part of our ${dish.category || "international"} menu.`;
    panel.append(description);
  }
}

function renderDishDetails() {
  const name = document.getElementById("detail-name");
  if (!name) return;

  const requestedId = new URLSearchParams(window.location.search).get("id");
  const selected = JSON.parse(localStorage.getItem(SELECTED_DISH_KEY) || "null");
  const savedFavorite = requestedId && getFavorites().find(item => item.id === requestedId);
  const dish = selected && (!requestedId || selected.id === requestedId)
    ? selected
    : savedFavorite || null;
  const content = document.getElementById("dish-detail-content");
  const notFound = document.getElementById("dish-not-found");
  if (!dish) {
    if (content) content.hidden = true;
    if (notFound) notFound.hidden = false;
    return;
  }

  document.title = `Yummy KH - ${dish.name}`;
  name.textContent = dish.name;
  document.getElementById("detail-crumb").textContent = dish.name;
  document.getElementById("detail-image").src = dish.img;
  document.getElementById("detail-image").alt = dish.name;
  renderPrice(document.getElementById("detail-price"), dish);
  const discountNote = document.getElementById("detail-discount");
  const discountPercent = getDiscountPercent(dish);
  if (discountNote) {
    discountNote.hidden = !discountPercent;
    discountNote.textContent = discountPercent
      ? `Limited offer: ${discountPercent}% off. You save $${(dish.price - getUnitPrice(dish)).toFixed(2)} per item.`
      : "";
  }
  document.getElementById("detail-description").textContent =
    `Enjoy ${dish.name}, freshly prepared from our ${dish.category || "international"} menu.`;
  const detailTabs = [...document.querySelectorAll(".tab[data-detail-tab]")];
  detailTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => renderDetailTab(tab.dataset.detailTab, dish));
    tab.addEventListener("keydown", event => {
      let nextIndex = index;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % detailTabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index + detailTabs.length - 1) % detailTabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = detailTabs.length - 1;
      else return;

      event.preventDefault();
      detailTabs[nextIndex].focus();
      detailTabs[nextIndex].click();
    });
  });
  renderDetailTab("description", dish);
  updateDetailRating(dish);

  const addButton = document.getElementById("add-to-cart");
  [addButton, document.getElementById("detail-favorite")].forEach(button => {
    button.dataset.id = dish.id;
    button.dataset.name = dish.name;
    button.dataset.price = dish.price;
    button.dataset.img = dish.img;
  });
  if (content) content.hidden = false;
  if (notFound) notFound.hidden = true;
  updateFavoriteUI();
}

function initializePromoCarousel() {
  const carousel = document.getElementById("promo-carousel");
  if (!carousel) return;

  const slides = [...carousel.querySelectorAll(".promo-slide")];
  const dots = [...carousel.querySelectorAll(".promo-dot")];
  if (slides.length < 2 || dots.length !== slides.length) return;

  let activeIndex = 0;
  let timer;
  function showSlide(index) {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const active = slideIndex === activeIndex;
      slide.classList.toggle("active", active);
      slide.setAttribute("aria-hidden", String(!active));
      slide.tabIndex = active ? 0 : -1;
      dots[slideIndex].classList.toggle("active", active);
      dots[slideIndex].setAttribute("aria-pressed", String(active));
    });
  }

  function stopSlideshow() {
    window.clearInterval(timer);
  }

  function startSlideshow() {
    stopSlideshow();
    timer = window.setInterval(() => showSlide(activeIndex + 1), 5000);
  }

  carousel.querySelector(".promo-prev").addEventListener("click", () => {
    showSlide(activeIndex - 1);
    startSlideshow();
  });
  carousel.querySelector(".promo-next").addEventListener("click", () => {
    showSlide(activeIndex + 1);
    startSlideshow();
  });
  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      showSlide(index);
      startSlideshow();
    });
  });
  carousel.addEventListener("mouseenter", stopSlideshow);
  carousel.addEventListener("mouseleave", startSlideshow);
  carousel.addEventListener("focusin", stopSlideshow);
  carousel.addEventListener("focusout", event => {
    if (!carousel.contains(event.relatedTarget)) startSlideshow();
  });
  startSlideshow();
}

document.addEventListener("DOMContentLoaded", updateBadge);

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".dish[data-category]").forEach(card => {
    const dish = getDishFromCard(card);
    if (!dish) return;

    const detailLink = document.createElement("a");
    detailLink.className = "dish-detail-link";
    detailLink.href = `Detailpape.html?id=${encodeURIComponent(dish.id)}`;
    detailLink.dataset.openDish = "";
    detailLink.textContent = "View details →";
    card.append(detailLink);
  });

  const categoryButtons = document.querySelectorAll(".cat");
  const dishes = document.querySelectorAll(".dish[data-category]");
  const searchInput = document.getElementById("dish-search");
  const noResults = document.getElementById("no-results");
  let activeCategory = "all";

  function filterDishes() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    let visibleCount = 0;

    dishes.forEach(dish => {
      const matchesCategory = activeCategory === "all" || dish.dataset.category === activeCategory;
      const matchesSearch = !query || dish.dataset.name.toLowerCase().includes(query);
      const visible = matchesCategory && matchesSearch;
      dish.hidden = !visible;
      if (visible) visibleCount++;
    });

    if (noResults) noResults.hidden = visibleCount !== 0;
  }

  categoryButtons.forEach(button => {
    button.addEventListener("click", () => {
      categoryButtons.forEach(item => item.classList.remove("active"));
      button.classList.add("active");
      activeCategory = button.dataset.category;
      filterDishes();
    });
  });

  if (searchInput) searchInput.addEventListener("input", filterDishes);
  updateDishPriceDisplays();
  updateFavoriteUI();
  renderFavorites();
  renderDishDetails();
  initializePromoCarousel();
});

document.addEventListener("DOMContentLoaded", () => {
  const navbar = document.querySelector(".home-navbar");
  if (!navbar) return;

  const toggle = navbar.querySelector(".home-nav-toggle");
  const panel = navbar.querySelector(".home-nav-panel");
  if (!toggle || !panel) return;

  function closeMenu() {
    navbar.dataset.menuOpen = "false";
    toggle.setAttribute("aria-expanded", "false");
  }

  toggle.addEventListener("click", () => {
    const isOpen = navbar.dataset.menuOpen === "true";
    navbar.dataset.menuOpen = String(!isOpen);
    toggle.setAttribute("aria-expanded", String(!isOpen));
  });

  panel.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", event => {
    if (!navbar.contains(event.target)) closeMenu();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && navbar.dataset.menuOpen === "true") {
      closeMenu();
      toggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 1100) closeMenu();
  });
});
const foodWheel = document.querySelector("#food-wheel");

if (foodWheel) {
  const dishes = [
    ["Beef Lok Lak", "../../../asset/khmerpic/khmerpic/beffloklak.jpg", "#f45e5e"],
    ["Kuy Teav", "../../../asset/khmerpic/khmerpic/kuytev.jpg", "#fc9a63"],
    ["Fish Amok", "../../../asset/khmerpic/khmerpic/ahmok.jpg", "#f56e2e"],
    ["Udon", "../../../asset/khmerpic/japenpic/Udon.jpg", "#94ac20"],
    ["Ramen", "../../../asset/khmerpic/japenpic/Ramen.jpg", "#93ae75"],
    ["Sushi", "../../../asset/khmerpic/japenpic/shusi.jpg", "#f7d297"],
  ];
  const hero = document.querySelector(".foodstop-hero");
  const mainImage = document.querySelector("#food-main-image");
  const dishName = document.querySelector("#food-dish-name");
  let activeIndex = 0;
  foodWheel.innerHTML = dishes.map((dish, index) =>
    '<button type="button" style="--i: ' + index + '" data-index="' + index + '" ' +
    'aria-label="Show ' + dish[0] + '" aria-pressed="false">' +
    '<img src="' + dish[1] + '" alt=""></button>'
  ).join("");
  function selectDish(index) {
    activeIndex = (index + dishes.length) % dishes.length;
    const [name, image, color] = dishes[activeIndex];
    mainImage.src = image;
    mainImage.alt = name;
    dishName.textContent = name;
    hero.style.setProperty("--dish-color", color);
    foodWheel.style.setProperty("--wheel-turn", String(-activeIndex * 60) + "deg");
    foodWheel.querySelectorAll("button").forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === activeIndex));
    });
  }
  foodWheel.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-index]");
    if (button) selectDish(Number(button.dataset.index));
  });
  document.querySelector("#food-prev").addEventListener("click", () => selectDish(activeIndex - 1));
  document.querySelector("#food-next").addEventListener("click", () => selectDish(activeIndex + 1));
  let scrollCooldown = false;
  hero.addEventListener("wheel", (event) => {
    if (Math.abs(event.deltaY) < 8 || scrollCooldown) return;
    event.preventDefault();
    scrollCooldown = true;
    selectDish(activeIndex + (event.deltaY > 0 ? 1 : -1));
    window.setTimeout(() => {
      scrollCooldown = false;
    }, 400);
  }, { passive: false });

  let autoSpinTimer;
  function startAutoSpin() {
    window.clearInterval(autoSpinTimer);
    autoSpinTimer = window.setInterval(() => {
      selectDish(activeIndex + 1);
    }, 3500);
  }

  foodWheel.addEventListener("click", startAutoSpin);
  document.querySelector("#food-prev").addEventListener("click", startAutoSpin);
  document.querySelector("#food-next").addEventListener("click", startAutoSpin);
  hero.addEventListener("wheel", startAutoSpin, { passive: true });

  selectDish(activeIndex);
  startAutoSpin();
}
