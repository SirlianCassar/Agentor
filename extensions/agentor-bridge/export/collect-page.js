// Describes the page it runs in, for the export of the active tab.
//
// Injected by export.js with chrome.scripting.executeScript into every frame
// the extension can reach, in the page's own world (so the page's globals are
// visible). The function is serialized on its own: it must not use anything
// defined outside of it.
//
// Read only. Nothing is clicked, typed or submitted; secrets (passwords,
// tokens, anti-forgery fields) are masked before they leave the page.

function agentorBridgeExportCollectPage(options) {
  const includeValues = !(options && options.values === false);
  const isTop = (() => {
    try {
      return window.top === window;
    } catch (_error) {
      return false;
    }
  })();
  const LIMITS = {
    text: isTop ? 30000 : 8000,
    fields: 500,
    actions: 400,
    links: 400,
    rows: 25,
    tables: 40,
    resources: 800,
    globals: 400,
    preview: 300,
    storageValue: 400
  };
  const errors = [];
  const out = {};

  const section = (name, build) => {
    try {
      const value = build();
      if (value !== undefined) out[name] = value;
    } catch (error) {
      errors.push({ section: name, error: String((error && error.message) || error).slice(0, 300) });
    }
  };

  const clip = (value, max) => {
    const text = String(value == null ? "" : value);
    return text.length > max ? `${text.slice(0, max)}… [+${text.length - max} car.]` : text;
  };
  const clean = (value) => String(value == null ? "" : value).replace(/\s+/g, " ").trim();

  const SECRET_NAME = /pass(word|wd)?\b|pwd|token|secret|csrf|xsrf|verification|bearer|jwt|api[-_]?key|auth|session|signature|__viewstate|__eventvalidation/i;
  const looksSecret = (value) =>
    /^eyJ[\w-]+\.[\w-]+\.[\w-]*$/.test(value) || (/^[A-Za-z0-9+/=_-]{48,}$/.test(value) && !/^\d+$/.test(value));
  const mask = (name, value) => {
    const text = String(value == null ? "" : value);
    if (!text) return text;
    if (SECRET_NAME.test(String(name || "")) || looksSecret(text)) return `[masqué · ${text.length} car.]`;
    return text;
  };
  const maskUrl = (href) => {
    try {
      const url = new URL(href, window.location.href);
      for (const [key, value] of Array.from(url.searchParams.entries())) {
        if (SECRET_NAME.test(key) || looksSecret(value)) url.searchParams.set(key, "[masqué]");
      }
      return url.href;
    } catch (_error) {
      return String(href || "");
    }
  };

  const cssEscape = (value) =>
    window.CSS && typeof window.CSS.escape === "function"
      ? window.CSS.escape(value)
      : String(value).replace(/[^\w-]/g, (character) => `\\${character}`);

  const isUnique = (selector) => {
    try {
      return document.querySelectorAll(selector).length === 1;
    } catch (_error) {
      return false;
    }
  };

  // The shortest selector that finds this element again, and only it.
  const selectorOf = (element) => {
    const tag = element.tagName.toLowerCase();
    if (element.id && isUnique(`#${cssEscape(element.id)}`)) return `#${cssEscape(element.id)}`;
    for (const attribute of ["name", "data-id", "data-testid", "aria-label", "formcontrolname", "ng-model"]) {
      const value = element.getAttribute(attribute);
      if (!value) continue;
      const selector = `${tag}[${attribute}="${value.replace(/["\\]/g, "\\$&")}"]`;
      if (isUnique(selector)) return selector;
    }
    const path = [];
    let node = element;
    while (node && node.nodeType === 1 && path.length < 6) {
      let part = node.tagName.toLowerCase();
      if (node.id && isUnique(`#${cssEscape(node.id)}`)) {
        path.unshift(`#${cssEscape(node.id)}`);
        break;
      }
      const parent = node.parentElement;
      if (parent) {
        const same = Array.from(parent.children).filter((child) => child.tagName === node.tagName);
        if (same.length > 1) part += `:nth-of-type(${same.indexOf(node) + 1})`;
      }
      path.unshift(part);
      node = parent;
    }
    return path.join(" > ");
  };

  const isVisible = (element) => {
    const rects = element.getClientRects();
    if (!rects.length || rects[0].width === 0 || rects[0].height === 0) return false;
    const style = window.getComputedStyle(element);
    return style.visibility !== "hidden" && style.display !== "none";
  };

  // Every label the field could be found by, most specific first.
  const labelsOf = (element) => {
    const labels = [];
    const push = (value) => {
      const text = clean(value);
      if (text && text.length <= 160 && !labels.includes(text)) labels.push(text);
    };
    if (element.id) {
      for (const label of document.querySelectorAll(`label[for="${cssEscape(element.id)}"]`)) push(label.textContent);
    }
    const wrapping = element.closest("label");
    if (wrapping) push(wrapping.textContent);
    const labelledBy = element.getAttribute("aria-labelledby");
    if (labelledBy) {
      for (const id of labelledBy.split(/\s+/)) {
        const node = document.getElementById(id);
        if (node) push(node.textContent);
      }
    }
    push(element.getAttribute("aria-label"));
    push(element.getAttribute("placeholder"));
    push(element.getAttribute("title"));
    // Table layouts (ASP.NET portals): the label sits in the cell before.
    const cell = element.closest("td, th");
    if (cell && cell.previousElementSibling) push(cell.previousElementSibling.textContent);
    // A short caption just before the field, not a whole block that happens to precede it.
    const previous = element.previousElementSibling;
    if (
      previous &&
      /^(label|span|b|strong|em|p|div|dt|legend)$/i.test(previous.tagName) &&
      !previous.querySelector("input, select, textarea, table") &&
      clean(previous.textContent).length <= 60
    ) {
      push(previous.textContent);
    }
    return labels;
  };

  const dataAttributes = (element) => {
    const data = {};
    for (const attribute of Array.from(element.attributes)) {
      if (attribute.name.startsWith("data-")) data[attribute.name] = clip(mask(attribute.name, attribute.value), 120);
    }
    return Object.keys(data).length ? data : undefined;
  };

  // --- The page itself -------------------------------------------------------

  section("page", () => {
    const decode = (value) => {
      let text = String(value || "");
      for (let pass = 0; pass < 2; pass += 1) {
        try {
          const decoded = decodeURIComponent(text);
          if (decoded === text) break;
          text = decoded;
        } catch (_error) {
          break;
        }
      }
      return text;
    };
    const params = {};
    const route = `${window.location.search}&${window.location.hash.replace(/^#/, "")}`;
    for (const pair of decode(route).split(/[?&#]/)) {
      const index = pair.indexOf("=");
      if (index <= 0) continue;
      const key = pair.slice(0, index);
      params[key] = clip(mask(key, pair.slice(index + 1)), 300);
    }
    let frameElement = null;
    try {
      frameElement = window.frameElement;
    } catch (_error) {
      frameElement = null;
    }
    return {
      url: maskUrl(window.location.href),
      origin: window.location.origin,
      path: window.location.pathname,
      params,
      title: document.title,
      lang: document.documentElement.lang || undefined,
      charset: document.characterSet,
      contentType: document.contentType,
      readyState: document.readyState,
      referrer: document.referrer ? maskUrl(document.referrer) : undefined,
      lastModified: document.lastModified,
      isTop,
      frame: frameElement
        ? { id: frameElement.id || undefined, name: frameElement.getAttribute("name") || undefined, title: frameElement.title || undefined }
        : undefined,
      viewport: { width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio },
      elementCount: document.getElementsByTagName("*").length
    };
  });

  section("meta", () =>
    Array.from(document.querySelectorAll("meta"))
      .map((meta) => {
        const name = meta.getAttribute("name") || meta.getAttribute("property") || meta.getAttribute("http-equiv");
        return name ? { name, content: clip(mask(name, meta.getAttribute("content")), 300) } : null;
      })
      .filter(Boolean)
  );

  // --- Entry points and imports ---------------------------------------------

  section("scripts", () => {
    const external = [];
    const inline = [];
    const data = [];
    let importMap;
    Array.from(document.scripts).forEach((script, index) => {
      const type = script.type || "text/javascript";
      if (script.src) {
        external.push({
          src: maskUrl(script.src),
          type,
          module: type === "module" || undefined,
          async: script.async || undefined,
          defer: script.defer || undefined,
          id: script.id || undefined
        });
        return;
      }
      const source = script.textContent || "";
      if (type === "importmap") {
        try {
          importMap = JSON.parse(source);
        } catch (_error) {
          importMap = clip(source, 4000);
        }
        return;
      }
      if (/json/i.test(type)) {
        let parsed;
        try {
          parsed = JSON.parse(source);
        } catch (_error) {
          parsed = undefined;
        }
        data.push({ index, id: script.id || undefined, type, length: source.length, content: parsed === undefined ? clip(source, 3000) : parsed });
        return;
      }
      if (/javascript|ecmascript|module|^$/i.test(type)) {
        inline.push({ index, id: script.id || undefined, type, length: source.length, preview: clip(clean(source), LIMITS.preview) });
      }
    });
    const links = Array.from(document.querySelectorAll("link[rel]")).map((link) => ({
      rel: link.getAttribute("rel"),
      href: link.href ? maskUrl(link.href) : undefined,
      as: link.getAttribute("as") || undefined,
      type: link.getAttribute("type") || undefined
    }));
    return { external, inline, data, importMap, links };
  });

  // What the page has actually loaded and called: the API endpoints show up here.
  section("network", () => {
    const entries = performance.getEntriesByType("resource");
    const resources = entries.slice(-LIMITS.resources).map((entry) => ({
      url: clip(maskUrl(entry.name), 500),
      initiator: entry.initiatorType,
      start: Math.round(entry.startTime),
      duration: Math.round(entry.duration),
      size: entry.transferSize || undefined
    }));
    const endpoints = new Map();
    for (const entry of entries) {
      if (!/fetch|xmlhttprequest|beacon|other/.test(entry.initiatorType)) continue;
      let key = entry.name;
      let query = "";
      try {
        const url = new URL(entry.name);
        key = `${url.origin}${url.pathname}`;
        query = url.search;
      } catch (_error) {
        // Kept whole.
      }
      const known = endpoints.get(key) || { endpoint: key, count: 0, initiator: entry.initiatorType, sampleQuery: undefined };
      known.count += 1;
      if (!known.sampleQuery && query) known.sampleQuery = clip(maskUrl(entry.name).slice(key.length), 400);
      endpoints.set(key, known);
    }
    const navigation = performance.getEntriesByType("navigation")[0];
    let serviceWorker;
    try {
      serviceWorker = navigator.serviceWorker && navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : undefined;
    } catch (_error) {
      serviceWorker = undefined;
    }
    return {
      totalResources: entries.length,
      endpoints: Array.from(endpoints.values()).sort((a, b) => b.count - a.count),
      resources,
      navigation: navigation
        ? {
            type: navigation.type,
            duration: Math.round(navigation.duration),
            domContentLoaded: Math.round(navigation.domContentLoadedEventEnd),
            transferSize: navigation.transferSize || undefined
          }
        : undefined,
      serviceWorker
    };
  });

  // The globals the page adds to a blank window: its own modules and objects.
  section("globals", () => {
    let baseline = new Set();
    try {
      const probe = document.createElement("iframe");
      probe.style.display = "none";
      (document.body || document.documentElement).appendChild(probe);
      baseline = new Set(Object.getOwnPropertyNames(probe.contentWindow));
      probe.remove();
    } catch (_error) {
      baseline = new Set();
    }
    const names = Object.getOwnPropertyNames(window).filter(
      (name) => !baseline.has(name) && !/^\d+$/.test(name) && !name.startsWith("on")
    );
    const describe = (name) => {
      let value;
      try {
        value = window[name];
      } catch (_error) {
        return { name, type: "inaccessible" };
      }
      const type = value === null ? "null" : typeof value;
      if (type === "function") {
        let keys = [];
        try {
          keys = Object.keys(value).slice(0, 30);
        } catch (_error) {
          keys = [];
        }
        return { name, type, arity: value.length, keys: keys.length ? keys : undefined };
      }
      if (type === "object") {
        try {
          if (value.window === value) return { name, type: "window" };
          if (value instanceof Node) return { name, type: "node", tag: value.nodeName };
          const constructor = value.constructor && value.constructor.name;
          if (Array.isArray(value)) return { name, type: "array", length: value.length };
          const keys = Object.keys(value);
          const version = value.version || value.VERSION || (value.fn && value.fn.jquery);
          return {
            name,
            type: constructor && constructor !== "Object" ? constructor : "object",
            version: typeof version === "string" || typeof version === "number" ? String(version) : undefined,
            keyCount: keys.length,
            keys: keys.slice(0, 40)
          };
        } catch (_error) {
          return { name, type: "object" };
        }
      }
      if (type === "string") return { name, type, value: clip(mask(name, value), 200) };
      return { name, type, value: type === "number" || type === "boolean" ? value : undefined };
    };
    return { count: names.length, items: names.slice(0, LIMITS.globals).map(describe) };
  });

  section("frameworks", () => {
    const found = {};
    const probe = (name, read) => {
      try {
        const value = read();
        if (value !== undefined && value !== null && value !== false && value !== "") found[name] = value === true ? true : String(value);
      } catch (_error) {
        // Absent.
      }
    };
    const w = window;
    probe("jquery", () => w.jQuery && w.jQuery.fn && w.jQuery.fn.jquery);
    probe("jqueryUi", () => w.jQuery && w.jQuery.ui && w.jQuery.ui.version);
    probe("bootstrap", () => (w.bootstrap && w.bootstrap.Tooltip && w.bootstrap.Tooltip.VERSION) || (w.jQuery && w.jQuery.fn.tooltip && w.jQuery.fn.tooltip.Constructor && w.jQuery.fn.tooltip.Constructor.VERSION));
    probe("angularjs", () => w.angular && w.angular.version && w.angular.version.full);
    probe("angular", () => {
      const node = document.querySelector("[ng-version]");
      return node && node.getAttribute("ng-version");
    });
    probe("react", () => (w.React && w.React.version) || (document.querySelector("[data-reactroot]") ? true : undefined) ||
      (Array.from(document.querySelectorAll("body, body > *")).some((node) => Object.keys(node).some((key) => key.startsWith("__react"))) || undefined));
    probe("vue", () => (w.Vue && w.Vue.version) || (document.querySelector("[data-v-app]") ? true : undefined));
    probe("knockout", () => w.ko && w.ko.version);
    probe("kendo", () => w.kendo && w.kendo.version);
    probe("telerik", () => (w.Telerik || w.$telerik ? true : undefined));
    probe("aspnetWebForms", () => (typeof w.__doPostBack === "function" || document.getElementById("__VIEWSTATE") ? true : undefined));
    probe("msAjax", () => (w.Sys && w.Sys.WebForms ? true : undefined));
    probe("blazor", () => (w.Blazor ? true : undefined));
    probe("requirejs", () => w.requirejs && (w.requirejs.version || true));
    probe("webpack", () => {
      const chunks = Object.keys(w).filter((key) => /^webpackChunk|^webpackJsonp/.test(key));
      return chunks.length ? chunks.join(",") : undefined;
    });
    probe("lodash", () => w._ && w._.VERSION);
    probe("moment", () => w.moment && w.moment.version);
    probe("axios", () => (w.axios ? true : undefined));
    probe("dynamicsXrm", () => w.Xrm && w.Xrm.Utility && w.Xrm.Utility.getGlobalContext().getVersion());
    probe("powerPages", () => (w.Microsoft && w.Microsoft.Dynamic365 && w.Microsoft.Dynamic365.Portal ? true : undefined));
    probe("fluentUi", () => (document.querySelector("[class*='ms-Fabric'], [class*='fui-']") ? true : undefined));
    return found;
  });

  // RequireJS keeps its module map: the page's own imports, by name.
  section("modules", () => {
    const require = window.requirejs || window.require;
    if (!require || !require.s || !require.s.contexts) return undefined;
    const context = require.s.contexts._ || {};
    return {
      baseUrl: context.config && context.config.baseUrl,
      paths: context.config && context.config.paths,
      defined: Object.keys(context.defined || {}).slice(0, 500)
    };
  });

  // --- Forms, fields and actions --------------------------------------------

  section("forms", () =>
    Array.from(document.forms).map((form) => ({
      id: form.id || undefined,
      name: form.getAttribute("name") || undefined,
      action: form.getAttribute("action") ? maskUrl(form.action) : undefined,
      method: (form.getAttribute("method") || "get").toLowerCase(),
      enctype: form.enctype,
      selector: selectorOf(form),
      fieldCount: form.elements.length
    }))
  );

  section("fields", () => {
    const nodes = Array.from(document.querySelectorAll("input, select, textarea, [contenteditable='true'], [contenteditable=''], [role='textbox'], [role='combobox']"));
    const items = [];
    const hidden = [];
    for (const element of nodes) {
      const tag = element.tagName.toLowerCase();
      const type = (element.getAttribute("type") || (tag === "input" ? "text" : tag)).toLowerCase();
      const name = element.getAttribute("name") || element.id || "";
      if (type === "hidden") {
        hidden.push({ name: name || undefined, length: String(element.value || "").length, value: includeValues ? clip(mask(name, element.value), 200) : undefined });
        continue;
      }
      if (items.length >= LIMITS.fields) continue;
      const field = {
        tag,
        type,
        name: element.getAttribute("name") || undefined,
        id: element.id || undefined,
        labels: labelsOf(element),
        selector: selectorOf(element),
        form: element.form ? element.form.id || element.form.getAttribute("name") || "(sans id)" : undefined,
        visible: isVisible(element),
        required: element.required || element.getAttribute("aria-required") === "true" || undefined,
        disabled: element.disabled || undefined,
        readOnly: element.readOnly || element.getAttribute("aria-readonly") === "true" || undefined,
        maxLength: element.maxLength > 0 ? element.maxLength : undefined,
        pattern: element.getAttribute("pattern") || undefined,
        autocomplete: element.getAttribute("autocomplete") || undefined,
        data: dataAttributes(element)
      };
      if (tag === "select") {
        field.options = Array.from(element.options).slice(0, 80).map((option) => ({
          value: option.value,
          text: clean(option.text),
          selected: option.selected || undefined
        }));
        if (element.options.length > 80) field.optionCount = element.options.length;
      }
      if (includeValues) {
        if (type === "checkbox" || type === "radio") field.checked = element.checked;
        else if (type === "password") field.value = element.value ? "[masqué]" : "";
        else if (tag === "select") field.value = element.value;
        else if ("value" in element && tag !== "div") field.value = clip(mask(name, element.value), 2000);
        else field.value = clip(clean(element.textContent), 2000);
      }
      items.push(field);
    }
    return { count: nodes.length, items, hidden };
  });

  section("actions", () => {
    const nodes = Array.from(
      document.querySelectorAll("button, input[type='submit'], input[type='button'], input[type='image'], input[type='reset'], [role='button'], [role='menuitem'], [role='tab'], a[onclick], [onclick]:not(a):not(button)")
    );
    return {
      count: nodes.length,
      items: nodes.slice(0, LIMITS.actions).map((element) => ({
        tag: element.tagName.toLowerCase(),
        role: element.getAttribute("role") || undefined,
        type: element.getAttribute("type") || undefined,
        text: clip(clean(element.innerText || element.value || element.getAttribute("aria-label") || element.title), 120),
        id: element.id || undefined,
        name: element.getAttribute("name") || undefined,
        selector: selectorOf(element),
        onclick: element.getAttribute("onclick") ? clip(element.getAttribute("onclick"), 300) : undefined,
        formAction: element.getAttribute("formaction") || undefined,
        visible: isVisible(element),
        disabled: element.disabled || element.getAttribute("aria-disabled") === "true" || undefined,
        data: dataAttributes(element)
      }))
    };
  });

  section("links", () => {
    const anchors = Array.from(document.querySelectorAll("a[href]"));
    const scripted = [];
    const seen = new Set();
    const items = [];
    for (const anchor of anchors) {
      const raw = anchor.getAttribute("href") || "";
      const text = clip(clean(anchor.innerText || anchor.title || anchor.getAttribute("aria-label")), 120);
      if (/^javascript:/i.test(raw)) {
        scripted.push({ text, code: clip(raw.replace(/^javascript:/i, ""), 300), selector: selectorOf(anchor) });
        continue;
      }
      const href = maskUrl(anchor.href);
      if (seen.has(href) || items.length >= LIMITS.links) continue;
      seen.add(href);
      items.push({ text, href, target: anchor.target || undefined });
    }
    return { count: anchors.length, items, scripted: scripted.slice(0, 200) };
  });

  // Inline handlers are entry points too: they name the page's functions.
  section("handlers", () => {
    const found = new Map();
    for (const element of document.querySelectorAll("*")) {
      for (const attribute of element.attributes) {
        if (!attribute.name.startsWith("on")) continue;
        const code = clip(attribute.value.trim(), 200);
        const key = `${attribute.name}:${code}`;
        const known = found.get(key) || { event: attribute.name, code, count: 0 };
        known.count += 1;
        found.set(key, known);
      }
      if (found.size > 300) break;
    }
    return Array.from(found.values()).sort((a, b) => b.count - a.count);
  });

  // ASP.NET Web Forms portals: post-back targets and state fields.
  section("aspnet", () => {
    const viewState = document.getElementById("__VIEWSTATE");
    const postBacks = new Map();
    const pattern = /__doPostBack\(\s*['"]([^'"]*)['"]\s*,\s*['"]([^'"]*)['"]/g;
    for (const element of document.querySelectorAll("[href*='__doPostBack'], [onclick*='__doPostBack']")) {
      const source = `${element.getAttribute("href") || ""} ${element.getAttribute("onclick") || ""}`;
      for (const match of source.matchAll(pattern)) {
        const key = `${match[1]}|${match[2]}`;
        if (!postBacks.has(key)) {
          postBacks.set(key, { target: match[1], argument: match[2] || undefined, text: clip(clean(element.innerText || element.value), 100) });
        }
      }
    }
    if (!viewState && !postBacks.size && typeof window.__doPostBack !== "function") return undefined;
    return {
      viewStateLength: viewState ? viewState.value.length : undefined,
      viewStateGenerator: (document.getElementById("__VIEWSTATEGENERATOR") || {}).value,
      eventValidation: !!document.getElementById("__EVENTVALIDATION"),
      antiForgery: Array.from(document.querySelectorAll("input[name*='RequestVerificationToken' i]")).map((input) => input.name),
      updatePanels: Array.from(document.querySelectorAll("[id*='UpdatePanel' i]")).map((node) => node.id).slice(0, 50),
      postBacks: Array.from(postBacks.values()).slice(0, 300)
    };
  });

  // --- Data the page shows --------------------------------------------------

  section("tables", () => {
    const tables = Array.from(document.querySelectorAll("table, [role='grid'], [role='table']"));
    return {
      count: tables.length,
      items: tables.slice(0, LIMITS.tables).map((table) => {
        const rows = Array.from(table.querySelectorAll("tr, [role='row']"));
        const headerCells = Array.from(table.querySelectorAll("thead th, [role='columnheader']"));
        const headers = (headerCells.length ? headerCells : Array.from((rows[0] || table).querySelectorAll("th"))).map((cell) => clip(clean(cell.textContent), 80));
        return {
          id: table.id || undefined,
          className: clip(table.className && typeof table.className === "string" ? table.className : "", 120) || undefined,
          selector: selectorOf(table),
          caption: table.caption ? clean(table.caption.textContent) : table.getAttribute("aria-label") || undefined,
          headers,
          rowCount: rows.length,
          rows: includeValues
            ? rows.slice(0, LIMITS.rows).map((row) =>
                Array.from(row.querySelectorAll("td, th, [role='gridcell'], [role='cell']")).map((cell) => clip(clean(cell.textContent), 160))
              )
            : undefined
        };
      })
    };
  });

  // Templates the page can render or load: <template>, text/x-* script blocks,
  // Angular / Knockout markers.
  section("templates", () => {
    const items = [];
    for (const template of document.querySelectorAll("template")) {
      items.push({ kind: "template", id: template.id || undefined, length: template.innerHTML.length, preview: clip(clean(template.innerHTML), 500) });
    }
    for (const script of document.querySelectorAll("script[type]")) {
      const type = script.type.toLowerCase();
      if (/javascript|ecmascript|module|json|importmap/.test(type)) continue;
      items.push({ kind: "script", type, id: script.id || undefined, length: script.textContent.length, preview: clip(clean(script.textContent), 800) });
    }
    for (const node of document.querySelectorAll("ng-template, [ng-template], [data-template], [data-template-id]")) {
      items.push({
        kind: "marker",
        tag: node.tagName.toLowerCase(),
        id: node.id || node.getAttribute("data-template") || node.getAttribute("data-template-id") || undefined,
        length: node.innerHTML.length
      });
    }
    const bindings = new Map();
    for (const node of document.querySelectorAll("[data-bind]")) {
      for (const part of node.getAttribute("data-bind").split(",")) {
        const name = part.split(":")[0].trim();
        if (name) bindings.set(name, (bindings.get(name) || 0) + 1);
      }
    }
    return {
      items: items.slice(0, 200),
      knockoutBindings: bindings.size ? Object.fromEntries(bindings) : undefined
    };
  });

  section("structure", () => {
    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, [role='heading']"))
      .slice(0, 150)
      .map((node) => ({ level: node.tagName.toLowerCase(), text: clip(clean(node.textContent), 160) }))
      .filter((heading) => heading.text);
    const customElements = new Map();
    const dataNames = new Map();
    for (const element of document.querySelectorAll("*")) {
      const tag = element.tagName.toLowerCase();
      if (tag.includes("-")) customElements.set(tag, (customElements.get(tag) || 0) + 1);
      for (const attribute of element.attributes) {
        if (attribute.name.startsWith("data-")) dataNames.set(attribute.name, (dataNames.get(attribute.name) || 0) + 1);
      }
    }
    const top = (map, count) => Object.fromEntries(Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, count));
    const iframes = Array.from(document.querySelectorAll("iframe, frame")).map((frame) => {
      let sameOrigin = false;
      try {
        sameOrigin = !!frame.contentDocument;
      } catch (_error) {
        sameOrigin = false;
      }
      return {
        id: frame.id || undefined,
        name: frame.getAttribute("name") || undefined,
        title: frame.title || undefined,
        src: frame.src ? clip(maskUrl(frame.src), 400) : undefined,
        sameOrigin,
        visible: isVisible(frame)
      };
    });
    return {
      headings,
      iframes,
      customElements: top(customElements, 80),
      dataAttributes: top(dataNames, 120),
      shadowRoots: Array.from(document.querySelectorAll("*")).filter((element) => element.shadowRoot).length
    };
  });

  section("storage", () => {
    const read = (store) => {
      const items = [];
      try {
        for (let index = 0; index < store.length; index += 1) {
          const key = store.key(index);
          const value = store.getItem(key) || "";
          items.push({ key, length: value.length, value: includeValues ? clip(mask(key, value), LIMITS.storageValue) : undefined });
        }
      } catch (_error) {
        // Storage denied in this frame.
      }
      return items;
    };
    return {
      local: read(window.localStorage),
      session: read(window.sessionStorage),
      // Names only: what is readable from script, never the values.
      cookies: document.cookie ? document.cookie.split(";").map((pair) => pair.split("=")[0].trim()).filter(Boolean) : []
    };
  });

  if (includeValues) {
    section("text", () => clip((document.body && document.body.innerText) || "", LIMITS.text));
    section("selection", () => {
      const selection = String(window.getSelection ? window.getSelection() : "").trim();
      return selection ? clip(selection, 4000) : undefined;
    });
  }

  out.errors = errors;
  return out;
}
