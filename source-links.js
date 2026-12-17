{
  const library = document.getElementById("teacher-library-home");

  function addSourceActions(link) {
    if (link.parentElement.classList.contains("tl-source-tools")) return;
    const wrapper = document.createElement("span");
    wrapper.className = "tl-source-tools";
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "tl-source-copy";
    copy.textContent = "複製連結";
    copy.setAttribute("aria-label", "複製連結：" + link.textContent);
    const status = document.createElement("span");
    status.className = "tl-source-status";
    status.setAttribute("role", "status");
    const address = document.createElement("input");
    address.type = "text";
    address.readOnly = true;
    address.value = link.href;
    address.hidden = true;
    address.setAttribute("aria-label", "官方來源網址：" + link.textContent);

    // Keep a normal outbound link; official sites disallow cross-site embedding.
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.title = "在新分頁開啟官方來源；若預覽遭封鎖，請複製連結至瀏覽器";
    link.before(wrapper);
    wrapper.append(link, copy, status, address);

    copy.addEventListener("click", async () => {
      address.hidden = false;
      address.focus();
      address.select();
      try {
        await navigator.clipboard.writeText(link.href);
        status.textContent = "請將連結貼到 Chrome、Edge 或 Safari 開啟。若未自動複製，可複製下方網址。";
      } catch {
        // Clipboard access may also be restricted inside an embedded preview.
        address.hidden = false;
        address.focus();
        address.select();
        status.textContent = "請按 Ctrl+C（Mac 按 ⌘C）複製下方網址，再貼到瀏覽器開啟。";
      }
    });
  }

  function updateSources() {
    library.querySelectorAll("a.tl-source[href]").forEach(addSourceActions);
  }
  updateSources();
  // Search and shelf results create their source links after the page has loaded.
  new MutationObserver(updateSources).observe(library.querySelector("[data-result-list]"), {
    childList: true,
    subtree: true
  });
}
