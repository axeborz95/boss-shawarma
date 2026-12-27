const tabs = document.getElementById("tabs");
const grid = document.getElementById("menu-grid");
const orderItems = document.getElementById("order-items");
const total = document.getElementById("total");
const clear = document.getElementById("clear");
const barCount = document.getElementById("bar-count");
const barTotal = document.getElementById("bar-total");
const STORAGE_KEY = "boss-shawarma-cart-v1";
const allItems = new Map(MENU.flatMap(group => group.items.map(item => [item.id, item])));
const order = new Map();
let active = MENU[0].id;
const money = value => new Intl.NumberFormat("ru-RU").format(value) + " ₽";

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// Порядок добавок всегда одинаковый, поэтому одинаковые заказы объединяются.
function makeLine(item, selected, quantity) {
  const extras = (item.extras || []).filter(extra => selected.includes(extra.id)).map(extra => extra.id);
  const key = JSON.stringify([item.id, extras]);
  return { key, itemId: item.id, extras, quantity };
}

function unitPrice(line) {
  const item = allItems.get(line.itemId);
  return item.price + (item.extras || []).reduce((sum, extra) => sum + (line.extras.includes(extra.id) ? extra.price : 0), 0);
}

function saveOrder() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...order.values()]));
  } catch (_) {
    // При недоступном хранилище корзина продолжает работать до закрытия страницы.
  }
}

function loadOrder() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) throw new Error("Invalid cart");
    const restored = new Map();
    for (const entry of saved) {
      if (!entry || typeof entry !== "object") throw new Error("Invalid line");
      const item = allItems.get(entry.itemId);
      if (!item || !Array.isArray(entry.extras) || !Number.isSafeInteger(entry.quantity) || entry.quantity < 1 || !Number.isSafeInteger(entry.quantity * unitPrice({ itemId: item.id, extras: entry.extras }))) throw new Error("Invalid line");
      // В старом комбо мясо не выбирали. Сохраняем такую строку с курицей.
      if (item.id === "combo-shawarma" && !entry.extras.some(id => COMBO_MEATS.some(meat => meat.id === id))) {
        entry.extras = [...entry.extras, "meat-chicken"];
      }
      const allowed = new Set((item.extras || []).map(extra => extra.id));
      if (entry.extras.some(id => !allowed.has(id)) || new Set(entry.extras).size !== entry.extras.length) throw new Error("Invalid extras");
      if ((item.choices || []).some(group => group.options.filter(option => entry.extras.includes(option.id)).length !== 1)) throw new Error("Invalid choice");
      const line = makeLine(item, entry.extras, entry.quantity);
      if (restored.has(line.key)) throw new Error("Duplicate line");
      restored.set(line.key, line);
    }
    restored.forEach((line, key) => order.set(key, line));
  } catch (_) {
    order.clear();
    saveOrder();
  }
}

function renderMenu() {
  tabs.replaceChildren();
  grid.replaceChildren();
  MENU.forEach(group => {
    const tab = element("button", "tab", group.title);
    tab.type = "button";
    tab.setAttribute("aria-pressed", String(group.id === active));
    tab.addEventListener("click", () => {
      active = group.id;
      renderMenu();
      tabs.querySelector('[aria-pressed="true"]').focus();
    });
    tabs.append(tab);
  });
  const group = MENU.find(entry => entry.id === active);
  group.items.forEach(item => {
    const card = element("article", "card");
    const photo = element("img", "scene");
    photo.src = item.photo;
    photo.alt = "";
    photo.loading = "lazy";
    card.append(photo, element("h3", "", item.name));
    if (item.description) card.append(element("p", "", item.description));

    const checks = [];
    const selections = [];
    const price = element("strong", "", money(item.price));
    if (item.extras && !item.choices) {
      const field = element("fieldset", "extras");
      field.append(element("legend", "", "Добавки к шаурме"));
      item.extras.forEach(extra => {
        const label = element("label", "extra");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.value = extra.id;
        checks.push(input);
        label.append(input, element("span", "", extra.name + " · " + money(extra.price)));
        input.addEventListener("change", () => {
          const selected = checks.filter(check => check.checked).map(check => check.value);
          price.textContent = money(unitPrice(makeLine(item, selected, 1)));
        });
        field.append(label);
      });
      card.append(field);
    }
    if (item.choices) {
      const field = element("div", "combo-choices");
      item.choices.forEach(group => {
        const label = element("label", "combo-choice", group.title);
        const select = document.createElement("select");
        group.options.forEach(option => {
          const entry = element("option", "", option.name);
          entry.value = option.id;
          select.append(entry);
        });
        select.value = group.options[0].id;
        selections.push(select);
        label.append(select);
        field.append(label);
      });
      card.append(field);
    }
    const bottom = element("div", "card-bottom");
    const add = element("button", "add", "+ В корзину");
    add.type = "button";
    add.setAttribute("aria-label", "Добавить в корзину: " + item.name);
    add.addEventListener("click", () => {
      const selected = [...checks.filter(check => check.checked).map(check => check.value), ...selections.map(select => select.value)];
      const line = makeLine(item, selected, 1);
      const existing = order.get(line.key);
      if (existing && !Number.isSafeInteger((existing.quantity + 1) * unitPrice(existing))) return;
      if (existing) existing.quantity++;
      else order.set(line.key, line);
      updateOrder();
      pulseCart();
      add.textContent = "Добавлено ✓";
      window.setTimeout(() => { add.textContent = "+ В корзину"; }, 900);
    });
    bottom.append(price, add);
    card.append(bottom);
    grid.append(card);
  });
}

function updateOrder() {
  resetCheckoutNotice();
  saveOrder();
  renderOrder();
}

function changeQuantity(key, delta) {
  const line = order.get(key);
  if (!line) return;
  const next = line.quantity + delta;
  if (next < 1) order.delete(key);
  else if (Number.isSafeInteger(next * unitPrice(line))) line.quantity = next;
  updateOrder();
}

function renderOrder() {
  orderItems.replaceChildren();
  let sum = 0;
  if (!order.size) orderItems.append(element("p", "hint", "Корзина пока пуста. Добавь блюда из меню."));
  order.forEach((line, key) => {
    const item = allItems.get(line.itemId);
    const amount = unitPrice(line) * line.quantity;
    sum += amount;
    const row = element("div", "cart-line");
    const info = element("div", "cart-info");
    info.append(element("strong", "", item.name));
    if (line.extras.length) {
      const names = (item.extras || []).filter(extra => line.extras.includes(extra.id)).map(extra => extra.name);
      info.append(element("div", "hint", names.join(", ")));
    }
    info.append(element("div", "line-total", "По строке: " + money(amount)));
    const controls = element("div", "quantity");
    function control(label, text, action) {
      const button = element("button", "", text);
      button.type = "button";
      button.setAttribute("aria-label", label + ": " + item.name);
      button.addEventListener("click", () => {
        action();
        const sameRow = [...orderItems.querySelectorAll(".cart-line")].find(el => el.dataset.key === key);
        const next = sameRow && [...sameRow.querySelectorAll("button")].find(el => el.textContent === text);
        if (next) next.focus();
        else document.getElementById("cart-title").focus();
      });
      return button;
    }
    controls.append(
      control("Уменьшить количество", "−", () => changeQuantity(key, -1)),
      element("span", "", String(line.quantity)),
      control("Увеличить количество", "+", () => changeQuantity(key, 1)),
      control("Удалить", "Удалить", () => { order.delete(key); updateOrder(); })
    );
    row.dataset.key = key;
    row.append(info, controls);
    orderItems.append(row);
  });
  total.textContent = money(sum);
  barCount.textContent = String(order.size);
  document.getElementById("bar-label").textContent = positionLabel(order.size);
  barTotal.textContent = money(sum);
  clear.disabled = order.size === 0;
}

clear.addEventListener("click", () => { order.clear(); updateOrder(); });
document.getElementById("open-cart").addEventListener("click", () => {
  document.getElementById("order").scrollIntoView({ behavior: "smooth" });
  document.getElementById("cart-title").focus({ preventScroll: true });
});
loadOrder();
renderMenu();
renderOrder();

// Оформление заказа
const checkout = document.getElementById("checkout");
const customerName = document.getElementById("customer-name");
const address = document.getElementById("address");
const addressField = document.getElementById("address-field");
const comment = document.getElementById("comment");
const checkoutMessage = document.getElementById("checkout-message");
const telegramHelp = document.getElementById("telegram-help");
const telegramLink = document.getElementById("telegram-link");
const copyFallback = document.getElementById("copy-fallback");

function deliveryMethod() {
  return checkout.querySelector('input[name="delivery"]:checked').value;
}

function resetCheckoutNotice() {
  checkoutMessage.textContent = "";
  telegramHelp.hidden = true;
  copyFallback.hidden = true;
}

function updateAddress() {
  const delivery = deliveryMethod() === "delivery";
  addressField.hidden = !delivery;
  address.disabled = !delivery;
  address.required = delivery;
}

function validateCheckout() {
  resetCheckoutNotice();
  if (!order.size) {
    checkoutMessage.textContent = "Корзина пуста. Сначала добавьте хотя бы одну позицию из меню.";
    return false;
  }
  if (!customerName.value.trim()) {
    checkoutMessage.textContent = "Укажите имя.";
    customerName.focus();
    return false;
  }
  if (deliveryMethod() === "delivery" && !address.value.trim()) {
    checkoutMessage.textContent = "Укажите адрес для доставки.";
    address.focus();
    return false;
  }
  return true;
}

function buildOrderText() {
  const lines = [];
  let sum = 0;
  order.forEach(line => {
    const item = allItems.get(line.itemId);
    const extras = (item.extras || []).filter(extra => line.extras.includes(extra.id));
    const amount = unitPrice(line) * line.quantity;
    sum += amount;
    const additions = extras.length ? " (" + extras.map(extra => extra.price ? extra.name + " +" + money(extra.price) : extra.name).join(", ") + ")" : "";
    lines.push("• " + item.name + additions + " × " + line.quantity + " — " + money(amount));
  });
  const delivery = deliveryMethod() === "delivery";
  lines.push("", "Итого: " + money(sum), "Имя: " + customerName.value.trim(),
    "Получение: " + (delivery ? "Доставка" : "Самовывоз"),
    "Адрес: " + (delivery ? address.value.trim() : "—"),
    "Комментарий: " + (comment.value.trim() || "—"));
  if (delivery) lines.push("", "Ожидайте доставки.");
  return lines.join("\n");
}

checkout.addEventListener("change", () => { updateAddress(); resetCheckoutNotice(); });
checkout.addEventListener("input", resetCheckoutNotice);
checkout.addEventListener("submit", event => {
  event.preventDefault();
  if (!validateCheckout()) return;
  const text = buildOrderText();
  const url = "https://t.me/axbor95?text=" + encodeURIComponent(text);
  document.getElementById("order-thanks").textContent = "Заказ подготовлен. Проверьте текст в Telegram.";
  telegramLink.href = url;
  telegramHelp.hidden = false;
  window.open(url, "_blank", "noopener,noreferrer");
});

document.getElementById("copy-order").addEventListener("click", async () => {
  if (!validateCheckout()) return;
  const text = buildOrderText();
  try {
    if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard unavailable");
    await navigator.clipboard.writeText(text);
    checkoutMessage.textContent = "Заказ скопирован. Вставьте текст в чат Telegram.";
  } catch (_) {
    copyFallback.value = text;
    copyFallback.hidden = false;
    copyFallback.focus();
    copyFallback.select();
    checkoutMessage.textContent = "Выделите и скопируйте текст заказа вручную.";
  }
});

// Заголовки появляются при прокрутке. Без поддержки наблюдателя всё видно сразу.
if (typeof IntersectionObserver !== "undefined" && typeof matchMedia === "function" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.remove("will-reveal");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll(".menu-section h2, .order-section h2, .contacts h2").forEach(heading => {
    if (heading.getBoundingClientRect().top > window.innerHeight) {
      heading.classList.add("reveal-heading", "will-reveal");
      observer.observe(heading);
    }
  });
}

function pulseCart() {
  if (typeof matchMedia !== "function" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  [total, barTotal].forEach(node => {
    if (typeof node.animate === "function") {
      node.animate([{ opacity: .55 }, { opacity: 1 }], { duration: 280, easing: "ease-out" });
    }
  });
}

function positionLabel(count) {
  const last = count % 10, lastTwo = count % 100;
  if (last === 1 && lastTwo !== 11) return "позиция";
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return "позиции";
  return "позиций";
}

// Браузер может восстановить выбранный способ получения после загрузки страницы.
updateAddress();
if (typeof window.addEventListener === "function") {
  window.addEventListener("pageshow", updateAddress);
}
