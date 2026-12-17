// The export of the active tab: runs the collectors in the tab, shows what was
// found, and hands the result over as a JSON file or on the clipboard.
//
// Opened by the popup with ?tab=<id>. The collectors are injected with
// chrome.scripting into the page's own world; nothing is sent to Agentor or
// anywhere else, the file is the only output.

(() => {
  const EXPORT_FORMAT = "agentor-bridge.page-export";
  const EXPORT_FORMAT_VERSION = 1;

  const tabId = Number(new URLSearchParams(window.location.search).get("tab"));
  const nodes = {
    source: document.getElementById("exportSource"),
    url: document.getElementById("exportUrl"),
    values: document.getElementById("exportValues"),
    download: document.getElementById("exportDownload"),
    copy: document.getElementById("exportCopy"),
    retry: document.getElementById("exportRetry"),
    status: document.getElementById("exportStatus"),
    summary: document.getElementById("exportSummary")
  };
  let current = null;
  let currentJson = "";
  let collecting = false;

  const show = (text, state) => {
    nodes.status.textContent = text;
    nodes.status.dataset.state = state || "";
  };

  function kindOf(url) {
    if (/^https:\/\/[^/]+\.crm4\.dynamics\.com\//i.test(url)) return "crm";
    if (/^https:\/\/portal(wd)?\.guillemot\.fr\//i.test(url)) return "portal";
    return "other";
  }

  const KIND_LABELS = { crm: "CRM Dynamics 365", portal: "Portal Guillemot", other: "Autre site" };

  async function inject(target, func, args) {
    return chrome.scripting.executeScript({ target, world: "MAIN", func, args });
  }

  // Every reachable frame; a page that refuses some frames falls back to the
  // top one rather than giving nothing.
  async function collectFrames(includeValues) {
    try {
      return { frames: await inject({ tabId, allFrames: true }, agentorBridgeExportCollectPage, [{ values: includeValues }]) };
    } catch (error) {
      const frames = await inject({ tabId }, agentorBridgeExportCollectPage, [{ values: includeValues }]);
      return { frames, note: `Cadres secondaires non lus : ${String((error && error.message) || error)}` };
    }
  }

  // A first draft of the form profile the portal procedures still need
  // (docs/agentor/40): where each visible field is, by label and selector.
  // The Agentor key is left empty, to be chosen, never guessed.
  function formProfileDrafts(frames) {
    const drafts = [];
    for (const frame of frames) {
      const page = frame.page || {};
      const fields = ((frame.fields && frame.fields.items) || []).filter(
        (field) => field.visible && !field.disabled && !field.readOnly && !["submit", "button", "image", "reset", "file"].includes(field.type)
      );
      if (!fields.length) continue;
      drafts.push({
        frameId: frame.frameId,
        urlPattern: `${page.origin || ""}${page.path || ""}`,
        title: page.title,
        fields: fields.slice(0, 120).map((field) => ({
          key: null,
          labels: field.labels,
          selector: field.selector,
          name: field.name,
          type: field.type,
          required: field.required,
          options: field.options ? field.options.map((option) => option.text).slice(0, 40) : undefined
        }))
      });
    }
    return drafts;
  }

  function agentorHints(kind, frames, dynamics) {
    const hints = { kind, formProfileDrafts: formProfileDrafts(frames) };
    if (dynamics && dynamics.target && dynamics.target.entity) {
      const record = dynamics.record && dynamics.record.fields;
      hints.dataverse = {
        entity: dynamics.target.entity,
        entitySetName: dynamics.metadata && dynamics.metadata.entitySetName,
        id: dynamics.target.id,
        recordPath: dynamics.metadata && dynamics.target.id ? `/api/data/v9.2/${dynamics.metadata.entitySetName}(${dynamics.target.id})` : undefined,
        caseKey:
          dynamics.target.entity === "incident" && dynamics.target.id
            ? { id: dynamics.target.id, number: record && record.ticketnumber && record.ticketnumber.value }
            : undefined,
        templatesForEntity: dynamics.templates ? dynamics.templates.forThisEntity : undefined,
        failedQueries: (dynamics.queries || []).filter((query) => query.status !== 200).map((query) => `${query.status || "—"} ${query.path}`)
      };
    }
    return hints;
  }

  // --- Summary --------------------------------------------------------------

  const count = (value) => (Array.isArray(value) ? value.length : 0);
  const sum = (frames, read) => frames.reduce((total, frame) => total + (Number(read(frame)) || 0), 0);
  const plural = (value, one, many) => `${value} ${value > 1 ? many : one}`;

  function summaryRows(data) {
    const frames = data.frames.filter((frame) => !frame.error);
    const top = frames.find((frame) => frame.page && frame.page.isTop) || frames[0] || {};
    const groups = [];
    const page = [];
    page.push(["Cadres lus", `${plural(frames.length, "cadre", "cadres")}${data.frameNote ? " · " + data.frameNote : ""}`]);
    const frameworks = Object.entries(Object.assign({}, ...frames.map((frame) => frame.frameworks || {})));
    if (frameworks.length) page.push(["Technologies détectées", frameworks.map(([name, version]) => (version === true ? name : `${name} ${version}`)).join(", ")]);
    page.push([
      "Scripts (points d’entrée)",
      `${sum(frames, (frame) => frame.scripts && count(frame.scripts.external))} externes, ${sum(frames, (frame) => frame.scripts && count(frame.scripts.inline))} en ligne, ${sum(frames, (frame) => frame.scripts && count(frame.scripts.data))} blocs de données`
    ]);
    const modules = frames.reduce((total, frame) => total + count(frame.modules && frame.modules.defined), 0);
    if (modules) page.push(["Modules chargés (RequireJS)", String(modules)]);
    page.push([
      "Appels réseau",
      `${sum(frames, (frame) => frame.network && count(frame.network.endpoints))} points d’accès distincts sur ${sum(frames, (frame) => frame.network && frame.network.totalResources)} ressources`
    ]);
    page.push(["Variables globales propres", String(sum(frames, (frame) => frame.globals && frame.globals.count))]);
    groups.push(["Page et imports", page]);

    const forms = [];
    forms.push(["Formulaires", String(sum(frames, (frame) => count(frame.forms)))]);
    forms.push([
      "Champs",
      `${sum(frames, (frame) => frame.fields && count(frame.fields.items))} lus, dont ${sum(frames, (frame) => frame.fields && frame.fields.items.filter((field) => field.visible).length)} visibles · ${sum(frames, (frame) => frame.fields && count(frame.fields.hidden))} cachés`
    ]);
    forms.push(["Boutons et actions", String(sum(frames, (frame) => frame.actions && frame.actions.count))]);
    forms.push(["Liens", `${sum(frames, (frame) => frame.links && frame.links.count)} · ${sum(frames, (frame) => frame.links && count(frame.links.scripted))} en javascript:`]);
    const postBacks = sum(frames, (frame) => frame.aspnet && count(frame.aspnet.postBacks));
    if (postBacks) forms.push(["Post-backs ASP.NET", String(postBacks)]);
    forms.push(["Gestionnaires en ligne (on…)", String(sum(frames, (frame) => count(frame.handlers)))]);
    forms.push(["Brouillons de profil de formulaire", String(count(data.agentor.formProfileDrafts))]);
    groups.push(["Formulaires et actions", forms]);

    const shown = [];
    shown.push(["Tableaux et grilles", String(sum(frames, (frame) => frame.tables && frame.tables.count))]);
    shown.push(["Modèles HTML de la page", String(sum(frames, (frame) => frame.templates && count(frame.templates.items)))]);
    shown.push([
      "Stockage",
      `${sum(frames, (frame) => frame.storage && count(frame.storage.local))} local, ${sum(frames, (frame) => frame.storage && count(frame.storage.session))} session, ${count(top.storage && top.storage.cookies)} cookies (noms seuls)`
    ]);
    if (data.includeValues) shown.push(["Texte de la page", `${String(top.text || "").length} caractères`]);
    groups.push(["Données affichées", shown]);

    const dynamics = data.dynamics;
    if (dynamics) {
      const crm = [];
      const target = dynamics.target || {};
      crm.push(["Cible", target.entity ? `${target.entity}${target.id ? ` · ${target.id}` : ""}` : "aucune fiche ouverte"]);
      if (dynamics.context) crm.push(["Organisation", `${dynamics.context.organization.uniqueName || "—"} · version ${dynamics.context.version || "—"} · ${(dynamics.context.app && dynamics.context.app.displayName) || "application inconnue"}`]);
      if (dynamics.metadata) crm.push(["Métadonnées", `${count(dynamics.metadata.attributes)} colonnes, ${count(dynamics.metadata.manyToOne)} relations N:1, ${count(dynamics.metadata.oneToMany)} relations 1:N`]);
      if (dynamics.form) crm.push(["Formulaire ouvert", `${dynamics.form.formLabel || "—"} · ${count(dynamics.form.attributes)} attributs, ${count(dynamics.form.tabs)} onglets`]);
      if (dynamics.record) crm.push(["Enregistrement", `${dynamics.record.fieldCount} colonnes renseignées, ${dynamics.record.emptyCount} vides`]);
      if (dynamics.related) crm.push(["Enregistrements liés", `${count(dynamics.related.items)} lus sur ${dynamics.related.lookupCount} recherches`]);
      if (dynamics.activities) {
        const activities = dynamics.activities;
        crm.push(["Activités", `${count(activities.timeline) || Object.values(activities.byType || {}).reduce((a, b) => a + b, 0)} au fil, ${Array.isArray(activities.emails) ? activities.emails.length : activities.emails} mails, ${Array.isArray(activities.notes) ? activities.notes.length : activities.notes} notes`]);
      }
      if (dynamics.forms && dynamics.forms.current) {
        const current = dynamics.forms.current;
        crm.push(["Scripts du formulaire", `${count(current.libraries)} bibliothèques, ${current.events.reduce((total, event) => total + count(event.handlers), 0)} gestionnaires d’événements`]);
      }
      if (dynamics.templates) {
        const byType = Object.entries(dynamics.templates.byType).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([type, value]) => `${type} ${value}`).join(", ");
        crm.push(["Modèles du CRM", `${dynamics.templates.count} · ${byType}`]);
      }
      if (dynamics.views) crm.push(["Vues de l’entité", String(count(dynamics.views))]);
      if (dynamics.customization) {
        const custom = dynamics.customization;
        crm.push([
          "Personnalisation",
          `${count(custom.webResources)} ressources web (${(dynamics.customizationPrefixes || []).join(", ")}), ${count(custom.customApis)} API personnalisées, ${count(custom.actions)} actions, ${count(custom.environmentVariables)} variables d’environnement`
        ]);
      }
      const failed = (dynamics.queries || []).filter((query) => query.status !== 200).length;
      crm.push(["Requêtes Dataverse", `${count(dynamics.queries)} envoyées, ${failed} en échec`]);
      groups.push(["CRM", crm]);
    }
    return groups;
  }

  function renderSummary(data) {
    nodes.summary.replaceChildren();
    for (const [title, rows] of summaryRows(data)) {
      const heading = document.createElement("h2");
      heading.className = "group";
      heading.textContent = title;
      const table = document.createElement("table");
      table.className = "summary";
      for (const [name, value] of rows) {
        const row = table.insertRow();
        const header = document.createElement("th");
        header.textContent = name;
        row.append(header);
        row.insertCell().textContent = value;
      }
      nodes.summary.append(heading, table);
    }
    const errors = [
      ...data.frames.flatMap((frame) => (frame.error ? [`cadre ${frame.frameId} : ${frame.error}`] : (frame.errors || []).map((error) => `cadre ${frame.frameId} · ${error.section} : ${error.error}`))),
      ...((data.dynamics && data.dynamics.errors) || []).map((error) => `CRM · ${error.section} : ${error.error}`)
    ];
    if (errors.length) {
      const heading = document.createElement("h2");
      heading.className = "group";
      heading.textContent = `Sections non lues (${errors.length})`;
      const list = document.createElement("ul");
      list.className = "errors";
      for (const error of errors.slice(0, 40)) {
        const item = document.createElement("li");
        item.textContent = error;
        list.append(item);
      }
      nodes.summary.append(heading, list);
    }
  }

  // --- Collection -----------------------------------------------------------

  async function collect() {
    if (collecting) return;
    collecting = true;
    nodes.download.disabled = true;
    nodes.copy.disabled = true;
    nodes.retry.disabled = true;
    show("Lecture en cours…", "");
    try {
      if (!Number.isInteger(tabId)) throw new Error("Aucun onglet désigné : relancer l’export depuis le bouton de l’extension.");
      const tab = await chrome.tabs.get(tabId);
      const includeValues = nodes.values.checked;
      const { frames, note } = await collectFrames(includeValues);
      const top = (frames.find((frame) => frame.frameId === 0) || frames[0] || {}).result || {};
      const url = tab.url || (top.page && top.page.url) || "";
      const kind = kindOf(url);
      nodes.source.textContent = `${tab.title || (top.page && top.page.title) || "Onglet"} (${KIND_LABELS[kind]})`;
      nodes.url.textContent = url;

      let dynamics;
      if (kind === "crm") {
        show("Lecture du CRM…", "");
        const [result] = await inject({ tabId }, agentorBridgeExportCollectDynamics, [{ values: includeValues }]);
        dynamics = result && result.result ? result.result : { errors: [{ section: "crm", error: "aucun résultat" }] };
      }

      const frameData = frames.map((frame) => ({
        frameId: frame.frameId,
        documentId: frame.documentId,
        ...(frame.result || { error: "aucun résultat" })
      }));
      current = {
        format: EXPORT_FORMAT,
        formatVersion: EXPORT_FORMAT_VERSION,
        exportedAt: new Date().toISOString(),
        extension: { name: chrome.runtime.getManifest().name, version: chrome.runtime.getManifest().version },
        includeValues,
        tab: { url, title: tab.title, kind },
        frameNote: note,
        agentor: agentorHints(kind, frameData, dynamics),
        frames: frameData,
        dynamics
      };
      currentJson = JSON.stringify(current, null, 2);
      renderSummary(current);
      nodes.download.disabled = false;
      nodes.copy.disabled = false;
      show(`Prêt, ${(new Blob([currentJson]).size / 1024).toFixed(0)} Ko`, "ok");
    } catch (error) {
      current = null;
      currentJson = "";
      const message = String((error && error.message) || error);
      show(
        /Cannot access|cannot be scripted|chrome:\/\/|extensions gallery/i.test(message)
          ? "Cette page ne peut pas être lue par une extension (page du navigateur ou d’une autre extension)."
          : `Lecture impossible : ${message}`,
        "error"
      );
    } finally {
      collecting = false;
      nodes.retry.disabled = false;
    }
  }

  function fileName() {
    let host = "page";
    try {
      host = new URL(current.tab.url).hostname.split(".")[0] || "page";
    } catch (_error) {
      host = "page";
    }
    const stamp = current.exportedAt.replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
    const target = current.dynamics && current.dynamics.target && current.dynamics.target.entity ? `-${current.dynamics.target.entity}` : "";
    return `agentor-export-${host}${target}-${stamp}.json`;
  }

  nodes.download.addEventListener("click", () => {
    if (!currentJson) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([currentJson], { type: "application/json" }));
    link.download = fileName();
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  });

  nodes.copy.addEventListener("click", async () => {
    if (!currentJson) return;
    try {
      await navigator.clipboard.writeText(currentJson);
      show("Copié dans le presse-papiers.", "ok");
    } catch (error) {
      show(`Copie impossible : ${String((error && error.message) || error)}`, "error");
    }
  });

  nodes.retry.addEventListener("click", collect);
  nodes.values.addEventListener("change", collect);

  void collect();
})();
