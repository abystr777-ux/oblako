const menu = document.querySelector(".menu-toggle");
const nav = document.querySelector("#nav");
const form = document.querySelector("#booking-form");
const sofaField = document.querySelector("#sofa-field");
const status = form.querySelector(".form-status");
const confirmation = document.querySelector(".confirmation");
const selectedPrice = document.querySelector("#selected-price");
const priceCards = new Map([...document.querySelectorAll(".service-card")].map(card => [card.dataset.item, card]));
const picker = document.querySelector("#picker");
const trigger = document.querySelector(".picker-trigger");
const furniture = form.elements.furniture;
const picture = document.querySelector("#current-picture");
const currentItem = document.querySelector("#current-item");
const nativeControl = document.querySelector("#native-furniture");
const usePicker = typeof picker.showModal === "function";
if (usePicker) {
  nativeControl.hidden = true;
  furniture.required = false;
  document.querySelector(".visual-choice").hidden = false;
  trigger.addEventListener("click", () => {
    picker.showModal();
    (picker.querySelector('[aria-pressed="true"]') || picker.querySelector("[data-choice]")).focus();
  });
  picker.querySelector(".picker-close").addEventListener("click", () => picker.close());
  picker.addEventListener("click", event => {
    const choice = event.target.closest("[data-choice]");
    if (choice) {
      furniture.value = choice.dataset.choice;
      updateSofaField();
      status.textContent = "";
      picker.close();
    } else if (event.target === picker) {
      const box = picker.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) picker.close();
    }
  });
}

function showMenu(open) {
  nav.classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
}
menu.addEventListener("click", () => showMenu(!nav.classList.contains("open")));
document.addEventListener("click", event => {
  if (!event.target.closest(".menu-toggle") && (!nav.contains(event.target) || event.target.closest("a"))) showMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    showMenu(false);
    menu.focus();
  }
});

function updateSofaField() {
  const isSofa = form.elements.furniture.value === "sofa";
  const card = priceCards.get(form.elements.furniture.value);
  currentItem.textContent = card ? furniture.selectedOptions[0].textContent : "Выберите мебель";
  picture.src = card ? card.querySelector("img").getAttribute("src") : "assets/sofa.webp";
  picker.querySelectorAll("[data-choice]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.choice === furniture.value));
  });
  selectedPrice.hidden = !card;
  if (card) {
    const scope = card.querySelector(".service-copy p").textContent;
    const price = card.querySelector(".service-price b").textContent;
    selectedPrice.textContent = scope + " — от " + price;
  }
  sofaField.hidden = !isSofa;
  form.elements.sofa.disabled = !isSofa;
  form.elements.sofa.required = isSofa;
  if (!isSofa) form.elements.sofa.value = "";
}
form.elements.furniture.addEventListener("change", updateSofaField);
function showForm() {
  confirmation.hidden = true;
  form.hidden = false;
  status.textContent = "";
}
document.querySelectorAll('a[href="#request"]').forEach(link => {
  link.addEventListener("click", () => {
    showForm();
    if (link.dataset.item) {
      form.elements.furniture.value = link.dataset.item;
      updateSofaField();
    }
  });
});
confirmation.querySelector("button").addEventListener("click", () => {
  showForm();
  form.elements.name.focus();
});
form.addEventListener("input", event => {
  event.target.setCustomValidity?.("");
  status.textContent = "";
});
let lastSubmission;
form.addEventListener("submit", async event => {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  if (button.disabled) return;
  if (!furniture.value && usePicker) {
    status.textContent = "Выберите мебель, которую нужно почистить.";
    trigger.click();
    return;
  }
  const values = Object.fromEntries(new FormData(form));
  const digits = values.phone.replace(/[^0-9]/g, "");
  if (!values.name.trim()) form.elements.name.setCustomValidity("Введите ваше имя.");
  if (!/^[+\d()\s-]+$/.test(values.phone) || !/^([78]\d{10}|\d{10})$/.test(digits)) {
    form.elements.phone.setCustomValidity("Введите номер из 10 цифр или 11 цифр с 7 или 8.");
  }
  if (!form.reportValidity()) return;
  const content = JSON.stringify(values);
  if (lastSubmission?.content !== content) {
    lastSubmission = {content, id: crypto.randomUUID()};
  }
  button.disabled = true;
  status.textContent = "Отправляем заявку…";
  try {
    const response = await fetch("/api/bookings", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({...values, id: lastSubmission.id})
    });
    if (response.status !== 201) throw new Error();
    form.reset();
    updateSofaField();
    form.hidden = true;
    confirmation.hidden = false;
    confirmation.focus();
    lastSubmission = undefined;
  } catch {
    status.textContent = "Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз. Поля сохранены в форме.";
  } finally {
    button.disabled = false;
  }
});
updateSofaField();

if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.animate([
        {opacity: .3, transform: "translateY(12px)"},
        {opacity: 1, transform: "translateY(0)"}
      ], {duration: 650, easing: "cubic-bezier(.2,.7,.25,1)"});
      reveal.unobserve(entry.target);
    }
  }, {threshold: .08});
  document.querySelectorAll(".section-head, .service-card, .process-image, .steps li, blockquote, .booking-info, .form-area").forEach(element => reveal.observe(element));
}
