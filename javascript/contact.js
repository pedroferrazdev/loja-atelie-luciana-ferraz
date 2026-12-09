const contactDialog = document.getElementById("contact-dialog");
const contactOpenButton = document.getElementById("contact-open");
const contactCloseButton = document.getElementById("contact-close");

if (!contactDialog || !contactOpenButton || !contactCloseButton) {
    throw new Error("A interface de contato está incompleta.");
}

contactOpenButton.addEventListener("click", () => {
    if (!contactDialog.open) {
        contactDialog.showModal();
    }
});

contactCloseButton.addEventListener("click", () => {
    contactDialog.close();
});

contactDialog.addEventListener("click", (event) => {
    if (event.target === contactDialog) {
        contactDialog.close();
    }
});
