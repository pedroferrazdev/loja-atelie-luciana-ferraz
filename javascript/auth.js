const authElements = {
    account: document.getElementById("auth-account"),
    closeButton: document.getElementById("auth-close"),
    dialog: document.getElementById("auth-dialog"),
    email: document.getElementById("auth-email"),
    form: document.getElementById("auth-form"),
    message: document.getElementById("auth-message"),
    modeButtons: Array.from(document.querySelectorAll("[data-auth-mode]")),
    modeSwitch: document.getElementById("auth-mode-switch"),
    openButton: document.getElementById("auth-open"),
    password: document.getElementById("auth-password"),
    signOutButton: document.getElementById("auth-signout"),
    submitButton: document.getElementById("auth-submit"),
    title: document.getElementById("auth-title"),
    user: document.getElementById("auth-user")
};

if (Object.values(authElements).some((element) => element === null)) {
    throw new Error("A interface de autenticação está incompleta.");
}

const supabaseClient = window.supabaseClient;

if (!supabaseClient) {
    throw new Error("O cliente do Supabase não foi inicializado.");
}

let authMode = "login";
let sessionInitialized = false;

function showAuthMessage(message, state) {
    authElements.message.textContent = message;
    authElements.message.dataset.state = state;
    authElements.message.hidden = !message;
}

function setAuthMode(mode) {
    authMode = mode;
    const signingUp = mode === "signup";

    authElements.title.textContent = signingUp ? "Criar conta" : "Entrar";
    authElements.submitButton.textContent = signingUp ? "Criar conta" : "Entrar";
    authElements.password.autocomplete = signingUp ? "new-password" : "current-password";
    authElements.modeButtons.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.authMode === mode));
    });
    showAuthMessage("", "");
}

function renderSession(session) {
    const user = session && session.user;
    const isSignedIn = Boolean(user);

    authElements.form.hidden = isSignedIn;
    authElements.modeSwitch.hidden = isSignedIn;
    authElements.account.hidden = !isSignedIn;
    authElements.openButton.setAttribute(
        "aria-label",
        isSignedIn ? "Minha conta" : "Entrar ou criar conta"
    );
    if (authElements.openButton.hasAttribute("data-hide-when-signed-in")) {
        authElements.openButton.hidden = !sessionInitialized || isSignedIn;
    }

    if (user) {
        authElements.user.textContent = `Conectado como ${user.email}`;
    }
}

authElements.openButton.addEventListener("click", () => {
    if (!authElements.dialog.open) {
        authElements.dialog.showModal();
    }
});

authElements.closeButton.addEventListener("click", () => {
    authElements.dialog.close();
});

authElements.dialog.addEventListener("click", (event) => {
    if (event.target === authElements.dialog) {
        authElements.dialog.close();
    }
});

authElements.modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
        setAuthMode(button.dataset.authMode);
    });
});

authElements.form.addEventListener("submit", async (event) => {
    event.preventDefault();
    authElements.submitButton.disabled = true;
    showAuthMessage("", "");

    const email = authElements.email.value.trim();
    const password = authElements.password.value;

    try {
        const result = authMode === "signup"
            ? await supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: new URL("bolsas.html", window.location.href).href
                }
            })
            : await supabaseClient.auth.signInWithPassword({ email, password });

        if (result.error) {
            showAuthMessage(result.error.message, "error");
            return;
        }

        if (authMode === "signup" && !result.data.session) {
            showAuthMessage(
                "Cadastro criado. Confira seu e-mail para confirmar a conta antes de entrar.",
                "success"
            );
            return;
        }

        showAuthMessage(
            authMode === "signup" ? "Conta criada com sucesso." : "Login realizado com sucesso.",
            "success"
        );
    } catch (error) {
        console.error("Falha ao acessar o Supabase Auth:", error);
        showAuthMessage("Não foi possível conectar. Verifique a internet e tente novamente.", "error");
    } finally {
        authElements.submitButton.disabled = false;
    }
});

authElements.signOutButton.addEventListener("click", async () => {
    authElements.signOutButton.disabled = true;

    try {
        const { error } = await supabaseClient.auth.signOut();
        if (error) {
            showAuthMessage(error.message, "error");
            return;
        }

        showAuthMessage("Você saiu da sua conta.", "success");
    } catch (error) {
        console.error("Falha ao sair da conta:", error);
        showAuthMessage("Não foi possível sair da conta. Tente novamente.", "error");
    } finally {
        authElements.signOutButton.disabled = false;
    }
});

supabaseClient.auth.onAuthStateChange((_event, session) => {
    sessionInitialized = true;
    renderSession(session);
});

setAuthMode("login");
renderSession(null);

if (window.location.hash === "#login") {
    authElements.dialog.showModal();
}
