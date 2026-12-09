const courseNames = new Map([
    ["1", "Nome do curso 1"],
    ["2", "Nome do curso 2"],
    ["3", "Nome do curso 3"],
    ["4", "Nome do curso 4"],
    ["5", "Nome do curso 5"],
    ["6", "Nome do curso 6"]
]);

const courseId = new URLSearchParams(window.location.search).get("curso");
const courseName = courseNames.get(courseId);
const courseContent = document.querySelector("[data-course-content]");
const courseError = document.querySelector("[data-course-error]");
const courseTitle = document.querySelector("[data-course-title]");

if (!courseContent || !courseError || !courseTitle) {
    throw new Error("A estrutura da página de apresentação do curso está incompleta.");
}

if (!courseName) {
    courseContent.hidden = true;
    courseError.hidden = false;
    document.title = "Curso não encontrado | Ateliê Luciana Ferraz";
} else {
    courseTitle.textContent = courseName;
    document.title = `${courseName} | Ateliê Luciana Ferraz`;
}
