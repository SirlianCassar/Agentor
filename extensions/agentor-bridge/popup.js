// Shows whether Agentor answers, opens the settings page, and starts the
// export of the active tab.
(() => {
  const statusNode = document.getElementById("popupStatus");

  const show = (text, state) => {
    statusNode.textContent = text;
    statusNode.dataset.state = state;
  };

  chrome.runtime.sendMessage({ type: "agentor-bridge-health" }, (response) => {
    if (chrome.runtime.lastError || !response) return show("État indisponible.", "error");
    if (response.ok) return show(`Connecté à Agentor ${response.version || ""}.`, "ok");
    if (response.error === "bridge-off") return show("Connexion non configurée.", "warning");
    show("Agentor ne répond pas.", "error");
  });

  // The click on the extension grants it the active tab (activeTab): the
  // export page reads that tab, whatever site it is on, until it navigates.
  document.getElementById("popupExport").addEventListener("click", () => {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      if (!tab || typeof tab.id !== "number") return show("Aucun onglet actif.", "error");
      chrome.tabs.create({ url: chrome.runtime.getURL(`export.html?tab=${tab.id}`), index: tab.index + 1, openerTabId: tab.id });
      window.close();
    });
  });

  document.getElementById("popupOptions").addEventListener("click", () => {
    chrome.runtime.openOptionsPage();
  });
})();
