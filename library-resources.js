{
  const library = document.getElementById("teacher-library-home");
  const pages = library.querySelectorAll("[data-library-page]");

  function closePages() {
    pages.forEach((page) => { page.hidden = true; });
  }

  // Keep the original catalog search, shelf navigation and support space in use.
  library.addEventListener("click", (event) => {
    const pageButton = event.target.closest("[data-library-panel]");
    if (pageButton) {
      closePages();
      library.querySelector("[data-shelves]").hidden = true;
      library.querySelector("[data-results]").hidden = true;
      library.querySelector("[data-guide]").hidden = true;
      const page = library.querySelector('[data-library-page="' + pageButton.dataset.libraryPanel + '"]');
      page.hidden = false;
      page.querySelector("h2").focus();
    }

    const shelfButton = event.target.closest("[data-library-shelf]");
    if (shelfButton) {
      library.querySelector('[data-shelf="' + shelfButton.dataset.libraryShelf + '"]').click();
    }

    if (event.target.closest("[data-home], [data-clear], [data-shelf]")) {
      closePages();
    }
  });

  library.querySelector("form").addEventListener("submit", closePages);
}
