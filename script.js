const form = document.querySelector('#order-form');
const quantityInputs = [...document.querySelectorAll('.quantity')];
const fulfillmentInputs = [...document.querySelectorAll('input[name="fulfillment"]')];
const addressWrap = document.querySelector('#address-wrap');
const addressInput = document.querySelector('#address');
const errorBox = document.querySelector('#form-error');
const confirmation = document.querySelector('#confirmation');

const DELIVERY_FEE = 3.9;
const euro = new Intl.NumberFormat('fi-FI', { style: 'currency', currency: 'EUR' });

function selectedFulfillment() {
  return document.querySelector('input[name="fulfillment"]:checked').value;
}

function getOrderItems() {
  return quantityInputs
    .map((input) => ({
      name: input.dataset.name,
      price: Number(input.dataset.price),
      quantity: Math.max(0, Number(input.value) || 0)
    }))
    .filter((item) => item.quantity > 0);
}

function getTotal(items = getOrderItems()) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return subtotal + (selectedFulfillment() === 'toimitus' && items.length ? DELIVERY_FEE : 0);
}

function updateTotal() {
  document.querySelector('#live-total').textContent = euro.format(getTotal());
}

function updateAddressField() {
  const deliverySelected = selectedFulfillment() === 'toimitus';
  addressWrap.hidden = !deliverySelected;
  addressInput.required = deliverySelected;
  if (!deliverySelected) addressInput.value = '';
  updateTotal();
}

quantityInputs.forEach((input) => input.addEventListener('input', updateTotal));
fulfillmentInputs.forEach((input) => input.addEventListener('change', updateAddressField));

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function createOrderNumber() {
  return `NP-${Math.floor(100000 + Math.random() * 900000)}`;
}

function showConfirmation(items, data) {
  const delivery = data.get('fulfillment') === 'toimitus';
  document.querySelector('#confirm-name').textContent = data.get('customerName').trim();
  document.querySelector('#confirm-number').textContent = createOrderNumber();
  document.querySelector('#confirm-fulfillment').textContent = delivery ? 'Toimitus (3,90 €)' : 'Nouto ravintolasta';
  document.querySelector('#confirm-payment').textContent = data.get('payment');
  document.querySelector('#confirm-total').textContent = euro.format(getTotal(items));

  const itemsContainer = document.querySelector('#confirm-items');
  itemsContainer.replaceChildren();
  items.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'confirm-item';
    const description = document.createElement('span');
    description.textContent = `${item.quantity} × ${item.name}`;
    const price = document.createElement('strong');
    price.textContent = euro.format(item.quantity * item.price);
    row.append(description, price);
    itemsContainer.append(row);
  });
  if (delivery) {
    const feeRow = document.createElement('div');
    feeRow.className = 'confirm-item';
    feeRow.innerHTML = `<span>Toimitusmaksu</span><strong>${euro.format(DELIVERY_FEE)}</strong>`;
    itemsContainer.append(feeRow);
    document.querySelector('#confirm-address').textContent = data.get('address').trim();
    document.querySelector('#confirm-address-row').hidden = false;
  } else {
    document.querySelector('#confirm-address-row').hidden = true;
  }
  const notes = data.get('notes').trim();
  document.querySelector('#confirm-notes-row').hidden = !notes;
  document.querySelector('#confirm-notes').textContent = notes;

  form.hidden = true;
  confirmation.hidden = false;
  confirmation.focus();
  confirmation.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  errorBox.hidden = true;
  const items = getOrderItems();
  if (!items.length) {
    showError('Valitse ensin vähintään yksi pizza.');
    return;
  }
  if (!form.reportValidity()) return;
  showConfirmation(items, new FormData(form));
});

document.querySelector('#new-order').addEventListener('click', () => {
  form.reset();
  form.hidden = false;
  confirmation.hidden = true;
  errorBox.hidden = true;
  updateAddressField();
  document.querySelector('#tilaus').scrollIntoView({ behavior: 'smooth' });
});

updateAddressField();
