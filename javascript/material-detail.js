const materialNames = new Map([
    ["1", "Material 1"],
    ["2", "Material 2"],
    ["3", "Material 3"],
    ["4", "Material 4"],
    ["5", "Material 5"]
]);

const materialId = new URLSearchParams(window.location.search).get("item");
const materialName = materialNames.get(materialId);
const productDetail = document.querySelector("[data-product-detail]");
const productError = document.querySelector("[data-product-error]");
const productName = document.querySelector("[data-product-name]");

if (!productDetail || !productError || !productName) {
    throw new Error("A estrutura dos detalhes do material está incompleta.");
}

if (!materialName) {
    productDetail.hidden = true;
    productError.hidden = false;
    document.title = "Material não encontrado | Ateliê Luciana Ferraz";
} else {
    productName.textContent = materialName;
    document.title = `${materialName} | Ateliê Luciana Ferraz`;
}
