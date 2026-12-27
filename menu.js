// Меню, фотографии и добавки редактируются здесь. Цены указаны в рублях.
const SHAWARMA_EXTRAS = [
  { id: "cheese", name: "Сыр", price: 30 },
  { id: "hot", name: "Острый соус", price: 30 },
  { id: "jalapeno", name: "Халапеньо", price: 30 },
  { id: "no-onion", name: "Без лука", price: 0 }
];

const COMBO_MEATS = [
  { id: "meat-chicken", name: "Шаурма с курицей", price: 0 },
  { id: "meat-beef", name: "Шаурма с говядиной", price: 0 }
];
const COMBO_DRINKS = [
  { id: "drink-cola", name: "Кола", price: 0 },
  { id: "drink-fanta", name: "Фанта", price: 0 },
  { id: "drink-sprite", name: "Спрайт", price: 0 }
];
const COMBO_POTATOES = [
  { id: "potato-fries", name: "Картошка фри", price: 0 },
  { id: "potato-wedges", name: "Картошка по-деревенски", price: 0 }
];

const MENU = [
  { id: "shawarma", title: "Шаурма", items: [
    { id: "classic", photo: "images/classic.jpg", name: "Шаурма классическая", description: "Классическая шаурма в лаваше.", price: 220, extras: SHAWARMA_EXTRAS },
    { id: "beef-wrap", photo: "images/beef.jpg", name: "Шаурма с говядиной", description: "Шаурма с говядиной в лаваше.", price: 280, extras: SHAWARMA_EXTRAS },
    { id: "cheese-wrap", photo: "images/cheese.jpg", name: "Шаурма в сырном лаваше", description: "Шаурма в сырном лаваше.", price: 300, extras: SHAWARMA_EXTRAS }
  ]},
  { id: "snacks", title: "Закуски", items: [
    { id: "fries", photo: "images/fries.jpg", name: "Картошка фри", description: "", price: 150 },
    { id: "wedges", photo: "images/wedges.jpg", name: "Картошка по-деревенски", description: "", price: 150 },
    { id: "shashlik", photo: "images/shashlik.jpg", name: "Шашлык", description: "", price: 300 },
    { id: "lavash", photo: "images/lavash.jpg", name: "Лаваш", description: "", price: 50 }
  ]},
  { id: "drinks", title: "Напитки", items: [
    { id: "cola", photo: "images/cola.jpg", name: "Кола", description: "", price: 150 },
    { id: "fanta", photo: "images/fanta.jpg", name: "Фанта", description: "", price: 150 },
    { id: "sprite", photo: "images/sprite.jpg", name: "Спрайт", description: "", price: 150 }
  ]},
  { id: "combos", title: "Комбо", items: [
    { id: "combo-shawarma", photo: "images/hero.jpg", name: "Комбо с шаурмой",
      description: "Шаурма 200 ₽, фри 100 ₽ и напиток 100 ₽.",
      price: 400, extras: [...COMBO_MEATS, ...COMBO_DRINKS],
      choices: [{ title: "Шаурма", options: COMBO_MEATS }, { title: "Напиток", options: COMBO_DRINKS }] },
    { id: "combo-shashlik", photo: "images/shashlik.jpg", name: "Комбо с шашлыком",
      description: "Шашлык 250 ₽, картошка 100 ₽ и напиток 100 ₽.",
      price: 450, extras: [...COMBO_POTATOES, ...COMBO_DRINKS],
      choices: [{ title: "Картошка", options: COMBO_POTATOES }, { title: "Напиток", options: COMBO_DRINKS }] },
    { id: "combo-feast", photo: "images/hero.jpg", name: "Комбо с шаурмой и шашлыком",
      description: "Шаурма 200 ₽, шашлык 270 ₽, картошка 120 ₽ и напиток 100 ₽.",
      price: 690, extras: [...COMBO_MEATS, ...COMBO_POTATOES, ...COMBO_DRINKS],
      choices: [{ title: "Шаурма", options: COMBO_MEATS }, { title: "Картошка", options: COMBO_POTATOES },
        { title: "Напиток", options: COMBO_DRINKS }] }
  ]}
];
// Фотографии еды и напитков с Pexels. Фото иллюстративные.
// ID фото: 6416559, 8272619, 24513374, 31748663, 20607941, 9706990, 6920724, 4161715, 34318137.
