{
  const library = document.getElementById("teacher-library-home");
  const guide = library.querySelector("[data-guide]");
  const roleSelect = library.querySelector("select[name=role]");
  let opener;

  function updateRole() {
    guide.querySelector("[data-guide-role-label]").textContent =
      "目前閱讀身分｜" + (roleSelect.value || "全部身分");
    guide.querySelectorAll("[data-guide-role]").forEach((paragraph) => {
      paragraph.hidden = paragraph.dataset.guideRole !== roleSelect.value;
    });
  }

  // The entry button is shared by shelf browsing and keyword search results.
  library.addEventListener("click", (event) => {
    const openButton = event.target.closest("[data-guide-open]");
    if (openButton) {
      opener = openButton;
      updateRole();
      library.querySelector("[data-results]").hidden = true;
      guide.hidden = false;
      guide.querySelector("h2").focus();
    }
    if (event.target.closest("[data-guide-back]")) {
      guide.hidden = true;
      library.querySelector("[data-results]").hidden = false;
      opener.focus();
    }
  });
  roleSelect.addEventListener("change", updateRole);
}
