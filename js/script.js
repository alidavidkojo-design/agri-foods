// Agri Foods - cart logic with cart drawer (shared by index.html and shop.html)
document.addEventListener("DOMContentLoaded", () => {
    const CART_KEY = "agriFoodsCart";
    const CURRENCY = "Gh¢";

    const cartCountEl = document.querySelector("[data-cart-count]");
    const cartOpenBtn = document.querySelector("[data-cart-open]");
    const addButtons = document.querySelectorAll(".add-to-cart-btn");

    // ---------- Build the cart drawer and add it to the page ----------
    const drawerHTML = `
        <div class="cart-overlay" data-cart-overlay></div>
        <aside class="cart-drawer" data-cart-drawer aria-label="Shopping cart" aria-hidden="true">
            <div class="cart-header">
                <h2>Your Cart</h2>
                <button class="cart-close" data-cart-close aria-label="Close cart">&times;</button>
            </div>
            <ul class="cart-items" data-cart-items></ul>
            <p class="cart-empty" data-cart-empty>Your cart is empty.</p>
            <div class="cart-footer" data-cart-footer>
                <div class="cart-total">
                    <span>Total</span>
                    <strong data-cart-total>${CURRENCY}0.00</strong>
                </div>
                <button class="cart-clear" data-cart-clear>Clear Cart</button>
                <button class="cart-checkout" data-cart-checkout>Checkout</button>
            </div>
        </aside>
    `;
    document.body.insertAdjacentHTML("beforeend", drawerHTML);

    const overlayEl = document.querySelector("[data-cart-overlay]");
    const drawerEl = document.querySelector("[data-cart-drawer]");
    const itemsEl = document.querySelector("[data-cart-items]");
    const emptyEl = document.querySelector("[data-cart-empty]");
    const footerEl = document.querySelector("[data-cart-footer]");
    const totalEl = document.querySelector("[data-cart-total]");

    // ---------- Helpers ----------
    function parsePrice(text) {
        // "Gh¢1,200.00 / kg" -> 1200
        const match = String(text).match(/[\d,]+(\.\d+)?/);
        return match ? parseFloat(match[0].replace(/,/g, "")) : 0;
    }

    // Products are identified by name, so the same product on
    // index.html and shop.html is treated as one item in the cart.
    function slugify(name) {
        return String(name || "")
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
    }

    function formatMoney(amount) {
        return CURRENCY + amount.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });
    }

    function escapeHTML(text) {
        const div = document.createElement("div");
        div.textContent = text;
        return div.innerHTML;
    }

    // ---------- Storage ----------
    function loadCart() {
        try {
            const saved = JSON.parse(localStorage.getItem(CART_KEY));
            if (!Array.isArray(saved)) return [];

            // Clean up older saves: use name-based ids and merge duplicates
            const merged = [];
            saved.forEach((item) => {
                const id = slugify(item.name);
                const price = typeof item.price === "number" ? item.price : parsePrice(item.price);
                const quantity = Number(item.quantity) || 1;
                const existing = merged.find((i) => i.id === id);
                if (existing) {
                    existing.quantity += quantity;
                } else {
                    merged.push({ id, name: item.name, price, quantity });
                }
            });
            return merged;
        } catch (error) {
            return [];
        }
    }

    function saveCart() {
        try {
            localStorage.setItem(CART_KEY, JSON.stringify(cart));
        } catch (error) {
            console.error("Could not save cart:", error);
        }
    }

    let cart = loadCart();

    // ---------- Rendering ----------
    function getTotalItems() {
        return cart.reduce((total, item) => total + item.quantity, 0);
    }

    function getTotalPrice() {
        return cart.reduce((total, item) => total + item.price * item.quantity, 0);
    }

    function updateCartCount(animate = false) {
        if (!cartCountEl) return;
        cartCountEl.textContent = getTotalItems();
        if (animate) {
            cartCountEl.classList.remove("badge-pop");
            void cartCountEl.offsetWidth; // restart animation
            cartCountEl.classList.add("badge-pop");
        }
    }

    function renderCart() {
        itemsEl.innerHTML = cart
            .map(
                (item) => `
            <li class="cart-item" data-id="${escapeHTML(item.id)}">
                <div class="cart-item-info">
                    <h4>${escapeHTML(item.name)}</h4>
                    <p>${formatMoney(item.price)} / kg</p>
                </div>
                <div class="cart-item-controls">
                    <button data-action="decrease" aria-label="Decrease quantity">&minus;</button>
                    <span class="cart-qty">${item.quantity}</span>
                    <button data-action="increase" aria-label="Increase quantity">+</button>
                </div>
                <div class="cart-item-subtotal">${formatMoney(item.price * item.quantity)}</div>
                <button class="cart-item-remove" data-action="remove" aria-label="Remove item">&times;</button>
            </li>`
            )
            .join("");

        const isEmpty = cart.length === 0;
        emptyEl.style.display = isEmpty ? "block" : "none";
        footerEl.style.display = isEmpty ? "none" : "block";
        totalEl.textContent = formatMoney(getTotalPrice());
    }

    function refresh(animate = false) {
        saveCart();
        updateCartCount(animate);
        renderCart();
    }

    // ---------- Cart actions ----------
    function addToCart(button) {
        const card = button.closest(".product-card");
        const name = card.querySelector("h3").textContent.trim();
        const id = slugify(name);
        const price = parsePrice(card.querySelector(".price").textContent);

        const existing = cart.find((item) => item.id === id);
        if (existing) {
            existing.quantity += 1;
        } else {
            cart.push({ id, name, price, quantity: 1 });
        }

        refresh(true);
        showAddedFeedback(button);
    }

    function changeQuantity(id, change) {
        const item = cart.find((i) => i.id === id);
        if (!item) return;
        item.quantity += change;
        if (item.quantity <= 0) {
            cart = cart.filter((i) => i.id !== id);
        }
        refresh();
    }

    function removeItem(id) {
        cart = cart.filter((i) => i.id !== id);
        refresh();
    }

    function showAddedFeedback(button) {
        button.textContent = "Added ✓";
        button.disabled = true;
        setTimeout(() => {
            button.textContent = "Add to Cart";
            button.disabled = false;
        }, 800);
    }

    // ---------- Open / close drawer ----------
    function openCart() {
        cart = loadCart(); // always show the latest saved cart
        updateCartCount();
        renderCart();
        drawerEl.classList.add("open");
        overlayEl.classList.add("open");
        drawerEl.setAttribute("aria-hidden", "false");
        document.body.classList.add("cart-open");
    }

    function closeCart() {
        drawerEl.classList.remove("open");
        overlayEl.classList.remove("open");
        drawerEl.setAttribute("aria-hidden", "true");
        document.body.classList.remove("cart-open");
    }

    // ---------- Events ----------
    addButtons.forEach((button) => {
        button.addEventListener("click", () => addToCart(button));
    });

    if (cartOpenBtn) cartOpenBtn.addEventListener("click", openCart);
    document.querySelector("[data-cart-close]").addEventListener("click", closeCart);
    overlayEl.addEventListener("click", closeCart);
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeCart();
    });

    // + / - / remove buttons inside the cart
    itemsEl.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-action]");
        if (!btn) return;
        const id = btn.closest(".cart-item").dataset.id;
        const action = btn.dataset.action;
        if (action === "increase") changeQuantity(id, 1);
        if (action === "decrease") changeQuantity(id, -1);
        if (action === "remove") removeItem(id);
    });

    document.querySelector("[data-cart-clear]").addEventListener("click", () => {
        cart = [];
        refresh();
    });

    document.querySelector("[data-cart-checkout]").addEventListener("click", () => {
        alert("Checkout is not set up yet. Total: " + formatMoney(getTotalPrice()));
    });

    // Keep in sync if the cart changes in another tab
    window.addEventListener("storage", (event) => {
        if (event.key === CART_KEY) {
            cart = loadCart();
            updateCartCount();
            renderCart();
        }
    });

    // ---------- Mobile menu toggle ----------
    const navToggle = document.querySelector(".nav-toggle");
    const nav = document.querySelector(".nav");
    if (navToggle && nav) {
        navToggle.addEventListener("click", () => nav.classList.toggle("open"));
    }

    // ---------- Initial render ----------
    updateCartCount();
    renderCart();
});