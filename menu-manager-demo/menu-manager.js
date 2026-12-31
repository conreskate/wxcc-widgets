(() => {
  "use strict";
  const LANGUAGES = ["en-US", "es-US", "ko-KR"];
  const LABELS = {"en-US":"English (en-US)", "es-US":"Spanish (es-US)", "ko-KR":"Korean (ko-KR)"};
  const DESTINATIONS = ["queue", "menu", "prompt", "transfer", "timeout"];
  const DETAIL_DESTINATIONS = ["queue", "menu", "prompt", "transfer"];
  let lookups = {queues:[], skills:[], menus:[]};
  const $ = id => document.getElementById(id);
  let originalConfig = null;
  let config = null;
  let selectedMenu = "";
  let selectedKey = "intro";
  let draft = null;
  let previewOpen = false;
  let sourceDescription = "Repository JSON";
  let isModified = false;
  let hideDisabledOptions = false;

  const clone = value => JSON.parse(JSON.stringify(value));
  const optionKeys = menu => Object.keys(menu || {}).filter(k => k !== "intro" && (/^opt(?:[1-9]|0|\*|#)$/.test(k) || k === "optTimeout"))
    .sort((a,b) => {
      const order = ["opt1","opt2","opt3","opt4","opt5","opt6","opt7","opt8","opt9","opt0","opt*","opt#","optTimeout"];
      return order.indexOf(a) - order.indexOf(b);
    });
  const menuMap = () => config.menu_prompts || config;
  const currentMenu = () => menuMap()[selectedMenu];
  const isIntro = () => selectedKey === "intro";
  const optionLabel = key => key === "intro" ? "Intro" : key === "optTimeout" ? "Timeout" : key.replace("opt", "Option ");
  const destination = option => option?.destination_details?.[option.destination_type] || {};
  // Accept real JSON booleans as well as string values from imported configurations.
  const isEnabled = item => {
    const value = item?.enabled;
    if (typeof value === "string") return value.trim().toLowerCase() === "true";
    return value === true || value === 1;
  };
  const escapeHtml = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  async function loadInitial() {
    try {
      const response = await fetch("menu-config.json", {cache:"no-store"});
      if (!response.ok) throw new Error("Could not load menu-config.json");
      originalConfig = await response.json();
      config = clone(originalConfig);
      sourceDescription = "Repository JSON";
    } catch (err) {
      originalConfig = fallbackConfig();
      config = clone(originalConfig);
      sourceDescription = "Built-in sample (repository fetch unavailable)";
    }
    await loadLookups();
    selectedMenu = Object.keys(menuMap())[0];
    renderAll();
    updateConfigHeader("Loaded");
  }

  async function loadLookups() {
    try {
      const response = await fetch("menu-lookups.json", {cache:"no-store"});
      if (!response.ok) throw new Error("Lookup file unavailable");
      const data = await response.json();
      lookups = {queues:Array.isArray(data.queues)?data.queues:[], skills:Array.isArray(data.skills)?data.skills:[], menus:Array.isArray(data.menus)?data.menus:[]};
    } catch {
      const menus = menuMap(), queues = new Map(), skills = new Set();
      for (const menu of Object.values(menus)) for (const key of optionKeys(menu)) {
        const q = menu[key]?.destination_details?.queue;
        if (q?.queueId) queues.set(q.queueId, {name:q.description || q.skillName || q.queueId, queueId:q.queueId});
        if (q?.skillName) skills.add(q.skillName);
      }
      lookups = {queues:[...queues.values()], skills:[...skills].sort(), menus:Object.keys(menus).map(id=>({name:id,menuId:id}))};
    }
  }

  function fallbackConfig() {
    return {menu_prompts:{pOpen_MainMenu:{intro:{enabled:true,"en-US":"Welcome to the demo.","es-US":"Bienvenido a la demostración.","ko-KR":"데모에 오신 것을 환영합니다."},opt1:{enabled:true,prompt:{"en-US":"For Benefits, press 1.","es-US":"Para beneficios, oprima 1.","ko-KR":"복리후생은 1번을 누르십시오."},destination_type:"queue",destination_details:{queue:{queueId:"",skillName:"Benefits",skillLevel:5,description:"Benefits"},menu:{menuId:"",description:""},prompt:{prompt:"",description:""},transfer:{transferDN:"",description:""}}}}}};
  }

  function ensureDestinationDetails(option) {
    if (!option || typeof option !== "object") return option;
    option.destination_type = DESTINATIONS.includes(option.destination_type) ? option.destination_type : "queue";
    if (!option.destination_details || typeof option.destination_details !== "object" || Array.isArray(option.destination_details)) {
      option.destination_details = {};
    }
    for (const type of DETAIL_DESTINATIONS) {
      const existing = option.destination_details[type];
      option.destination_details[type] = existing && typeof existing === "object" && !Array.isArray(existing)
        ? { ...blankDestination(type), ...existing }
        : blankDestination(type);
    }
    return option;
  }

  function normalizeConfig(value) {
    const normalized = clone(value);
    const menus = normalized.menu_prompts || normalized;
    for (const menu of Object.values(menus)) {
      if (!menu || typeof menu !== "object" || Array.isArray(menu)) continue;
      for (const key of optionKeys(menu)) {
        const option = menu[key];
        if (!option || typeof option !== "object" || Array.isArray(option)) continue;
        option.prompt = option.prompt && typeof option.prompt === "object" ? option.prompt : {};
        ensureDestinationDetails(option);
      }
    }
    return normalized;
  }

  function makeDraft() {
    const item = currentMenu()[selectedKey];
    draft = clone(item);
    if (!isIntro()) {
      draft.prompt ||= {};
      ensureDestinationDetails(draft);
    }
  }

  function blankDestination(type) {
    return type === "queue" ? {queueId:"",skillName:"",skillLevel:5,description:""}
      : type === "menu" ? {menuId:"",description:""}
      : type === "prompt" ? {prompt:"",description:""}
      : {transferDN:"",description:""};
  }

  function configStats(value = config) {
    const menus = value?.menu_prompts || value || {};
    const menuIds = Object.keys(menus).filter(id => menus[id] && typeof menus[id] === "object" && !Array.isArray(menus[id]));
    const options = menuIds.reduce((sum, id) => sum + optionKeys(menus[id]).length, 0);
    return {menus:menuIds.length, options};
  }

  function updateConfigHeader(state = isModified ? "Modified" : "Loaded") {
    const stats = configStats();
    const stateEl = $("configState");
    stateEl.textContent = state;
    stateEl.className = "config-state" + (state === "Modified" ? " modified" : state === "Invalid" ? " invalid" : state === "Loading…" ? " loading" : "");
    $("configSource").textContent = `Source: ${sourceDescription}`;
    $("configCounts").textContent = `${stats.menus} ${stats.menus === 1 ? "menu" : "menus"} · ${stats.options} ${stats.options === 1 ? "option" : "options"}`;
  }

  function markModified() {
    isModified = true;
    updateConfigHeader("Modified");
  }

  function validateConfig(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("The JSON root must be an object.");
    const menus = value.menu_prompts || value;
    if (!menus || typeof menus !== "object" || Array.isArray(menus) || !Object.keys(menus).length) throw new Error('Expected a non-empty "menu_prompts" object (or menu objects at the root).');
    const ids = Object.keys(menus).filter(id => menus[id] && typeof menus[id] === "object" && !Array.isArray(menus[id]));
    if (!ids.length) throw new Error("No menu objects were found.");
    for (const id of ids) {
      const menu = menus[id];
      for (const key of optionKeys(menu)) {
        const option = menu[key];
        if (!option || typeof option !== "object" || Array.isArray(option)) throw new Error(`${id}.${key} must be an object.`);
        if (option.destination_type && !DESTINATIONS.includes(option.destination_type)) throw new Error(`${id}.${key} has an unsupported destination_type: ${option.destination_type}`);
      }
    }
    return value;
  }

  function applyImportedConfig(value, source) {
    validateConfig(value);
    config = normalizeConfig(value);
    sourceDescription = source;
    isModified = false;
    selectedMenu = Object.keys(menuMap())[0];
    selectedKey = "intro";
    renderAll();
    updateConfigHeader("Loaded");
  }

  function showImportError(message) {
    $("importError").textContent = message;
    updateConfigHeader("Invalid");
  }

  function renderAll() {
    renderMenuSelect();
    renderNav();
    makeDraft();
    renderEditor();
    renderOverview();
    renderJson();
  }

  function renderMenuSelect() {
    $("menuSelect").innerHTML = Object.keys(menuMap()).map(id => `<option value="${escapeHtml(id)}">${escapeHtml(id)}</option>`).join("");
    $("menuSelect").value = selectedMenu;
  }

  function visibleOptionKeys(menu = currentMenu()) {
    const keys = optionKeys(menu);
    return hideDisabledOptions ? keys.filter(key => isEnabled(menu[key])) : keys;
  }

  function renderNav() {
    const keys = ["intro", ...visibleOptionKeys()];
    $("optionCount").textContent = `${keys.length} items`;
    $("optionNav").innerHTML = keys.map(key => {
      const item = currentMenu()[key];
      const enabled = isEnabled(item);
      const prompt = key === "intro" ? item["en-US"] : item.prompt?.["en-US"];
      return `<button class="nav-item ${key===selectedKey?"active":""}" data-key="${key}">
        <span class="nav-icon">${key==="intro"?"✦":key==="optTimeout"?"⌛":key.replace("opt","")}</span>
        <span class="nav-copy"><strong>${optionLabel(key)}</strong><small>${escapeHtml(prompt || "No English prompt configured")}</small></span>
        <span class="status-dot ${enabled?"on":"off"}"></span>
      </button>`;
    }).join("");
    $("optionNav").querySelectorAll("[data-key]").forEach(btn => btn.addEventListener("click", () => {
      selectedKey = btn.dataset.key; makeDraft(); renderNav(); renderEditor();
    }));
  }

  function renderEditor() {
    $("itemEyebrow").textContent = isIntro() ? "MENU INTRODUCTION" : selectedKey === "optTimeout" ? "TIMEOUT OPTION" : "DTMF OPTION";
    $("itemTitle").textContent = optionLabel(selectedKey);
    $("enabledToggle").checked = isEnabled(draft);
    $("enabledLabel").textContent = draft.enabled ? "Enabled" : "Disabled";
    $("destinationSection").hidden = isIntro();
    $("languageFields").innerHTML = LANGUAGES.map(lang => {
      const value = isIntro() ? draft[lang] : draft.prompt?.[lang];
      return `<div class="field language-field"><label for="lang-${lang}">${LABELS[lang]}</label><textarea id="lang-${lang}" rows="3" placeholder="Enter ${LABELS[lang]} prompt...">${escapeHtml(value || "")}</textarea></div>`;
    }).join("");
    LANGUAGES.forEach(lang => $(`lang-${lang}`).addEventListener("input", e => {
      if (isIntro()) draft[lang] = e.target.value;
      else draft.prompt[lang] = e.target.value;
      markModified();
    }));
    if (isIntro()) {
      $("destinationFields").innerHTML = "";
    } else {
      $("destinationType").value = draft.destination_type || "queue";
      renderDestinationFields();
    }
    $("editStatus").textContent = "Edits are local until you download the JSON.";
  }

  function field(label, key, value, type="text", extra="") {
    return `<div class="field"><label for="dest-${key}">${label}</label><input id="dest-${key}" type="${type}" value="${escapeHtml(value)}" ${extra}></div>`;
  }

  function lookupSelect(label, key, options, currentValue) {
    const known = options.some(x=>String(x.value)===String(currentValue));
    const all = currentValue && !known ? [{value:currentValue,label:`${currentValue} (not in lookup)`},...options] : options;
    return `<div class="field"><label for="dest-${key}">${label}</label><select id="dest-${key}"><option value="">Select ${label.toLowerCase()}…</option>${all.map(x=>`<option value="${escapeHtml(x.value)}" ${String(x.value)===String(currentValue)?"selected":""}>${escapeHtml(x.label)}</option>`).join("")}</select></div>`;
  }

  function renderDestinationFields() {
    ensureDestinationDetails(draft);
    const type = draft.destination_type || "queue";
    const d = draft.destination_details[type] || blankDestination(type);
    let markup = "";
    if (type === "queue") {
      markup = lookupSelect("Queue name", "queueId", lookups.queues.map(x=>({value:x.queueId,label:x.name})), d.queueId)
        + field("Description","description",d.description)
        + lookupSelect("Skill name", "skillName", lookups.skills.map(x=>({value:typeof x === "string"?x:x.name,label:typeof x === "string"?x:x.name})), d.skillName)
        + `<div class="field"><label for="dest-skillLevel">Skill level</label><select id="dest-skillLevel">${Array.from({length:11},(_,i)=>`<option value="${i}" ${Number(d.skillLevel)===i?"selected":""}>${i}</option>`).join("")}</select></div>`;
    } else if (type === "menu") {
      markup = lookupSelect("Menu", "menuId", lookups.menus.map(x=>({value:x.menuId,label:x.name})), d.menuId) + field("Description","description",d.description);
    } else if (type === "prompt") {
      markup = field("Prompt name","prompt",d.prompt) + field("Description","description",d.description);
    } else if (type === "timeout") {
      markup = `<p class="muted timeout-note">This option is selected when the caller does not make a menu selection before the timeout. No additional destination fields are required.</p>`;
    } else {
      markup = field("Transfer DN","transferDN",d.transferDN) + field("Description","description",d.description);
    }
    $("destinationFields").innerHTML = markup;
    $("destinationFields").querySelectorAll("input,select").forEach(input => input.addEventListener("input", () => {
      const key = input.id.replace("dest-","");
      const value = key === "skillLevel" ? Number(input.value) : input.value;
      draft.destination_details[type][key] = value;
      markModified();
    }));
  }

  function renderOverview() {
    const menu = currentMenu();
    const allKeys = optionKeys(menu);
    const keys = visibleOptionKeys(menu);
    $("overviewMeta").textContent = hideDisabledOptions
      ? `${keys.length} enabled options shown`
      : `${allKeys.length} options · ${allKeys.filter(k=>isEnabled(menu[k])).length} enabled`;
    $("overviewBody").innerHTML = keys.map(key => {
      const o = menu[key], type = o.destination_type || "queue", d = destination(o);
      const lines = type === "timeout" ? [["Behavior","Caller input timed out"]]
        : type === "queue"
        ? [["Description",d.description],["Queue",d.queueId],["Skill",d.skillName ? `${d.skillName} (${d.skillLevel ?? 5})` : ""]]
        : type === "menu" ? [["Description",d.description],["Menu ID",d.menuId]]
        : type === "prompt" ? [["Description",d.description],["Prompt",d.prompt]]
        : [["Description",d.description],["Transfer DN",d.transferDN]];
      const enabled = isEnabled(o);
      return `<tr><td><span class="status-cell"><i class="status-dot ${enabled?"on":"off"}"></i>${enabled?"Enabled":"Disabled"}</span></td>
        <td><strong>${optionLabel(key)}</strong></td><td class="prompt-cell">${escapeHtml(o.prompt?.["en-US"] || "—")}</td>
        <td><span class="destination-pill ${type}">${type[0].toUpperCase()+type.slice(1)}</span></td>
        <td class="details-cell">${lines.filter(x=>x[1] !== undefined && x[1] !== "").map(x=>x[0] === "Prompt"
          ? `<div class="detail-prompt" title="${escapeHtml(x[1])}"><span>Prompt:</span> ${escapeHtml(x[1])}</div>`
          : `<div><span>${x[0]}:</span> ${escapeHtml(x[1])}</div>`).join("") || "—"}</td></tr>`;
    }).join("") || `<tr><td colspan="5" class="empty">No options configured in this menu.</td></tr>`;
  }

  function renderJson() {
    $("jsonPreview").textContent = JSON.stringify(config, null, 2);
    $("jsonPreview").hidden = !previewOpen;
    $("previewBtn").textContent = previewOpen ? "Hide JSON" : "Show JSON";
  }

  function commitDraft() {
    currentMenu()[selectedKey] = clone(draft);
    renderNav(); renderOverview(); renderJson();
    markModified();
    $("editStatus").textContent = "Changes saved to the in-browser configuration.";
  }

  $("menuSelect").addEventListener("change", e => {
    selectedMenu = e.target.value; selectedKey = "intro"; renderAll();
  });
  $("hideDisabledToggle").addEventListener("change", e => {
    hideDisabledOptions = e.target.checked;
    if (hideDisabledOptions && !isIntro() && !isEnabled(currentMenu()[selectedKey])) {
      selectedKey = "intro";
      makeDraft();
      renderEditor();
    }
    renderNav();
    renderOverview();
  });
  $("enabledToggle").addEventListener("change", e => {
    draft.enabled = e.target.checked;
    markModified();
    $("enabledLabel").textContent = draft.enabled ? "Enabled" : "Disabled";
  });
  $("destinationType").addEventListener("change", e => {
    const oldType = draft.destination_type || "queue";
    const oldFields = $("destinationFields").querySelectorAll("input,select");
    oldFields.forEach(input => {
      const key = input.id.replace("dest-","");
      draft.destination_details[oldType][key] = key === "skillLevel" ? Number(input.value) : input.value;
    });
    markModified();
    const next = e.target.value;
    draft.destination_type = next;
    ensureDestinationDetails(draft);
    renderDestinationFields();
  });
  $("saveBtn").addEventListener("click", commitDraft);
  $("revertBtn").addEventListener("click", () => { makeDraft(); renderEditor(); });
  $("previewBtn").addEventListener("click", () => { previewOpen = !previewOpen; renderJson(); });
  $("copyBtn").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(JSON.stringify(config,null,2)); $("copyBtn").textContent="Copied!"; setTimeout(()=>$("copyBtn").textContent="Copy JSON",1400); }
    catch { $("copyBtn").textContent="Copy unavailable"; }
  });
  $("downloadBtn").addEventListener("click", () => {
    const requestedName = window.prompt("Enter a file name for your menu configuration:", "menu-config.json");
    if (requestedName === null) return;
    let fileName = requestedName.trim().replace(/[\\/:*?\"<>|]/g, "-");
    if (!fileName) fileName = "menu-config.json";
    if (!/\.json$/i.test(fileName)) fileName += ".json";
    commitDraft();
    const blob = new Blob([JSON.stringify(config,null,2)+"\n"], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download=fileName; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $("resetBtn").addEventListener("click", () => {
    if (!confirm("Discard the current working configuration and reload the repository default?")) return;
    config = clone(originalConfig); sourceDescription = "Repository JSON"; isModified = false;
    selectedMenu = Object.keys(menuMap())[0]; selectedKey="intro"; renderAll(); updateConfigHeader("Loaded");
  });
  $("loadBtn").addEventListener("click", () => $("uploadInput").click());
  $("uploadInput").addEventListener("change", async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      applyImportedConfig(parsed, `Uploaded: ${file.name}`);
    } catch (err) {
      updateConfigHeader("Invalid");
      alert(`Could not load JSON: ${err.message}`);
    } finally { e.target.value = ""; }
  });
  $("pasteBtn").addEventListener("click", () => {
    $("pasteJson").value = ""; $("importError").textContent = "";
    $("pasteDialog").showModal();
  });
  $("applyPasteBtn").addEventListener("click", () => {
    try {
      const parsed = JSON.parse($("pasteJson").value);
      applyImportedConfig(parsed, "Pasted JSON");
      $("pasteDialog").close();
    } catch (err) { showImportError(err.message); }
  });
  loadInitial();
})();