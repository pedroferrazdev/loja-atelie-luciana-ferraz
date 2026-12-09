const cartProducts = {
    "bolsa-a": { name: "Bolsa A", price: 30000, image: "fotos-bolsas/foto3.jpg" },
    "bolsa-b": { name: "Bolsa B", price: 25000, image: "fotos-bolsas/foto4.jpg" },
    "bolsa-c": { name: "Bolsa C", price: 27000, image: "fotos-bolsas/foto5.jpg" },
    "bolsa-d": { name: "Bolsa D", price: 28000, image: "fotos-bolsas/produto-d/foto6.jpg" },
    "bolsa-e": { name: "Bolsa E", price: 26000, image: "fotos-bolsas/foto7.jpg" }
};

const supabaseClient = window.supabaseClient;

if (!supabaseClient) {
    throw new Error("O cliente do Supabase não foi inicializado.");
}

const addToCartButton = document.querySelector("[data-cart-add]");
const productCartFeedback = document.querySelector("[data-cart-feedback]");
const productLoginLink = document.querySelector("[data-cart-login]");
const cartItemsContainer = document.querySelector("[data-cart-items]");
const cartEmptyMessage = document.querySelector("[data-cart-empty]");
const cartStatus = document.querySelector("[data-cart-status]");
const cartLoginLink = document.querySelector("[data-cart-page-login]");
const cartSummary = document.querySelector("[data-cart-summary]");
const cartTotal = document.querySelector("[data-cart-total]");

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL"
});

function getErrorMessage(error) {
    if (["42P01", "42883", "PGRST202", "PGRST205"].includes(error.code)) {
        return "A configuração da sacola ainda não foi aplicada. Execute supabase/cart_items.sql no SQL Editor do Supabase.";
    }

    return error.message || "Não foi possível acessar a sacola. Tente novamente.";
}

function showProductFeedback(message, state) {
    if (productCartFeedback) {
        productCartFeedback.textContent = message;
        productCartFeedback.dataset.state = state;
    }
}

function showCartStatus(message, state) {
    if (cartStatus) {
        cartStatus.textContent = message;
        cartStatus.dataset.state = state;
    }
}

async function getCurrentUser() {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) {
        throw error;
    }

    return data.session ? data.session.user : null;
}

function createCartButton(label, action, productId, disabled) {
    const button = document.createElement("button");
    button.className = "cart-quantity-button";
    button.type = "button";
    button.textContent = label;
    button.dataset.cartAction = action;
    button.dataset.productId = productId;
    button.disabled = disabled;
    return button;
}

function renderCartItems(items) {
    cartItemsContainer.replaceChildren();
    let totalInCents = 0;

    items.forEach((item) => {
        const product = cartProducts[item.product_id];
        if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99) {
            throw new Error("A sacola contém um produto ou uma quantidade inválida.");
        }

        const row = document.createElement("article");
        row.className = "cart-item";

        const image = document.createElement("img");
        image.className = "cart-item-image";
        image.src = product.image;
        image.alt = product.name;
        image.loading = "lazy";

        const details = document.createElement("div");
        details.className = "cart-item-details";

        const name = document.createElement("h2");
        name.className = "cart-item-name";
        name.textContent = product.name;

        const unitPrice = document.createElement("p");
        unitPrice.className = "cart-item-unit-price";
        unitPrice.textContent = currencyFormatter.format(product.price / 100);

        const quantityControls = document.createElement("div");
        quantityControls.className = "cart-quantity-controls";
        quantityControls.append(
            createCartButton("−", "decrease", item.product_id, false)
        );

        const quantity = document.createElement("span");
        quantity.className = "cart-item-quantity";
        quantity.textContent = String(item.quantity);
        quantityControls.append(quantity);
        quantityControls.append(
            createCartButton("+", "increase", item.product_id, item.quantity >= 99)
        );

        const subtotal = document.createElement("p");
        subtotal.className = "cart-item-subtotal";
        subtotal.textContent = currencyFormatter.format(product.price * item.quantity / 100);

        const removeButton = document.createElement("button");
        removeButton.className = "cart-remove-button";
        removeButton.type = "button";
        removeButton.textContent = "Remover";
        removeButton.dataset.cartAction = "remove";
        removeButton.dataset.productId = item.product_id;

        details.append(name, unitPrice, quantityControls, removeButton);
        row.append(image, details, subtotal);
        cartItemsContainer.append(row);
        totalInCents += product.price * item.quantity;
    });

    cartTotal.textContent = currencyFormatter.format(totalInCents / 100);
    cartEmptyMessage.hidden = items.length > 0;
    cartSummary.hidden = items.length === 0;
}

async function renderCart() {
    if (!cartItemsContainer) {
        return;
    }

    cartItemsContainer.replaceChildren();
    cartEmptyMessage.hidden = true;
    cartSummary.hidden = true;
    cartLoginLink.hidden = true;
    showCartStatus("", "");

    try {
        const user = await getCurrentUser();
        if (!user) {
            cartLoginLink.hidden = false;
            showCartStatus("Entre na sua conta para acessar sua sacola sincronizada.", "notice");
            return;
        }

        const { data, error } = await supabaseClient
            .from("cart_items")
            .select("product_id, quantity")
            .order("product_id");

        if (error) {
            throw error;
        }

        renderCartItems(data);
    } catch (error) {
        console.error("Falha ao carregar a sacola:", error);
        showCartStatus(getErrorMessage(error), "error");
    }
}

if (addToCartButton) {
    addToCartButton.addEventListener("click", async () => {
        const productId = addToCartButton.dataset.cartAdd;
        addToCartButton.disabled = true;
        showProductFeedback("", "");

        try {
            if (!cartProducts[productId]) {
                throw new Error("Este produto não está disponível para a sacola.");
            }

            const user = await getCurrentUser();
            if (!user) {
                showProductFeedback("Entre na sua conta para sincronizar sua sacola entre dispositivos.", "notice");
                productLoginLink.hidden = false;
                return;
            }

            const { error } = await supabaseClient.rpc("add_to_cart", {
                p_product_id: productId
            });

            if (error) {
                throw error;
            }

            showProductFeedback("Produto adicionado à sua sacola.", "success");
        } catch (error) {
            console.error("Falha ao adicionar produto à sacola:", error);
            showProductFeedback(getErrorMessage(error), "error");
        } finally {
            addToCartButton.disabled = false;
        }
    });
}

if (cartItemsContainer) {
    cartItemsContainer.addEventListener("click", async (event) => {
        const button = event.target.closest("[data-cart-action]");
        if (!button) {
            return;
        }

        const productId = button.dataset.productId;
        const action = button.dataset.cartAction;
        button.disabled = true;

        try {
            const user = await getCurrentUser();
            if (!user) {
                throw new Error("Entre na sua conta para alterar sua sacola.");
            }

            if (action === "increase") {
                const { error } = await supabaseClient.rpc("add_to_cart", {
                    p_product_id: productId
                });
                if (error) {
                    throw error;
                }
            } else if (action === "decrease") {
                const { data, error: readError } = await supabaseClient
                    .from("cart_items")
                    .select("quantity")
                    .eq("product_id", productId)
                    .maybeSingle();

                if (readError) {
                    throw readError;
                }

                if (data && data.quantity <= 1) {
                    const { error } = await supabaseClient
                        .from("cart_items")
                        .delete()
                        .eq("product_id", productId);
                    if (error) {
                        throw error;
                    }
                } else if (data) {
                    const { error } = await supabaseClient
                        .from("cart_items")
                        .update({ quantity: data.quantity - 1 })
                        .eq("product_id", productId);
                    if (error) {
                        throw error;
                    }
                }
            } else if (action === "remove") {
                const { error } = await supabaseClient
                    .from("cart_items")
                    .delete()
                    .eq("product_id", productId);
                if (error) {
                    throw error;
                }
            }

            await renderCart();
        } catch (error) {
            console.error("Falha ao atualizar a sacola:", error);
            showCartStatus(getErrorMessage(error), "error");
            button.disabled = false;
        }
    });

    window.addEventListener("focus", renderCart);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) {
            renderCart();
        }
    });
    supabaseClient.auth.onAuthStateChange(() => {
        window.setTimeout(renderCart, 0);
    });

    renderCart();
}
