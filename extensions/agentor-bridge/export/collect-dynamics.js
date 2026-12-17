// Describes the Dynamics 365 page of the active tab, for the export.
//
// Injected by export.js into the top frame of a CRM tab, in the page's own
// world: the Xrm client API is read there, and the Dataverse Web API is called
// with the session of the browser, the same way content/dataverse.js does.
// The function is serialized on its own: it must not use anything defined
// outside of it.
//
// Read only: every Dataverse call is a GET. Nothing is created, merged or
// saved in the CRM by an export.

async function agentorBridgeExportCollectDynamics(options) {
  const includeValues = !(options && options.values === false);
  const API = "/api/data/v9.2";
  const origin = window.location.origin;
  const out = { origin, collectedAt: new Date().toISOString() };
  const errors = [];
  const queries = [];

  const text = (value) => (typeof value === "string" ? value.trim() : "");
  const clip = (value, max) => {
    const value_ = String(value == null ? "" : value);
    return value_.length > max ? `${value_.slice(0, max)}… [+${value_.length - max} car.]` : value_;
  };
  const guid = (value) => text(value).replace(/[{}]/g, "").toLowerCase();
  const label = (value) =>
    (value && value.UserLocalizedLabel && value.UserLocalizedLabel.Label) ||
    (value && Array.isArray(value.LocalizedLabels) && value.LocalizedLabels[0] && value.LocalizedLabels[0].Label) ||
    undefined;
  const safe = (read) => {
    try {
      const value = read();
      return value === null ? undefined : value;
    } catch (_error) {
      return undefined;
    }
  };
  const SECRET_NAME = /pass(word|wd)?\b|pwd|token|secret|api[-_]?key|bearer|signature|clientsecret/i;

  // GET only, on purpose: an export never writes in the CRM.
  async function api(path, timeout = 20000) {
    const entry = { path: clip(path, 500) };
    queries.push(entry);
    const started = performance.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(`${origin}${path}`, {
        credentials: "include",
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "OData-MaxVersion": "4.0",
          "OData-Version": "4.0",
          Prefer: 'odata.include-annotations="*"'
        }
      });
      entry.status = response.status;
      if (!response.ok) {
        let detail = "";
        try {
          const payload = await response.json();
          detail = payload && payload.error && payload.error.message;
        } catch (_error) {
          detail = "";
        }
        throw new Error(`HTTP ${response.status}${detail ? ` — ${clip(detail, 240)}` : ""}`);
      }
      const payload = await response.json();
      if (Array.isArray(payload.value)) entry.count = payload.value.length;
      return payload;
    } finally {
      clearTimeout(timer);
      entry.ms = Math.round(performance.now() - started);
    }
  }

  async function paged(path, max) {
    const records = [];
    const seen = new Set();
    let next = path;
    while (next && records.length < max && !seen.has(next)) {
      seen.add(next);
      const payload = await api(next);
      records.push(...(Array.isArray(payload.value) ? payload.value : []));
      const link = text(payload["@odata.nextLink"]);
      next = link ? link.replace(origin, "") : "";
    }
    return records.slice(0, max);
  }

  async function step(name, build) {
    try {
      const value = await build();
      if (value !== undefined) out[name] = value;
    } catch (error) {
      errors.push({ section: name, error: clip((error && error.message) || error, 300) });
    }
  }

  // A Dataverse record, with the formatted value and the target of each
  // lookup next to the raw value. Null columns are only counted.
  function describeRecord(record) {
    const fields = {};
    let empty = 0;
    for (const key of Object.keys(record)) {
      if (key.includes("@")) continue;
      const value = record[key];
      if (value === null || value === undefined || value === "") {
        empty += 1;
        continue;
      }
      if (!includeValues) {
        fields[key] = true;
        continue;
      }
      const formatted = record[`${key}@OData.Community.Display.V1.FormattedValue`];
      const lookup = record[`${key}@Microsoft.Dynamics.CRM.lookuplogicalname`];
      const navigation = record[`${key}@Microsoft.Dynamics.CRM.associatednavigationproperty`];
      const field = {
        value: typeof value === "string" ? clip(value, 4000) : value
      };
      if (formatted !== undefined && formatted !== value) field.formatted = formatted;
      if (lookup) field.lookup = lookup;
      if (navigation) field.navigation = navigation;
      fields[key] = field;
    }
    return { fieldCount: Object.keys(fields).length, emptyCount: empty, fields };
  }

  const entitySets = new Map();
  async function entityInfo(logicalName) {
    if (entitySets.has(logicalName)) return entitySets.get(logicalName);
    const payload = await api(
      `${API}/EntityDefinitions(LogicalName='${encodeURIComponent(logicalName)}')?$select=LogicalName,EntitySetName,PrimaryIdAttribute,PrimaryNameAttribute`
    );
    const info = { entitySetName: payload.EntitySetName, primaryId: payload.PrimaryIdAttribute, primaryName: payload.PrimaryNameAttribute };
    entitySets.set(logicalName, info);
    return info;
  }

  // --- Where we are ---------------------------------------------------------

  await step("route", () => {
    let href = window.location.href;
    for (let pass = 0; pass < 2; pass += 1) {
      try {
        const decoded = decodeURIComponent(href);
        if (decoded === href) break;
        href = decoded;
      } catch (_error) {
        break;
      }
    }
    const params = {};
    for (const pair of href.split(/[?&#]/)) {
      const index = pair.indexOf("=");
      if (index > 0) params[pair.slice(0, index).toLowerCase()] = pair.slice(index + 1);
    }
    return {
      pageType: params.pagetype,
      entity: params.etn || params.entityname,
      id: guid(params.id) || undefined,
      appId: params.appid,
      formId: guid(params.formid) || undefined,
      viewId: guid(params.viewid) || undefined,
      viewType: params.viewtype,
      extraqs: params.extraqs,
      params
    };
  });

  const Xrm = window.Xrm;
  if (Xrm && Xrm.Utility && Xrm.Utility.getGlobalContext) {
    await step("context", async () => {
      const context = Xrm.Utility.getGlobalContext();
      const org = safe(() => context.organizationSettings) || {};
      const user = safe(() => context.userSettings) || {};
      const app = await Promise.resolve(safe(() => context.getCurrentAppProperties())).catch(() => undefined);
      return {
        clientUrl: safe(() => context.getClientUrl()),
        version: safe(() => context.getVersion()),
        currentAppUrl: safe(() => context.getCurrentAppUrl()),
        app,
        client: safe(() => context.client.getClient()),
        clientState: safe(() => context.client.getClientState()),
        formFactor: safe(() => context.client.getFormFactor()),
        organization: {
          id: safe(() => org.organizationId),
          uniqueName: safe(() => org.uniqueName),
          languageId: safe(() => org.languageId),
          baseCurrency: safe(() => org.baseCurrency && org.baseCurrency.name),
          isAutoSaveEnabled: safe(() => org.isAutoSaveEnabled),
          useSkypeProtocol: safe(() => org.useSkypeProtocol)
        },
        user: {
          id: guid(safe(() => user.userId)),
          name: safe(() => user.userName),
          languageId: safe(() => user.languageId),
          roles: safe(() => user.roles.get().map((role) => role.name)),
          timeZoneOffsetMinutes: safe(() => user.getTimeZoneOffsetMinutes()),
          dateFormat: safe(() => user.dateFormattingInfo && user.dateFormattingInfo.ShortDatePattern)
        }
      };
    });

    // The open form, as the client API sees it: every attribute with its type,
    // value and the controls that show it, and the tabs and sections.
    await step("form", () => {
      const page = Xrm.Page;
      if (!page || !page.data || !page.data.entity) return undefined;
      const entity = page.data.entity;
      const valueOf = (attribute) => {
        const value = attribute.getValue();
        if (value instanceof Date) return value.toISOString();
        if (Array.isArray(value)) {
          return value.map((item) =>
            item && typeof item === "object" && "id" in item ? { id: guid(item.id), name: item.name, entityType: item.entityType } : item
          );
        }
        return typeof value === "string" ? clip(value, 4000) : value;
      };
      const currentForm = safe(() => page.ui.formSelector.getCurrentItem());
      return {
        entity: safe(() => entity.getEntityName()),
        id: guid(safe(() => entity.getId())) || undefined,
        primaryValue: includeValues ? safe(() => entity.getPrimaryAttributeValue()) : undefined,
        isDirty: safe(() => entity.getIsDirty()),
        formType: safe(() => page.ui.getFormType()),
        formId: guid(safe(() => currentForm.getId())) || undefined,
        formLabel: safe(() => currentForm.getLabel()),
        availableForms: safe(() => page.ui.formSelector.items.get().map((item) => ({ id: guid(item.getId()), label: item.getLabel() }))),
        process: safe(() => {
          const process = page.data.process;
          const active = process && process.getActiveProcess();
          if (!active) return undefined;
          const stage = process.getActiveStage();
          return {
            id: guid(active.getId()),
            name: active.getName(),
            stage: stage ? stage.getName() : undefined,
            stages: active.getStages().get().map((item) => item.getName())
          };
        }),
        attributes: safe(() =>
          entity.attributes.get().map((attribute) => {
            const type = safe(() => attribute.getAttributeType());
            const item = {
              name: attribute.getName(),
              type,
              format: safe(() => attribute.getFormat()),
              required: safe(() => attribute.getRequiredLevel()),
              dirty: safe(() => attribute.getIsDirty()) || undefined,
              submitMode: safe(() => attribute.getSubmitMode()),
              maxLength: safe(() => attribute.getMaxLength()),
              controls: safe(() =>
                attribute.controls.get().map((control) => ({
                  name: control.getName(),
                  label: safe(() => control.getLabel()),
                  type: safe(() => control.getControlType()),
                  visible: safe(() => control.getVisible()),
                  disabled: safe(() => control.getDisabled())
                }))
              )
            };
            if (includeValues) {
              item.value = safe(() => valueOf(attribute));
              if (type === "optionset" || type === "multioptionset" || type === "boolean") item.text = safe(() => attribute.getText());
            }
            if (type === "optionset" || type === "multioptionset") {
              item.options = safe(() => attribute.getOptions().map((option) => ({ value: option.value, text: option.text })));
            }
            return item;
          })
        ),
        tabs: safe(() =>
          page.ui.tabs.get().map((tab) => ({
            name: tab.getName(),
            label: safe(() => tab.getLabel()),
            visible: safe(() => tab.getVisible()),
            state: safe(() => tab.getDisplayState()),
            sections: safe(() =>
              tab.sections.get().map((section) => ({
                name: section.getName(),
                label: safe(() => section.getLabel()),
                visible: safe(() => section.getVisible()),
                controls: safe(() => section.controls.get().map((control) => control.getName()))
              }))
            )
          }))
        )
      };
    });
  }

  const route = out.route || {};
  const form = out.form || {};
  const entity = text(route.entity || form.entity).toLowerCase();
  const recordId = guid(route.id || form.id);
  const formId = guid(form.formId || route.formId);
  out.target = { entity: entity || undefined, id: recordId || undefined, formId: formId || undefined };

  await step("whoAmI", () => api(`${API}/WhoAmI`).then((payload) => ({
    userId: payload.UserId,
    businessUnitId: payload.BusinessUnitId,
    organizationId: payload.OrganizationId
  })));

  // --- The entity: its columns, its relationships ---------------------------

  let entitySetName = "";
  if (entity) {
    await step("metadata", async () => {
      const payload = await api(
        `${API}/EntityDefinitions(LogicalName='${encodeURIComponent(entity)}')` +
          "?$select=LogicalName,SchemaName,EntitySetName,PrimaryIdAttribute,PrimaryNameAttribute,ObjectTypeCode,DisplayName,IsCustomEntity" +
          "&$expand=Attributes($select=LogicalName,AttributeType,AttributeTypeName,DisplayName,IsCustomAttribute,RequiredLevel,AttributeOf,IsValidForCreate,IsValidForUpdate)," +
          "ManyToOneRelationships($select=SchemaName,ReferencingAttribute,ReferencedEntity,ReferencedAttribute,ReferencingEntityNavigationPropertyName)," +
          "OneToManyRelationships($select=SchemaName,ReferencingEntity,ReferencingAttribute,ReferencedEntityNavigationPropertyName)"
      );
      entitySetName = payload.EntitySetName;
      entitySets.set(entity, { entitySetName, primaryId: payload.PrimaryIdAttribute, primaryName: payload.PrimaryNameAttribute });
      return {
        logicalName: payload.LogicalName,
        schemaName: payload.SchemaName,
        entitySetName,
        primaryId: payload.PrimaryIdAttribute,
        primaryName: payload.PrimaryNameAttribute,
        objectTypeCode: payload.ObjectTypeCode,
        displayName: label(payload.DisplayName),
        isCustom: payload.IsCustomEntity,
        attributes: (payload.Attributes || [])
          .map((attribute) => ({
            name: attribute.LogicalName,
            type: (attribute.AttributeTypeName && attribute.AttributeTypeName.Value) || attribute.AttributeType,
            label: label(attribute.DisplayName),
            custom: attribute.IsCustomAttribute || undefined,
            required: attribute.RequiredLevel && attribute.RequiredLevel.Value !== "None" ? attribute.RequiredLevel.Value : undefined,
            attributeOf: attribute.AttributeOf || undefined,
            create: attribute.IsValidForCreate,
            update: attribute.IsValidForUpdate
          }))
          .sort((a, b) => a.name.localeCompare(b.name)),
        manyToOne: (payload.ManyToOneRelationships || []).map((relation) => ({
          schemaName: relation.SchemaName,
          attribute: relation.ReferencingAttribute,
          target: relation.ReferencedEntity,
          targetAttribute: relation.ReferencedAttribute,
          navigation: relation.ReferencingEntityNavigationPropertyName
        })),
        oneToMany: (payload.OneToManyRelationships || []).slice(0, 400).map((relation) => ({
          schemaName: relation.SchemaName,
          entity: relation.ReferencingEntity,
          attribute: relation.ReferencingAttribute,
          navigation: relation.ReferencedEntityNavigationPropertyName
        }))
      };
    });
  }

  // --- The record and what hangs from it ------------------------------------

  if (entity && recordId && entitySetName) {
    let record = null;
    await step("record", async () => {
      record = await api(`${API}/${entitySetName}(${recordId})`);
      return { entity, id: recordId, ...describeRecord(record) };
    });

    // Every record a lookup of this one points to, read whole: the contact,
    // the product, the country... capped, and the plumbing entities left out.
    if (record) {
      await step("related", async () => {
        const skip = new Set(["transactioncurrency", "organization", "businessunit", "team", "systemuser", "sla", "slakpiinstance"]);
        const targets = [];
        const seen = new Set();
        for (const key of Object.keys(record)) {
          const target = record[`${key}@Microsoft.Dynamics.CRM.lookuplogicalname`];
          const id = guid(record[key]);
          if (!target || !id || skip.has(target) || seen.has(`${target}:${id}`)) continue;
          seen.add(`${target}:${id}`);
          targets.push({ attribute: key, entity: target, id, name: record[`${key}@OData.Community.Display.V1.FormattedValue`] });
        }
        const items = [];
        for (const target of targets.slice(0, 15)) {
          try {
            const info = await entityInfo(target.entity);
            const related = await api(`${API}/${info.entitySetName}(${target.id})`);
            items.push({ ...target, name: includeValues ? target.name : undefined, entitySetName: info.entitySetName, ...describeRecord(related) });
          } catch (error) {
            items.push({ ...target, name: includeValues ? target.name : undefined, error: clip((error && error.message) || error, 200) });
          }
        }
        return { lookupCount: targets.length, items };
      });
    }

    await step("activities", async () => {
      const filter = encodeURIComponent(`_regardingobjectid_value eq ${recordId}`);
      const [activities, emails, notes] = await Promise.all([
        api(`${API}/activitypointers?$select=activitytypecode,subject,createdon,actualend,statecode,statuscode&$filter=${filter}&$orderby=createdon desc&$top=50`)
          .then((payload) => payload.value || []),
        api(`${API}/emails?$select=subject,description,createdon,directioncode,statuscode,sender,torecipients,_templateid_value&$filter=${filter}&$orderby=createdon desc&$top=25`)
          .then((payload) => payload.value || []),
        api(
          `${API}/annotations?$select=subject,notetext,filename,mimetype,filesize,isdocument,createdon&$filter=${encodeURIComponent(`_objectid_value eq ${recordId}`)}&$orderby=createdon desc&$top=50`
        ).then((payload) => payload.value || [])
      ]);
      const formatted = (record, key) => record[`${key}@OData.Community.Display.V1.FormattedValue`] || record[key];
      // The CRM mail body is HTML; its text, line breaks kept, is enough to read the thread.
      const mailText = (html) => {
        const parsed = new DOMParser().parseFromString(String(html || ""), "text/html");
        for (const node of parsed.querySelectorAll("style, script")) node.remove();
        for (const node of parsed.querySelectorAll("br")) node.replaceWith("\n");
        for (const node of parsed.querySelectorAll("p, div, li, tr")) node.append("\n");
        return parsed.body.textContent.replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
      };
      const byType = {};
      for (const activity of activities) byType[activity.activitytypecode] = (byType[activity.activitytypecode] || 0) + 1;
      if (!includeValues) return { byType, emails: emails.length, notes: notes.length };
      return {
        byType,
        timeline: activities.map((activity) => ({
          type: activity.activitytypecode,
          subject: activity.subject,
          createdOn: activity.createdon,
          state: formatted(activity, "statecode")
        })),
        emails: emails.map((email) => ({
          subject: email.subject,
          createdOn: email.createdon,
          direction: email.directioncode ? "sortant" : "entrant",
          status: formatted(email, "statuscode"),
          sender: email.sender,
          to: email.torecipients,
          template: formatted(email, "_templateid_value") || undefined,
          bodyText: clip(mailText(email.description), 3000)
        })),
        notes: notes.map((note) => ({
          subject: note.subject,
          text: clip(note.notetext || "", 2000),
          file: note.isdocument ? { name: note.filename, mimeType: note.mimetype, size: note.filesize } : undefined,
          createdOn: note.createdon
        }))
      };
    });
  }

  // --- The form: its script libraries and event handlers --------------------

  if (entity) {
    await step("forms", async () => {
      const forms = await api(
        `${API}/systemforms?$select=formid,name,type,isdefault,formactivationstate&$filter=${encodeURIComponent(`objecttypecode eq '${entity}'`)}`
      ).then((payload) => payload.value || []);
      const result = {
        list: forms.map((item) => ({
          id: item.formid,
          name: item.name,
          type: item["type@OData.Community.Display.V1.FormattedValue"] || item.type,
          isDefault: item.isdefault || undefined,
          active: item.formactivationstate === 1
        }))
      };
      if (!formId) return result;
      const current = await api(`${API}/systemforms(${formId})?$select=name,formxml`);
      const xml = new DOMParser().parseFromString(String(current.formxml || ""), "text/xml");
      const attributes = (node) => Object.fromEntries(Array.from(node.attributes).map((attribute) => [attribute.name, attribute.value]));
      result.current = {
        id: formId,
        name: current.name,
        libraries: Array.from(xml.querySelectorAll("formLibraries > Library")).map(attributes),
        events: Array.from(xml.querySelectorAll("events > event")).map((event) => ({
          ...attributes(event),
          handlers: Array.from(event.querySelectorAll("Handler")).map((handler) => ({
            ...attributes(handler),
            parameters: handler.getAttribute("parameters") || undefined
          }))
        })),
        controls: Array.from(xml.querySelectorAll("control"))
          .slice(0, 600)
          .map((control) => ({
            id: control.getAttribute("id"),
            field: control.getAttribute("datafieldname") || undefined,
            classId: control.getAttribute("classid") || undefined,
            uniqueId: control.getAttribute("uniqueid") || undefined
          })),
        tabs: Array.from(xml.querySelectorAll("tabs > tab")).map((tab) => ({
          name: tab.getAttribute("name"),
          labels: Array.from(tab.querySelectorAll(":scope > labels > label")).map((node) => ({ text: node.getAttribute("description"), language: node.getAttribute("languagecode") })),
          sections: Array.from(tab.querySelectorAll("section")).map((section) => section.getAttribute("name"))
        }))
      };
      return result;
    });

    await step("views", () =>
      api(
        `${API}/savedqueries?$select=savedqueryid,name,querytype,isdefault&$filter=${encodeURIComponent(`returnedtypecode eq '${entity}' and statecode eq 0`)}&$top=150`
      ).then((payload) =>
        (payload.value || []).map((view) => ({
          id: view.savedqueryid,
          name: view.name,
          queryType: view["querytype@OData.Community.Display.V1.FormattedValue"] || view.querytype,
          isDefault: view.isdefault || undefined
        }))
      )
    );
  }

  // --- The templates the CRM can merge --------------------------------------

  await step("templates", async () => {
    const records = await paged(
      `${API}/templates?$select=templateid,title,description,templatetypecode,languagecode,ispersonal,modifiedon&$orderby=templatetypecode asc,title asc`,
      5000
    );
    const byType = {};
    const byLanguage = {};
    const items = records.map((record) => {
      const type = record.templatetypecode;
      byType[type] = (byType[type] || 0) + 1;
      byLanguage[record.languagecode] = (byLanguage[record.languagecode] || 0) + 1;
      return {
        id: record.templateid,
        title: record.title,
        type,
        language: record.languagecode,
        personal: record.ispersonal || undefined,
        modifiedOn: record.modifiedon,
        description: record.description ? clip(record.description, 200) : undefined
      };
    });
    return {
      count: items.length,
      byType,
      byLanguage,
      // InstantiateTemplate merges one of these with a record of its type.
      forThisEntity: entity ? items.filter((item) => item.type === entity).length : undefined,
      items
    };
  });

  // --- The customisation: scripts, APIs, actions, settings ------------------

  const prefixes = (() => {
    const counts = new Map();
    for (const attribute of (out.metadata && out.metadata.attributes) || []) {
      if (!attribute.custom || !attribute.name.includes("_")) continue;
      const prefix = attribute.name.split("_")[0];
      counts.set(prefix, (counts.get(prefix) || 0) + 1);
    }
    const found = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([prefix]) => prefix);
    return found.length ? found : ["isa"];
  })();
  out.customizationPrefixes = prefixes;

  await step("customization", async () => {
    const webResourceFilter = encodeURIComponent(prefixes.map((prefix) => `startswith(name,'${prefix}_')`).join(" or "));
    const [webResources, customApis, actions, appModules, environmentVariables] = await Promise.all([
      paged(`${API}/webresourceset?$select=name,displayname,webresourcetype,modifiedon&$filter=${webResourceFilter}&$orderby=name asc`, 800).catch(
        (error) => ({ error: clip(error.message, 200) })
      ),
      api(`${API}/customapis?$select=uniquename,displayname,bindingtype,boundentitylogicalname,isfunction,allowedcustomprocessingsteptype&$top=300`)
        .then((payload) => payload.value || [])
        .catch((error) => ({ error: clip(error.message, 200) })),
      api(
        `${API}/workflows?$select=name,uniquename,primaryentity,category,statecode&$filter=${encodeURIComponent("category eq 3 and type eq 1")}&$top=300`
      )
        .then((payload) => payload.value || [])
        .catch((error) => ({ error: clip(error.message, 200) })),
      api(`${API}/appmodules?$select=appmoduleid,name,uniquename,url&$top=100`)
        .then((payload) => payload.value || [])
        .catch((error) => ({ error: clip(error.message, 200) })),
      api(
        `${API}/environmentvariabledefinitions?$select=schemaname,displayname,type,defaultvalue&$expand=environmentvariabledefinition_environmentvariablevalue($select=value)&$top=300`
      )
        .then((payload) => payload.value || [])
        .catch((error) => ({ error: clip(error.message, 200) }))
    ]);
    const list = (value, map) => (Array.isArray(value) ? value.map(map) : value);
    const variableValue = (name, value) => {
      if (value === null || value === undefined || value === "") return undefined;
      if (!includeValues) return true;
      return SECRET_NAME.test(name) ? `[masqué · ${String(value).length} car.]` : clip(value, 500);
    };
    return {
      webResources: list(webResources, (item) => ({
        name: item.name,
        displayName: item.displayname || undefined,
        type: item["webresourcetype@OData.Community.Display.V1.FormattedValue"] || item.webresourcetype,
        modifiedOn: item.modifiedon
      })),
      customApis: list(customApis, (item) => ({
        uniqueName: item.uniquename,
        displayName: item.displayname,
        binding: item["bindingtype@OData.Community.Display.V1.FormattedValue"] || item.bindingtype,
        boundEntity: item.boundentitylogicalname || undefined,
        isFunction: item.isfunction
      })),
      actions: list(actions, (item) => ({
        name: item.name,
        uniqueName: item.uniquename,
        entity: item.primaryentity,
        active: item.statecode === 1
      })),
      appModules: list(appModules, (item) => ({ id: item.appmoduleid, name: item.name, uniqueName: item.uniquename, url: item.url || undefined })),
      environmentVariables: list(environmentVariables, (item) => {
        const current = (item.environmentvariabledefinition_environmentvariablevalue || [])[0];
        return {
          name: item.schemaname,
          displayName: item.displayname,
          type: item["type@OData.Community.Display.V1.FormattedValue"] || item.type,
          defaultValue: variableValue(item.schemaname, item.defaultvalue),
          value: variableValue(item.schemaname, current && current.value)
        };
      })
    };
  });

  out.errors = errors;
  out.queries = queries;
  return out;
}
