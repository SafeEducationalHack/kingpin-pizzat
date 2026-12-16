/**
 * Pizzasivun ostoskori
 * Lisää kaikille sivuille: <script src="cart.js"></script>
 *
 * Cart.getItems()  -> taulukko tuotteista
 * Cart.getTotal()  -> loppusumma
 * Cart.getCount()  -> tuotteiden kokonaismäärä
 * Cart.clear()     -> tyhjentää korin
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'pizzaCart';
  const MAX_QTY = 20;

  const euro = new Intl.NumberFormat('fi-FI', { style: 'currency', currency: 'EUR' });

  let items = load();

  /* ---------- Tallennus ---------- */

  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.warn('Ostoskorin tallennus epäonnistui', e);
    }
    update();
  }

  /* ---------- Ostoskorin toiminnot ---------- */

  function addItem(item, qty) {
    qty = qty || 1;
    const price = Number(item.price);
    if (!item.id || !item.name || isNaN(price)) {
      console.warn('Virheellinen tuote', item);
      return;
    }
    const existing = items.find(function (i) { return i.id === item.id; });
    if (existing) {
      existing.qty = Math.min(existing.qty + qty, MAX_QTY);
    } else {
      items.push({
        id: String(item.id),
        name: String(item.name),
        price: price,
        qty: Math.min(qty, MAX_QTY)
      });
    }
    save();
  }

  function removeItem(id) {
    items = items.filter(function (i) { return i.id !== id; });
    save();
  }

  function setQty(id, qty) {
    qty = parseInt(qty, 10);
    if (isNaN(qty) || qty <= 0) return removeItem(id);
    const item = items.find(function (i) { return i.id === id; });
    if (item) {
      item.qty = Math.min(qty, MAX_QTY);
      save();
    }
  }

  function clear() {
    items = [];
    save();
  }

  function getItems() {
    return items.map(function (i) { return Object.assign({}, i); });
  }

  function getCount() {
    return items.reduce(function (sum, i) { return sum + i.qty; }, 0);
  }

  function getTotal() {
    const cents = items.reduce(function (sum, i) {
      return sum + Math.round(i.price * 100) * i.qty;
    }, 0);
    return cents / 100;
  }

  /* ---------- Näkymä ---------- */

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function render() {
    document.querySelectorAll('[data-cart-count]').forEach(function (el) {
      el.textContent = getCount();
    });

    const container = document.getElementById('cart');
    if (!container) return;

    const checkoutUrl = container.dataset.checkoutUrl || 'kassa.html';

    if (items.length === 0) {
      container.innerHTML =
        '<div class="cart-box"><h2>Ostoskori</h2>' +
        '<p class="cart-empty">Ostoskorisi on tyhjä.</p></div>';
      return;
    }

    const rows = items.map(function (i) {
      const id = escapeHtml(i.id);
      return (
        '<li class="cart-item">' +
          '<div class="cart-item-info">' +
            '<span class="cart-item-name">' + escapeHtml(i.name) + '</span>' +
            '<span class="cart-item-price">' + euro.format(i.price) + ' / kpl</span>' +
          '</div>' +
          '<div class="cart-item-controls">' +
            '<button type="button" class="cart-btn" data-cart-action="dec" data-id="' + id + '" aria-label="Vähennä määrää">−</button>' +
            '<span class="cart-qty">' + i.qty + '</span>' +
            '<button type="button" class="cart-btn" data-cart-action="inc" data-id="' + id + '" aria-label="Lisää määrää">+</button>' +
          '</div>' +
          '<div class="cart-item-sum">' + euro.format(i.price * i.qty) + '</div>' +
          '<button type="button" class="cart-remove" data-cart-action="remove" data-id="' + id + '" aria-label="Poista tuote">✕</button>' +
        '</li>'
      );
    }).join('');

    container.innerHTML =
      '<div class="cart-box">' +
        '<h2>Ostoskori</h2>' +
        '<ul class="cart-list">' + rows + '</ul>' +
        '<div class="cart-total"><span>Yhteensä</span><strong>' + euro.format(getTotal()) + '</strong></div>' +
        '<div class="cart-actions">' +
          '<button type="button" class="cart-clear" data-cart-action="clear">Tyhjennä kori</button>' +
          '<a class="cart-checkout" href="' + escapeHtml(checkoutUrl) + '">Siirry kassalle</a>' +
        '</div>' +
      '</div>';
  }

  function update() {
    render();
    document.dispatchEvent(new CustomEvent('cart:updated', {
      detail: { items: getItems(), total: getTotal(), count: getCount() }
    }));
  }

  /* ---------- Tapahtumat ---------- */

  document.addEventListener('click', function (e) {
    const addBtn = e.target.closest('.add-to-cart');
    if (addBtn) {
      addItem({
        id: addBtn.dataset.id,
        name: addBtn.dataset.name,
        price: addBtn.dataset.price
      });
      addBtn.classList.add('added');
      setTimeout(function () { addBtn.classList.remove('added'); }, 600);
      return;
    }

    const actionBtn = e.target.closest('[data-cart-action]');
    if (!actionBtn) return;

    const id = actionBtn.dataset.id;
    const item = items.find(function (i) { return i.id === id; });

    switch (actionBtn.dataset.cartAction) {
      case 'inc':    if (item) setQty(id, item.qty + 1); break;
      case 'dec':    if (item) setQty(id, item.qty - 1); break;
      case 'remove': removeItem(id); break;
      case 'clear':  clear(); break;
    }
  });

  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY) {
      items = load();
      update();
    }
  });

  /* ---------- Käynnistys ---------- */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }

  window.Cart = {
    add: addItem,
    remove: removeItem,
    setQty: setQty,
    clear: clear,
    getItems: getItems,
    getCount: getCount,
    getTotal: getTotal,
    format: function (n) { return euro.format(n); }
  };
})();