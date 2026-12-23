// Portal: reads the products and their spare parts for the SKU groups of Agentor
// (job "portal.products", protocol 2).
//
// What the page shows is read as it is: a product sheet gives its own parts, a
// list of products gives the sheets it links to, each opened in the background
// with the agent's own session and read the same way. Nothing on the Portal is
// clicked, filled or sent.
//
// Spare part rows are the ones Cairm already reads: a cell whose id ends in
// -COL_SPAREPART holds the SKU, the -COL_DESCRIPTION cell of the same row its
// name.

const AGENTOR_PORTAL_PRODUCT_PATH = /\/ts_product\/frmfiche_product\//i;
const AGENTOR_PORTAL_PAGE_PATH = /\/ts_product\//i;
const AGENTOR_PORTAL_MAX_SHEETS = 400;
const AGENTOR_PORTAL_PARALLEL = 4;
// The labels a product sheet gives its name under, in the Portal's naming.
const AGENTOR_PORTAL_NAME_SELECTORS = [
  "#tzLIB_NOM_PRODUIT",
  "[id^='tzLIB_NOM']",
  "[id*='NOM_PRODUIT']",
  "[id*='LIB_PRODUIT']",
  "[id*='DESIGNATION']"
];

let agentorPortalEnabled = false;
let agentorPortalTimer = 0;
let agentorPortalRunning = false;

function agentorPortalClean(value) {
  return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
}

function agentorPortalReadParts(doc) {
  const parts = [];
  const seen = new Set();
  for (const skuCell of doc.querySelectorAll('td[id$="-COL_SPAREPART"]')) {
    const sku = agentorPortalClean(skuCell.textContent).replace(/\s+/g, "");
    if (!sku || seen.has(sku)) continue;
    seen.add(sku);
    const row = skuCell.closest("tr");
    const nameCell = row && row.querySelector('td[id$="-COL_DESCRIPTION"]');
    parts.push({ sku, name: agentorPortalClean(nameCell && nameCell.textContent) });
  }
  return parts;
}

function agentorPortalReadName(doc) {
  for (const selector of AGENTOR_PORTAL_NAME_SELECTORS) {
    const node = doc.querySelector(selector);
    const value = agentorPortalClean(node && ("value" in node && node.value ? node.value : node.textContent));
    if (value) return value;
  }
  const heading = doc.querySelector("h1, h2");
  const fromHeading = agentorPortalClean(heading && heading.textContent);
  if (fromHeading) return fromHeading;
  return agentorPortalClean(doc.title).replace(/\s*[|–-]\s*Portal.*$/i, "");
}

// Links to product sheets, with the text the list shows for each.
function agentorPortalReadSheetLinks(doc, baseHref) {
  const links = new Map();
  for (const anchor of doc.querySelectorAll("a[href]")) {
    let url;
    try {
      url = new URL(anchor.getAttribute("href"), baseHref);
    } catch (_error) {
      continue;
    }
    if (url.origin !== window.location.origin || !AGENTOR_PORTAL_PRODUCT_PATH.test(url.pathname)) continue;
    url.hash = "";
    if (links.has(url.href)) continue;
    const row = anchor.closest("tr");
    links.set(url.href, agentorPortalClean(anchor.textContent) || agentorPortalClean(row && row.textContent));
  }
  return [...links].map(([href, label]) => ({ href, label }));
}

function agentorPortalCanRead() {
  if (!AGENTOR_PORTAL_PAGE_PATH.test(window.location.pathname)) return false;
  return (
    !!document.querySelector('td[id$="-COL_SPAREPART"]') ||
    agentorPortalReadSheetLinks(document, window.location.href).length > 0
  );
}

async function agentorPortalReadSheet(link) {
  const response = await fetch(link.href, { credentials: "include" });
  if (!response.ok) return null;
  const doc = new DOMParser().parseFromString(await response.text(), "text/html");
  return { name: agentorPortalReadName(doc) || link.label, parts: agentorPortalReadParts(doc) };
}

async function agentorPortalReadCatalog() {
  const products = [];
  const here = agentorPortalReadParts(document);
  if (here.length) products.push({ name: agentorPortalReadName(document), parts: here });

  const current = window.location.href.split("#")[0];
  const links = agentorPortalReadSheetLinks(document, window.location.href)
    .filter((link) => link.href !== current)
    .slice(0, AGENTOR_PORTAL_MAX_SHEETS);
  let next = 0;
  let opened = 0;
  const worker = async () => {
    while (next < links.length) {
      const link = links[next];
      next += 1;
      try {
        const product = await agentorPortalReadSheet(link);
        if (product) opened += 1;
        if (product && product.name) products.push(product);
      } catch (_error) {
        // One sheet that does not open leaves the others.
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(AGENTOR_PORTAL_PARALLEL, links.length) }, worker));
  return { products, sheets: links.length, opened };
}

async function agentorPortalRunJob(job) {
  if (job.kind !== "portal.products") return { ok: false, reason: "unknown-kind" };
  const { products, sheets, opened } = await agentorPortalReadCatalog();
  // What the page linked to and what could be opened, for the message Agentor shows.
  if (!products.some((product) => product.parts.length)) {
    return { ok: false, reason: `empty-portal:${sheets}/${opened}` };
  }
  return {
    ok: true,
    data: { source: window.location.href.split("#")[0], readAt: new Date().toISOString(), products }
  };
}

async function agentorPortalRunJobs() {
  if (!agentorPortalEnabled || agentorPortalRunning || !agentorPortalCanRead()) return;
  agentorPortalRunning = true;
  try {
    const response = await new Promise((resolve) => {
      chrome.runtime.sendMessage(
        { type: "agentor-bridge-jobs", abilities: ["portal.products"] },
        (value) => resolve(chrome.runtime.lastError ? null : value)
      );
    });
    const jobs = response && Array.isArray(response.jobs) ? response.jobs : [];
    for (const job of jobs) {
      let result;
      try {
        result = await agentorPortalRunJob(job);
      } catch (error) {
        result = { ok: false, reason: String((error && error.message) || error).slice(0, 120) };
      }
      chrome.runtime.sendMessage({
        type: "agentor-bridge-job-result",
        id: job.id,
        result: { protocol: AGENTOR_BRIDGE_JOB_PROTOCOL, ...result }
      });
    }
  } finally {
    agentorPortalRunning = false;
  }
}

function agentorPortalSchedule() {
  if (agentorPortalTimer) window.clearTimeout(agentorPortalTimer);
  agentorPortalTimer = 0;
  if (!agentorPortalEnabled) return;
  const delay = document.hidden ? AGENTOR_BRIDGE_BACKGROUND_POLL_MS : AGENTOR_BRIDGE_POLL_MS;
  agentorPortalTimer = window.setTimeout(() => {
    void agentorPortalRunJobs();
    agentorPortalSchedule();
  }, delay);
}

function agentorPortalReadEnabled() {
  chrome.storage.local.get(AGENTOR_BRIDGE_SETTINGS_KEY, (stored) => {
    const settings = (stored && stored[AGENTOR_BRIDGE_SETTINGS_KEY]) || {};
    agentorPortalEnabled = settings.enabled === true;
    agentorPortalSchedule();
  });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[AGENTOR_BRIDGE_SETTINGS_KEY]) agentorPortalReadEnabled();
});
document.addEventListener("visibilitychange", agentorPortalSchedule);
agentorPortalReadEnabled();
