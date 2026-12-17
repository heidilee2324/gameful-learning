{
  const library = document.getElementById("teacher-library-home");
  const guide = library.querySelector("[data-guide]");
  const roleSelect = library.querySelector("select[name=role]");
  const sectionIds = new Set(["guide-procedure", "guide-law", "guide-cases"]);
  let opener;

  function updateRole() {
    guide.querySelector("[data-guide-role-label]").textContent =
      "目前閱讀身分｜" + (roleSelect.value || "全部身分");
    guide.querySelectorAll("[data-guide-role]").forEach((paragraph) => {
      paragraph.hidden = paragraph.dataset.guideRole !== roleSelect.value;
    });
  }

  function currentSection() {
    const id = location.hash.slice(1);
    return sectionIds.has(id) ? document.getElementById(id) : null;
  }

  function clearGuideLink() {
    if (currentSection()) {
      history.replaceState(history.state, "", location.pathname + location.search);
    }
  }

  function showGuide(target) {
    updateRole();
    library.querySelector("[data-main]").hidden = false;
    library.querySelector("[data-support]").hidden = true;
    library.querySelector("[data-shelves]").hidden = true;
    library.querySelector("[data-results]").hidden = true;
    library.querySelectorAll("[data-library-page]").forEach((page) => { page.hidden = true; });
    guide.hidden = false;
    target.focus();
    target.scrollIntoView({ block: "start" });
  }

  function returnToCatalog() {
    guide.hidden = true;
    // Shared links have no originating result card; open the matching shelf instead.
    if (opener && opener.isConnected) {
      library.querySelector("[data-results]").hidden = false;
      opener.focus();
    } else {
      library.querySelector('[data-shelf="校事會議自保"]').click();
    }
  }

  // The entry button is shared by shelf browsing and keyword search results.
  library.addEventListener("click", (event) => {
    const openButton = event.target.closest("[data-guide-open]");
    if (openButton) {
      opener = openButton;
      if (!currentSection()) history.pushState(history.state, "", "#guide-procedure");
      showGuide(guide.querySelector("h2"));
    }
    if (event.target.closest("[data-guide-back]")) {
      clearGuideLink();
      returnToCatalog();
    }
    if (event.target.closest("[data-home], [data-clear], [data-shelf], [data-library-panel], [data-breathe]")) {
      clearGuideLink();
    }
  });
  library.querySelector("form").addEventListener("submit", clearGuideLink);
  roleSelect.addEventListener("change", updateRole);

  // Restore the hidden reading page before following a bookmark or browser history link.
  window.addEventListener("hashchange", () => {
    const target = currentSection();
    if (target) showGuide(target);
    else if (!guide.hidden) returnToCatalog();
  });
  const initialSection = currentSection();
  if (initialSection) showGuide(initialSection);
}
