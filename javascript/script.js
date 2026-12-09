const carousel = document.querySelector("[data-carousel]");

if (carousel) {
    const imageLayers = Array.from(carousel.querySelectorAll(".carousel-image"));
    const controls = carousel.querySelector(".carousel-controls");
    const previousButton = carousel.querySelector("[data-previous]");
    const nextButton = carousel.querySelector("[data-next]");
    const indicators = carousel.querySelector(".carousel-indicators");
    const firstImageSource = imageLayers[0].getAttribute("src");

    if (imageLayers.length !== 2 || !controls || !previousButton || !nextButton || !indicators || !firstImageSource) {
        throw new Error("A estrutura do carrossel está incompleta.");
    }

    const secondSlideSource = carousel.dataset.nextSlide;
    let slides;

    if (secondSlideSource) {
        slides = [
            {
                src: new URL(firstImageSource, document.baseURI).href,
                alt: imageLayers[0].alt
            },
            {
                src: new URL(secondSlideSource, document.baseURI).href,
                alt: carousel.dataset.nextSlideAlt || "Bolsa artesanal de crochê, foto 2"
            }
        ];
    } else {
        const imageDirectory = new URL(".", new URL(firstImageSource, document.baseURI));
        slides = ["foto1.jpg", "foto2.jpg"].map((fileName, index) => ({
            src: new URL(fileName, imageDirectory).href,
            alt: index === 0
                ? imageLayers[0].alt
                : "Bolsa artesanal de crochê, foto 2"
        }));
    }

    function loadSlide(slide) {
        return new Promise((resolve) => {
            const image = new Image();
            image.onload = () => resolve(slide);
            image.onerror = () => {
                console.error(`Carrossel: não foi possível carregar ${slide.src}`);
                resolve(null);
            };
            image.src = slide.src;
        });
    }

    Promise.all(slides.map(loadSlide)).then((loadedSlides) => {
        const availableSlides = loadedSlides.filter((slide) => slide !== null);

        if (availableSlides.length === 0) {
            throw new Error("Carrossel: nenhuma imagem pôde ser carregada.");
        }

        imageLayers[0].src = availableSlides[0].src;
        controls.hidden = availableSlides.length < 2;

        if (availableSlides.length < 2) {
            return;
        }

        let currentIndex = 0;
        let activeLayer = 0;
        let isTransitioning = false;
        let autoplayTimer;
        let autoplayPaused = false;
        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const indicatorButtons = availableSlides.map((slide, index) => {
            const button = document.createElement("button");
            button.className = "carousel-indicator";
            button.type = "button";
            button.setAttribute("aria-label", `Mostrar imagem ${index + 1}`);
            button.setAttribute("aria-pressed", String(index === 0));
            button.addEventListener("click", () => showSlide(index));
            indicators.append(button);
            return button;
        });

        function updateIndicators() {
            indicatorButtons.forEach((button, index) => {
                button.setAttribute("aria-pressed", String(index === currentIndex));
            });
        }

        function showSlide(nextIndex) {
            if (nextIndex === currentIndex || isTransitioning) {
                return;
            }

            isTransitioning = true;
            const incomingLayerIndex = 1 - activeLayer;
            const incomingLayer = imageLayers[incomingLayerIndex];
            const slide = availableSlides[nextIndex];

            incomingLayer.alt = slide.alt;
            incomingLayer.removeAttribute("aria-hidden");
            incomingLayer.addEventListener("load", () => {
                incomingLayer.classList.add("is-visible");
                imageLayers[activeLayer].classList.remove("is-visible");
                imageLayers[activeLayer].setAttribute("aria-hidden", "true");
                activeLayer = incomingLayerIndex;
                currentIndex = nextIndex;
                isTransitioning = false;
                updateIndicators();
            }, { once: true });
            incomingLayer.addEventListener("error", () => {
                console.error(`Carrossel: não foi possível exibir ${slide.src}`);
                isTransitioning = false;
            }, { once: true });
            incomingLayer.src = slide.src;
        }

        function startAutoplay() {
            if (prefersReducedMotion || autoplayPaused || autoplayTimer) {
                return;
            }

            autoplayTimer = window.setInterval(() => {
                showSlide((currentIndex + 1) % availableSlides.length);
            }, 5000);
        }

        function pauseAutoplay() {
            autoplayPaused = true;
            window.clearInterval(autoplayTimer);
            autoplayTimer = undefined;
        }

        function resumeAutoplay() {
            autoplayPaused = false;
            startAutoplay();
        }

        previousButton.addEventListener("click", () => {
            showSlide((currentIndex - 1 + availableSlides.length) % availableSlides.length);
        });
        nextButton.addEventListener("click", () => {
            showSlide((currentIndex + 1) % availableSlides.length);
        });
        carousel.addEventListener("mouseenter", pauseAutoplay);
        carousel.addEventListener("mouseleave", resumeAutoplay);
        carousel.addEventListener("focusin", pauseAutoplay);
        carousel.addEventListener("focusout", (event) => {
            if (!carousel.contains(event.relatedTarget)) {
                resumeAutoplay();
            }
        });
        carousel.addEventListener("keydown", (event) => {
            if (event.key === "ArrowLeft") {
                showSlide((currentIndex - 1 + availableSlides.length) % availableSlides.length);
            } else if (event.key === "ArrowRight") {
                showSlide((currentIndex + 1) % availableSlides.length);
            }
        });

        startAutoplay();
    });
}

const productSearch = document.querySelector("[data-product-search]");

if (productSearch) {
    const searchInput = productSearch.querySelector("[data-product-search-input]");
    const suggestions = productSearch.querySelector("[data-product-search-results]");
    const products = [
        { name: "Bolsa A", href: "produto-bolsa-a.html", image: "fotos-bolsas/foto3.jpg", price: 30000 },
        { name: "Bolsa B", href: "produto-bolsa-b.html", image: "fotos-bolsas/foto4.jpg", price: 25000 },
        { name: "Bolsa C", href: "produto-bolsa-c.html", image: "fotos-bolsas/foto5.jpg", price: 27000 },
        { name: "Bolsa D", href: "produto-bolsa-d.html", image: "fotos-bolsas/produto-d/foto6.jpg", price: 28000 },
        { name: "Bolsa E", href: "produto-bolsa-e.html", image: "fotos-bolsas/foto7.jpg", price: 26000 }
    ];
    const currencyFormatter = new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL"
    });

    if (!searchInput || !suggestions) {
        throw new Error("A estrutura da busca de produtos está incompleta.");
    }

    let matchingProducts = [];
    let activeIndex = -1;

    function normalize(value) {
        return value
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLocaleLowerCase("pt-BR")
            .trim();
    }

    function closeSuggestions() {
        suggestions.hidden = true;
        searchInput.setAttribute("aria-expanded", "false");
        searchInput.removeAttribute("aria-activedescendant");
        activeIndex = -1;
    }

    function setActiveOption(index) {
        activeIndex = index;
        const options = suggestions.querySelectorAll('[role="option"]');
        options.forEach((option, optionIndex) => {
            const isActive = optionIndex === activeIndex;
            option.setAttribute("aria-selected", String(isActive));

            if (isActive) {
                searchInput.setAttribute("aria-activedescendant", option.id);
            }
        });
    }

    function renderSuggestions() {
        const query = normalize(searchInput.value);
        suggestions.replaceChildren();
        matchingProducts = [];
        activeIndex = -1;
        searchInput.removeAttribute("aria-activedescendant");

        if (!query) {
            closeSuggestions();
            return;
        }

        matchingProducts = products.filter((product) => normalize(product.name).includes(query));
        suggestions.hidden = false;
        searchInput.setAttribute("aria-expanded", "true");

        if (matchingProducts.length === 0) {
            suggestions.setAttribute("role", "status");
            const emptyMessage = document.createElement("p");
            emptyMessage.className = "search-empty";
            emptyMessage.textContent = "Nenhum produto encontrado.";
            suggestions.append(emptyMessage);
            return;
        }

        suggestions.setAttribute("role", "listbox");
        matchingProducts.forEach((product, index) => {
            const option = document.createElement("a");
            option.className = "search-suggestion";
            option.id = `product-search-option-${index}`;
            option.href = product.href;
            option.setAttribute("role", "option");
            option.setAttribute("aria-selected", "false");
            option.addEventListener("mouseenter", () => setActiveOption(index));

            const image = document.createElement("img");
            image.className = "search-suggestion-image";
            image.src = product.image;
            image.alt = "";
            image.loading = "lazy";

            const name = document.createElement("span");
            name.className = "search-suggestion-name";
            name.textContent = product.name;

            const price = document.createElement("span");
            price.className = "search-suggestion-price";
            price.textContent = currencyFormatter.format(product.price / 100);

            option.append(image, name, price);
            suggestions.append(option);
        });
    }

    searchInput.addEventListener("input", renderSuggestions);
    searchInput.addEventListener("focus", () => {
        if (searchInput.value.trim()) {
            renderSuggestions();
        }
    });
    searchInput.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeSuggestions();
            return;
        }

        if (!matchingProducts.length || !["ArrowDown", "ArrowUp"].includes(event.key)) {
            return;
        }

        event.preventDefault();
        const direction = event.key === "ArrowDown" ? 1 : -1;
        const nextIndex = activeIndex + direction;
        setActiveOption((nextIndex + matchingProducts.length) % matchingProducts.length);
    });
    productSearch.addEventListener("submit", (event) => {
        event.preventDefault();
        const product = matchingProducts[activeIndex] || matchingProducts[0];

        if (product) {
            window.location.assign(product.href);
        }
    });
    document.addEventListener("click", (event) => {
        if (!productSearch.contains(event.target)) {
            closeSuggestions();
        }
    });
}