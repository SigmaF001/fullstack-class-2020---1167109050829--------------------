const $ = (id) => document.getElementById(id);

const categories = ['ทั้งหมด', 'เมาส์', 'คีย์บอร์ด', 'หูฟัง', 'จอยเกม'];
const icons = ['layout-grid', 'mouse', 'keyboard', 'headphones', 'gamepad-2'];
const catalog = [
  ['Viper X Wireless', 1, 1590],
  ['Aura 75 Mechanical', 2, 2990],
  ['Sonic Pro Headset', 3, 2490],
  ['Nova Wireless Controller', 4, 1890],
  ['Air Buds Lite', 3, 1290],
  ['Shadow RGB TKL', 2, 2190],
  ['Luna Mini Wireless', 1, 1190],
  ['Pulse Pro Controller', 4, 2290],
].map(([name, category, price], id) => ({
  id,
  name,
  category,
  price: price * 100,
}));

let state = { custom: [], likes: [], cart: {} };

try {
  state = JSON.parse(localStorage.getItem('vexa-shop')) || state;
} catch {}

let filter = 0;
let favorites = false;
let timer;

const all = () => [...state.custom, ...catalog];
const money = (cents) =>
  '฿' +
  (cents / 100).toLocaleString('en-US', {
    minimumFractionDigits: cents % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  });
const icon = (name) => `<i data-lucide="${name}"></i>`;

function safe(value) {
  const element = document.createElement('span');
  element.textContent = value;
  return element.innerHTML;
}

function notify(message) {
  $('notice').textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => ($('notice').textContent = ''), 1900);
}

function save() {
  try {
    localStorage.setItem('vexa-shop', JSON.stringify(state));
  } catch {
    notify('บันทึกข้อมูลไม่ได้ ข้อมูลจะอยู่จนกว่าจะโหลดหน้าใหม่');
  }
}

function picture(product) {
  if (product.photo) return `<img alt="" src="${product.photo}">`;
  if (product.id >= 8) return icon('package');

  return `<div class="sprite" style="background-image:url(assets/${product.id < 4 ? 'gear' : 'more'}.png);background-position:${(product.id % 2) * 100}% ${Math.floor(product.id / 2) % 2 * 100}%"></div>`;
}

function render() {
  $('title').textContent = favorites ? 'รายการโปรด' : 'สินค้าทั้งหมด';
  $('favorites').setAttribute('aria-pressed', favorites);
  $('filters').innerHTML = categories
    .map(
      (category, index) =>
        `<button data-filter="${index}" class="${filter === index ? 'active' : ''}" aria-pressed="${filter === index}">${icon(icons[index])}${category}</button>`,
    )
    .join('');

  const query = $('search').value.trim().toLowerCase();
  const products = all().filter(
    (product) =>
      (!filter || filter === product.category) &&
      (!favorites || state.likes.includes(product.id)) &&
      (product.name + ' ' + categories[product.category]).toLowerCase().includes(query),
  );
  const order = Number($('sort').value);

  if (order) products.sort((first, second) => order * (first.price - second.price));

  $('results').textContent = products.length + ' รายการ';
  $('products').innerHTML =
    products
      .map(
        (product) => `
    <div class="col"><article class="card">
      <div class="picture">${picture(product)}
        <button class="like" data-like="${product.id}" aria-label="รายการโปรด" aria-pressed="${state.likes.includes(product.id)}">${icon('heart')}</button>
      </div>
      <div class="card-body"><small>${categories[product.category]}</small><h3>${safe(product.name)}</h3>
        <div class="buy flex-wrap"><strong>${money(product.price)}</strong><button class="primary" data-add="${product.id}">${icon('shopping-cart')}Add to cart</button></div>
      </div>
    </article></div>`,
      )
      .join('') || '<p class="w-100 text-center py-5 text-secondary">ไม่พบสินค้า</p>';

  lucide.createIcons();
}

function renderCart() {
  let total = 0;
  let count = 0;

  $('items').innerHTML =
    all()
      .filter((product) => state.cart[product.id])
      .map((product) => {
        const quantity = state.cart[product.id];
        total += product.price * quantity;
        count += quantity;

        return `<div class="line" data-id="${product.id}"><div class="picture">${picture(product)}</div>
      <div class="flex-grow-1">${safe(product.name)}<br><small>${money(product.price * quantity)}</small></div>
      <button data-change="-1" aria-label="ลดจำนวน">${icon('minus')}</button>${quantity}
      <button data-change="1" aria-label="เพิ่มจำนวน">${icon('plus')}</button>
      <button data-change="0" aria-label="ลบสินค้า">${icon('trash-2')}</button></div>`;
      })
      .join('') || '<p class="text-center my-5">ยังไม่มีสินค้าในตะกร้า</p>';

  $('count').textContent = count;
  $('total').textContent = money(total);
  lucide.createIcons();
}

function change(id, delta) {
  const quantity = (state.cart[id] || 0) + delta;

  if (!delta || quantity <= 0) delete state.cart[id];
  else state.cart[id] = quantity;

  renderCart();
  save();
}

$('filters').onclick = (event) => {
  const button = event.target.closest('button');

  if (button) {
    filter = +button.dataset.filter;
    render();
  }
};

$('products').onclick = (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  if (button.hasAttribute('data-add')) {
    notify('เพิ่มสินค้าลงตะกร้าแล้ว');
    change(+button.dataset.add, 1);
  } else {
    const id = +button.dataset.like;
    state.likes = state.likes.includes(id)
      ? state.likes.filter((likedId) => likedId !== id)
      : [...state.likes, id];
    save();
    render();
  }
};

$('items').onclick = (event) => {
  const button = event.target.closest('button');
  if (button) change(+button.closest('.line').dataset.id, +button.dataset.change);
};

$('favorites').onclick = () => {
  favorites = !favorites;
  render();
};
$('search').oninput = render;
$('sort').onchange = render;
$('cartButton').onclick = () => $('cart').showModal();
$('newItem').onclick = () => $('editor').showModal();

document.querySelectorAll('.closeDialog').forEach((button) => {
  button.onclick = () => button.closest('dialog').close();
});

$('category').innerHTML = categories
  .slice(1)
  .map((category, index) => `<option value="${index + 1}">${category}</option>`)
  .join('');

async function thumbnail(file) {
  if (!file) return '';

  const image = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const scale = Math.min(1, 720 / Math.max(image.width, image.height));
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();

  return canvas.toDataURL('image/jpeg', 0.84);
}

$('form').onsubmit = async (event) => {
  event.preventDefault();
  const submit = event.submitter;
  submit.disabled = true;
  $('error').textContent = '';

  try {
    const photo = await thumbnail($('photo').files[0]);
    if (!$('editor').open) return;

    state.custom.unshift({
      id: Date.now(),
      name: $('name').value.trim(),
      price: Math.round(Number($('price').value) * 100),
      category: +$('category').value,
      photo,
    });
    $('form').reset();
    $('editor').close();
    $('search').value = $('sort').value = '';
    favorites = false;
    filter = 0;
    render();
    window.scrollTo(0, 0);
    notify('เพิ่มสินค้าแล้ว');
    save();
  } catch {
    $('error').textContent = 'กรุณาเลือกรูปภาพที่เปิดได้';
  } finally {
    submit.disabled = false;
  }
};

render();
renderCart();
