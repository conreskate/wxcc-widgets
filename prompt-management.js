/* Webex Contact Center — Prompt Management
 * V4 — added variables for return messages.
 * V3 — direct welcome, scheduled_closures and overrides properties.
 * CAD variable IDs are resolved by exact name.
 * No credentials are embedded.
 */

(() => {
    "use strict";

    const LANGUAGES = [
        { suffix: "ENG", label: "English", lang: "en" },
        { suffix: "SPN", label: "Spanish", lang: "es" },
        { suffix: "KOR", label: "Korean", lang: "ko" }
    ];

    const MAX_LENGTH = 256;
    const FORCE_CLOSED = "NON_WORKING_HOURS";
    const FORCE_OPEN = "WORKING_HOURS";

    const DATE_TIME =
        /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/;

    const log = (...args) =>
        console.log("[Prompt Management]", ...args);

    // ==================================================
    // UTILITY FUNCTIONS
    // ==================================================

    function canonical(value) {
        if (Array.isArray(value)) {
            return value.map(canonical);
        }

        if (value && typeof value === "object") {
            return Object.fromEntries(
                Object.keys(value)
                    .sort()
                    .map(k => [k, canonical(value[k])])
            );
        }

        return value;
    }

    const equal = (a, b) =>
        JSON.stringify(canonical(a)) ===
        JSON.stringify(canonical(b));

    // Interpret dates in the configured override timezone.

    function localMinute(date, zone) {
        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: zone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23"
        }).formatToParts(date);

        const p = Object.fromEntries(
            parts.map(x => [x.type, x.value])
        );

        return (
            p.year + "-" +
            p.month + "-" +
            p.day + "T" +
            p.hour + ":" +
            p.minute
        );
    }

    // Reject nonexistent or ambiguous local times
    // around daylight-saving changes.

    function unambiguousInstant(value, zone) {
        if (!DATE_TIME.test(value)) {
            throw new Error("Enter a complete date and time.");
        }

        const naive = Date.parse(value + ":00Z");

        if (
            !Number.isFinite(naive) ||
            new Date(naive).toISOString().slice(0, 16) !== value
        ) {
            throw new Error("Enter a valid calendar date.");
        }

        const candidates = new Set();

        for (let hours = -48; hours <= 48; hours += 6) {
            const probe = naive + hours * 3600000;

            const offset =
                Date.parse(
                    localMinute(new Date(probe), zone) + ":00Z"
                ) - probe;

            const instant = naive - offset;

            if (localMinute(new Date(instant), zone) === value) {
                candidates.add(instant);
            }
        }

        if (candidates.size !== 1) {
            throw new Error(
                "That time is ambiguous or unavailable due to " +
                "a timezone change. Choose another time."
            );
        }

        return [...candidates][0];
    }

    // ==================================================
    // WEB COMPONENT
    // ==================================================

    class PromptManagement extends HTMLElement {

        static get observedAttributes() {
            return ["dark-mode", "prompt-config"];
        }

        constructor() {
            super();

            this.attachShadow({ mode: "open" });

            this.tab = "welcome";
            this.closure = "";

            this.promptSettings = null;

            this._promptConfig = undefined;
            this._directProperties = Object.create(null);

            this._configQueued = false;
            this._reloadConfig = false;

            this.overrideCollection = null;
            this.selected = "";
            this.schedule = null;

            this.records = [];
            this.messagesLoaded = false;

            this.busy = false;
            this.blocked = false;

            this.status = "";
            this.statusType = "";

            this.reviewed = false;
            this.initialized = false;
        }

        // ==================================================
        // COMPONENT INITIALIZATION
        // ==================================================

        connectedCallback() {

            if (!this.initialized) {

                // Recover properties assigned before the
                // custom element was registered.

                for (const name of [
                    "welcome",
                    "scheduled_closures",
                    "overrides",
                    "promptConfig"
                ]) {
                    if (
                        Object.prototype.hasOwnProperty.call(
                            this,
                            name
                        )
                    ) {
                        const value = this[name];

                        delete this[name];

                        this[name] = value;
                    }
                }

                this.initialized = true;

                this.renderShell();
                this.updateTheme();

                log("Initialized");

                this.run(() => this.loadPage());

            } else {

                this.updateTheme();

            }
        }

        attributeChangedCallback(name) {
            if (name === "dark-mode") {
                this.updateTheme();
            }

            if (name === "prompt-config") {
                this.configArrived();
            }
        }

        // ==================================================
        // DESKTOP LAYOUT PROPERTIES
        // ==================================================

        get welcome() {
            return this._directProperties.welcome;
        }

        set welcome(value) {
            this.setDirectProperty("welcome", value);
        }

        get scheduled_closures() {
            return this._directProperties.scheduled_closures;
        }

        set scheduled_closures(value) {
            this.setDirectProperty("scheduled_closures", value);
        }

        get overrides() {
            return this._directProperties.overrides;
        }

        set overrides(value) {
            this.setDirectProperty("overrides", value);
        }

        setDirectProperty(name, value) {
            this._directProperties[name] = value;

            this.configArrived();
        }

        // Backward compatibility with V2.

        get promptConfig() {
            return this._promptConfig;
        }

        set promptConfig(value) {
            this._promptConfig = value;

            this.configArrived();
        }

        configArrived() {

            // Desktop may assign properties sequentially.

            if (
                !this.initialized ||
                this.promptSettings ||
                this._configQueued
            ) {
                return;
            }

            this._configQueued = true;

            Promise.resolve().then(() => {

                this._configQueued = false;

                if (!this.initialized || this.promptSettings) {
                    return;
                }

                if (this.busy) {
                    this._reloadConfig = true;
                } else {
                    this.run(() => this.loadPage());
                }

            });
        }

        // ==================================================
        // THEME
        // ==================================================

        updateTheme() {

            const dark =
                this.getAttribute("dark-mode") === "true";

            this.style.colorScheme =
                dark ? "dark" : "light";

            this.style.setProperty(
                "--bg",
                dark ? "#242424" : "#ffffff"
            );

            this.style.setProperty(
                "--fg",
                dark ? "#f5f5f5" : "#252525"
            );

            this.style.setProperty(
                "--muted",
                dark ? "#c3c7cc" : "#58636f"
            );

            this.style.setProperty(
                "--border",
                dark ? "#65676b" : "#ccd3da"
            );

            this.style.setProperty(
                "--surface",
                dark ? "#303238" : "#f5f7f9"
            );

            this.style.setProperty(
                "--accent",
                dark ? "#8cc8ff" : "#005fa3"
            );

            this.style.setProperty(
                "--success",
                dark ? "#79e19b" : "#16833b"
            );

            this.style.setProperty(
                "--error",
                dark ? "#ffaaaa" : "#b52525"
            );
        }

        el(id) {
            return this.shadowRoot.getElementById(id);
        }

        // ==================================================
        // CONNECTION CONFIGURATION
        // ==================================================

        attribute(name) {

            const value =
                (this.getAttribute(name) || "").trim();

            if (!value || value.startsWith("$STORE")) {
                throw new Error(
                    "Missing layout attribute: " + name
                );
            }

            return value;
        }

        configuration() {

            return {
                token: this.attribute("access-token"),

                org: this.attribute("org-id"),

                // Desktop returns "produs1".
                // REST API hostname uses "us1".

                base:
                    "https://api.wxcc-us1.cisco.com/organization/" +
                    encodeURIComponent(this.attribute("org-id"))
            };
        }

        // ==================================================
        // PROMPT CONFIGURATION
        // ==================================================

        readPromptSettings() {

            const keys = [
                "welcome",
                "scheduled_closures",
                "overrides"
            ];

            const parseProperty = (value, name) => {

                if (typeof value !== "string") {
                    return value;
                }

                try {
                    return JSON.parse(value);
                } catch (_) {
                    throw new Error(
                        "Invalid JSON configuration for property " +
                        name + "."
                    );
                }
            };

            let raw;

            // V3: Direct properties take precedence.

            if (
                keys.some(
                    key => this._directProperties[key] !== undefined
                )
            ) {

                raw = Object.fromEntries(
                    keys.map(key => [
                        key,
                        parseProperty(
                            this._directProperties[key],
                            key
                        )
                    ])
                );

            } else {

                // V2: Wrapped property configuration.

                raw = this.promptConfig;
            }

            // JSON-encoded attribute fallback.

            if (
                raw === undefined ||
                raw === null ||
                raw === ""
            ) {
                raw = this.getAttribute("prompt-config");
            }

            // V1: Original flat attributes.

            if (
                raw === undefined ||
                raw === null ||
                raw === ""
            ) {

                raw = {
                    welcome: {
                        "variable-name":
                            this.attribute("welcome-variable-name")
                    },

                    scheduled_closures: [
                        {
                            name: "Lunch",
                            "variable-prefix":
                                this.attribute("lunch-variable-prefix")
                        },
                        {
                            name: "Meeting",
                            "variable-prefix":
                                this.attribute("meeting-variable-prefix")
                        }
                    ],

                    overrides: {
                        id: this.attribute("override-id"),

                        messages: [
                            {
                                name:
                                    this.attribute(
                                        "emergency-override-name"
                                    ),

                                "variable-prefix":
                                    this.attribute(
                                        "emergency-variable-prefix"
                                    )
                            },
                            {
                                name:
                                    this.attribute(
                                        "other-override-name"
                                    ),

                                "variable-prefix":
                                    this.attribute(
                                        "other-variable-prefix"
                                    )
                            }
                        ]
                    }
                };

            } else if (typeof raw === "string") {

                try {
                    raw = JSON.parse(raw);
                } catch (_) {
                    throw new Error(
                        "Prompt configuration must be a JSON object, " +
                        "not a converted HTML attribute."
                    );
                }
            }

            const object = value =>
                value !== null &&
                typeof value === "object" &&
                !Array.isArray(value);

            const required = (value, label) => {

                if (
                    typeof value !== "string" ||
                    !value.trim() ||
                    value.trim().startsWith("$STORE")
                ) {
                    throw new Error(
                        "Missing or invalid prompt configuration: " +
                        label
                    );
                }

                return value.trim();
            };

            // Validate the configuration structure.

            if (
                !object(raw) ||
                !object(raw.welcome) ||
                !object(raw.overrides) ||
                !Array.isArray(raw.overrides.messages)
            ) {
                throw new Error(
                    "Prompt configuration requires welcome, " +
                    "scheduled_closures, and overrides.messages."
                );
            }

            // V2 used an array.
            // V3 uses an object containing id and messages.

            const closureConfig =
                Array.isArray(raw.scheduled_closures)
                    ? { messages: raw.scheduled_closures }
                    : raw.scheduled_closures;

            if (
                !object(closureConfig) ||
                !Array.isArray(closureConfig.messages)
            ) {
                throw new Error(
                    "Prompt configuration requires " +
                    "scheduled_closures.messages."
                );
            }

            // Reserved for future schedule management.

            const closureId =
                closureConfig.id == null
                    ? null
                    : required(
                        closureConfig.id,
                        "scheduled_closures.id"
                    );

            // Accept the renamed V4 keys while retaining
            // compatibility with the previous configuration.

            const aliased = (entry, primary, legacy, path) => {

                const value = entry[primary];
                const oldValue = entry[legacy];

                if (
                    value != null &&
                    oldValue != null &&

                    required(value, path + "." + primary) !==
                    required(oldValue, path + "." + legacy)
                ) {
                    throw new Error(
                        "Conflicting configuration keys in " +
                        path + "."
                    );
                }

                return required(
                    value ?? oldValue,
                    path + "." + primary
                );
            };

            const list = (entries, category) => {

                const normalized = entries.map((entry, index) => {

                    if (!object(entry)) {
                        throw new Error(
                            "Invalid message group in " +
                            category + "."
                        );
                    }

                    const path =
                        category + "[" + index + "]";

                    // Return messages are optional.

                    const returnPrefix =
                        entry["return-variable-prefix"] == null

                            ? null

                            : required(
                                entry["return-variable-prefix"],
                                path + ".return-variable-prefix"
                            );

                    return {

                        name: required(
                            entry.name,
                            path + ".name"
                        ),

                        prefix: aliased(
                            entry,
                            "prompt-variable-prefix",
                            "variable-prefix",
                            path
                        ),

                        returnPrefix
                    };
                });

                if (
                    new Set(
                        normalized.map(entry => entry.name)
                    ).size !== normalized.length
                ) {
                    throw new Error(
                        "Message group names must be unique within " +
                        category + "."
                    );
                }

                return normalized;
            };

            const settings = {

                welcome: aliased(
                    raw.welcome,
                    "prompt-variable-name",
                    "variable-name",
                    "welcome"
                ),

                closures: list(
                    closureConfig.messages,
                    "scheduled_closures.messages"
                ),

                closureId,

                overrides: list(
                    raw.overrides.messages,
                    "overrides.messages"
                ),

                overrideId: required(
                    raw.overrides.id,
                    "overrides.id"
                )
            };

            // Validate all main and optional return variables.

            const names = [

                settings.welcome,

                ...[
                    ...settings.closures,
                    ...settings.overrides
                ].flatMap(entry =>

                    [
                        entry.prefix,
                        entry.returnPrefix
                    ]

                    .filter(prefix => prefix !== null)

                    .flatMap(prefix =>

                        LANGUAGES.map(language =>
                            prefix + "_" + language.suffix
                        )
                    )
                )
            ];

            if (
                names.some(
                    name => !/^[A-Za-z0-9_]+$/.test(name)
                ) ||

                new Set(names).size !== names.length
            ) {
                throw new Error(
                    "Prompt variable names must be valid and unique. " +
                    "Check the Desktop Layout."
                );
            }

            return settings;
        }

        // ==================================================
        // SCHEDULED CLOSURE GROUPS
        // ==================================================

        closureGroups() {
            return this.promptSettings?.closures || [];
        }

        // ==================================================
        // BUILD GLOBAL VARIABLE MESSAGE GROUPS
        // ==================================================

        groups() {

            if (!this.promptSettings) {
                throw new Error(
                    "Load the prompt configuration first."
                );
            }

            // Keep each language's main and return
            // messages together.

            const multilingual = group =>

                LANGUAGES.flatMap(language => {

                    const main = {

                        ...language,

                        name:
                            group.prefix +
                            "_" +
                            language.suffix,

                        label: group.returnPrefix

                            ? language.label +
                              " — Closed message"

                            : language.label
                    };

                    // If a return prefix is not configured,
                    // only display the main message.

                    if (!group.returnPrefix) {
                        return [main];
                    }

                    return [

                        main,

                        {

                            ...language,

                            name:
                                group.returnPrefix +
                                "_" +
                                language.suffix,

                            label:
                                language.label +
                                " — Return message"
                        }
                    ];
                });

            const groups = Object.create(null);

            // Welcome message remains English only.

            groups.welcome = [
                {
                    ...LANGUAGES[0],
                    name: this.promptSettings.welcome
                }
            ];

            // Dynamically build scheduled closure messages.

            this.promptSettings.closures.forEach(group => {

                groups["closure:" + group.name] =

                    multilingual(group);
            });

            // Dynamically build override messages.

            this.promptSettings.overrides.forEach(group => {

                groups["override:" + group.name] =

                    multilingual(group);
            });

            return groups;
        }

        overrideGroup() {

            return this.promptSettings?.overrides.some(
                group => group.name === this.selected
            )
                ? "override:" + this.selected
                : null;
        }

        ensurePromptSettingsUnchanged() {

            if (
                !this.promptSettings ||
                !equal(
                    this.readPromptSettings(),
                    this.promptSettings
                )
            ) {
                throw new Error(
                    "Prompt configuration changed. " +
                    "Refresh before saving."
                );
            }
        }

        // ==================================================
        // HTTP REQUESTS
        // ==================================================

        async request(
            config,
            path,
            method = "GET",
            payload
        ) {

            const controller = new AbortController();

            const timeout = setTimeout(
                () => controller.abort(),
                25000
            );

            try {

                const result = await fetch(
                    config.base + path,
                    {
                        method,

                        redirect: "error",

                        cache: "no-store",

                        headers: {

                            Authorization:
                                "Bearer " + config.token,

                            Accept: "application/json",

                            ...(method !== "GET"
                                ? {
                                    "Content-Type":
                                        "application/json"
                                }
                                : {})
                        },

                        ...(payload !== undefined
                            ? {
                                body: JSON.stringify(payload)
                            }
                            : {}),

                        signal: controller.signal
                    }
                );

                log(
                    method,
                    path.split("?")[0],
                    result.status
                );

                if (!result.ok) {

                    const descriptions = {
                        400: "Invalid request",
                        401: "Authentication failed",
                        403: "Permission denied",
                        404: "Resource not found",
                        409: "Configuration conflict",
                        412: "Configuration changed",
                        429: "Too many requests"
                    };

                    throw new Error(
                        (
                            descriptions[result.status] ||
                            "API error"
                        ) +
                        " (" + result.status + ")."
                    );
                }

                return method === "GET"
                    ? await result.json()
                    : undefined;

            } finally {

                clearTimeout(timeout);

            }
        }

        // ==================================================
        // DYNAMIC GLOBAL VARIABLE LOOKUP
        // ==================================================

        async findVariable(config, name) {

            const matches = [];

            for (let page = 0; page < 100; page++) {

                const query = new URLSearchParams({

                    search:
                        'field=="name";value=="' +
                        name +
                        '"',

                    page: String(page),

                    pageSize: "100"

                });

                const result = await this.request(
                    config,
                    "/v2/cad-variable?" + query.toString()
                );

                if (!Array.isArray(result?.data)) {
                    throw new Error(
                        "Invalid CAD variable search response."
                    );
                }

                const org =
                    result?.meta?.orgid ??
                    result?.meta?.organizationId;

                if (org != null && org !== config.org) {
                    throw new Error(
                        "CAD variable search organization mismatch."
                    );
                }

                // Only accept exact name matches.

                matches.push(
                    ...result.data.filter(
                        x => x?.name === name
                    )
                );

                const pages = result?.meta?.totalPages;

                if (
                    Number.isInteger(pages) &&
                    pages >= 0
                ) {
                    if (page + 1 >= pages) {
                        break;
                    }
                } else if (result.data.length < 100) {

                    break;

                }

                if (page === 99) {
                    throw new Error(
                        "Too many CAD variable search pages."
                    );
                }
            }

            if (
                matches.length !== 1 ||
                typeof matches[0].id !== "string" ||
                !matches[0].id.trim()
            ) {
                throw new Error(
                    name +
                    ": expected exactly one matching global variable; " +
                    "found " +
                    matches.length +
                    "."
                );
            }

            return matches[0].id;
        }

        variablePath(id) {
            return "/cad-variable/" + encodeURIComponent(id);
        }

        // ==================================================
        // GET GLOBAL VARIABLE
        // ==================================================

        async getVariable(config, name, id) {

            const record = await this.request(
                config,
                this.variablePath(id)
            );

            if (
                record?.id !== id ||

                record.name !== name ||

                (
                    record.organizationId != null &&
                    record.organizationId !== config.org
                ) ||

                String(
                    record.variableType
                ).toLowerCase() !== "string" ||

                typeof record.defaultValue !== "string" ||

                [
                    "active",
                    "agentEditable",
                    "reportable",
                    "agentViewable",
                    "sensitive"
                ].some(
                    key => typeof record[key] !== "boolean"
                )
            ) {
                throw new Error(
                    "Global variable configuration mismatch: " +
                    name
                );
            }

            return record;
        }

        // ==================================================
        // BUILD VARIABLE PUT PAYLOAD
        // ==================================================

        variablePayload(config, record, value) {

            const payload = {
                organizationId: config.org,
                id: record.id
            };

            // Preserve the existing configuration.

            for (const key of [
                "version",
                "name",
                "description",
                "active",
                "agentEditable",
                "variableType",
                "reportable",
                "agentViewable",
                "sensitive",
                "desktopLabel",
                "systemDefault"
            ]) {
                if (record[key] !== undefined) {
                    payload[key] = record[key];
                }
            }

            // Only change the default value.

            payload.defaultValue = value;

            return payload;
        }

        // ==================================================
        // LOAD PROMPT MESSAGES
        // ==================================================

        async loadMessages(group) {

            this.records = [];
            this.messagesLoaded = false;
            this.reviewed = false;

            const config = this.configuration();

            const definitions = this.groups()[group];

            if (!definitions) {
                throw new Error(
                    "No message group has been configured."
                );
            }

            const records = await Promise.all(
                definitions.map(async definition => {

                    const id = await this.findVariable(
                        config,
                        definition.name
                    );

                    const original = await this.getVariable(
                        config,
                        definition.name,
                        id
                    );

                    if (
                        original.defaultValue.length >
                        MAX_LENGTH
                    ) {
                        throw new Error(
                            definition.name +
                            " exceeds the 256 character limit."
                        );
                    }

                    return {
                        ...definition,
                        id,
                        original,
                        value: original.defaultValue
                    };
                })
            );

            if (
                new Set(
                    records.map(r => r.id)
                ).size !== records.length
            ) {
                throw new Error(
                    "Multiple prompts resolved to the " +
                    "same global variable."
                );
            }

            this.records = records;

            this.messagesLoaded = true;
        }

        // ==================================================
        // PRE-SAVE CONFIGURATION VALIDATION
        // ==================================================

        async freshVariables(config) {

            if (
                !this.messagesLoaded ||
                !this.records.length
            ) {
                throw new Error(
                    "Load the messages first."
                );
            }

            if (
                this.records.some(
                    r => r.value.length > MAX_LENGTH
                )
            ) {
                throw new Error(
                    "A message exceeds 256 characters."
                );
            }

            return Promise.all(
                this.records.map(async r => {

                    const id = await this.findVariable(
                        config,
                        r.name
                    );

                    if (id !== r.id) {
                        throw new Error(
                            r.name +
                            " now resolves to a different ID. Refresh."
                        );
                    }

                    const current = await this.getVariable(
                        config,
                        r.name,
                        id
                    );

                    if (!equal(current, r.original)) {
                        throw new Error(
                            r.name +
                            " changed since loading. Refresh before saving."
                        );
                    }

                    return current;
                })
            );
        }

        // ==================================================
        // SAVE AND VERIFY GLOBAL VARIABLES
        // ==================================================

        async saveMessages(config, fresh) {

            let verified = 0;
            let updated = 0;

            try {

                for (
                    let i = 0;
                    i < this.records.length;
                    i++
                ) {

                    const r = this.records[i];

                    const current = fresh[i];

                    if (r.value !== current.defaultValue) {

                        // Recheck before the individual PUT.

                        const latest =
                            await this.getVariable(
                                config,
                                r.name,
                                r.id
                            );

                        if (!equal(latest, current)) {
                            throw new Error(
                                r.name +
                                " changed during the update."
                            );
                        }

                        this.ensurePromptSettingsUnchanged();

                        await this.request(

                            config,

                            this.variablePath(r.id),

                            "PUT",

                            this.variablePayload(
                                config,
                                latest,
                                r.value
                            )
                        );

                        updated++;
                    }

                    // Verify the actual stored value.

                    const result =
                        await this.getVariable(
                            config,
                            r.name,
                            r.id
                        );

                    if (result.defaultValue !== r.value) {
                        throw new Error(
                            r.name +
                            ": stored value could not be verified."
                        );
                    }

                    r.original = result;

                    verified++;
                }

                return updated;

            } catch (error) {

                throw new Error(
                    verified +
                    " of " +
                    this.records.length +
                    " messages verified. " +
                    "A partial update may have occurred. " +
                    error.message
                );
            }
        }

        // ==================================================
        // NATIVE OVERRIDES API
        // ==================================================

        overridePath() {

            if (!this.promptSettings) {
                throw new Error(
                    "Load the prompt configuration first."
                );
            }

            return (
                "/overrides/" +
                encodeURIComponent(
                    this.promptSettings.overrideId
                )
            );
        }

        async getOverrides(config) {

            const data = await this.request(
                config,
                this.overridePath()
            );

            if (
                data?.id !== this.promptSettings.overrideId ||
                typeof data.name !== "string" ||
                typeof data.timezone !== "string" ||
                !Array.isArray(data.overrides)
            ) {
                throw new Error(
                    "Unexpected override configuration response."
                );
            }

            // Validate timezone.

            localMinute(new Date(), data.timezone);

            const names = data.overrides.map(x => x?.name);

            if (
                names.some(
                    n => typeof n !== "string" || !n.trim()
                ) ||

                new Set(names).size !== names.length
            ) {
                throw new Error(
                    "Override names must be nonempty and unique."
                );
            }

            return data;
        }

        currentOverride() {

            return this.overrideCollection?.overrides.find(
                x => x.name === this.selected
            );
        }

        supportedOverride(entry) {

            return (
                !!entry &&

                typeof entry.workingHours === "boolean" &&

                entry.frequency === "DontRepeat" &&

                [FORCE_CLOSED, FORCE_OPEN].includes(entry.type) &&

                DATE_TIME.test(entry.startDateTime) &&

                DATE_TIME.test(entry.endDateTime)
            );
        }

        // ==================================================
        // SELECT OVERRIDE
        // ==================================================

        async selectOverride(name) {

            this.selected = name;
            this.records = [];
            this.messagesLoaded = false;
            this.reviewed = false;

            const entry = this.currentOverride();

            this.schedule = entry
                ? {
                    enabled: entry.workingHours === true,

                    type: entry.type,

                    mode: entry.workingHours === true
                        ? "manual"
                        : "today",

                    start: entry.startDateTime,
                    end: entry.endDateTime,
                    endTime: ""
                }
                : null;

            if (this.needsMessages()) {
                await this.loadMessages(
                    this.overrideGroup()
                );
            }
        }

        messagesOnly() {

            return (
                this.tab === "overrides" &&
                this.schedule?.enabled === true &&
                this.schedule.mode === "messages"
            );
        }

        needsMessages() {

            return (
                this.tab === "overrides" &&
                this.supportedOverride(this.currentOverride()) &&
                this.schedule?.enabled &&
                !!this.overrideGroup() &&
                (
                    this.messagesOnly() ||
                    this.schedule.type === FORCE_CLOSED
                )
            );
        }

        // ==================================================
        // SAVE OVERRIDE MESSAGES ONLY
        // ==================================================

        async saveMessagesOnly() {

            if (
                this.busy ||
                this.blocked ||
                !this.messagesOnly()
            ) {
                return;
            }

            try {

                this.ensurePromptSettingsUnchanged();

                if (
                    !this.needsMessages() ||
                    !this.messagesLoaded ||
                    !this.records.length
                ) {
                    throw new Error(
                        "Load the override messages before saving."
                    );
                }

                if (
                    this.records.some(
                        r => r.value.length > MAX_LENGTH
                    )
                ) {
                    throw new Error(
                        "A message exceeds 256 characters."
                    );
                }

                if (
                    !this.records.some(
                        r => r.value !== r.original.defaultValue
                    )
                ) {
                    this.setStatus("No message changes to save.");
                    return;
                }

            } catch (error) {

                this.setStatus(error.message, "error");

                return;
            }

            if (!window.confirm(

                'Save messages for "' + this.selected + '" only? ' +

                "No override activation, deactivation, type, " +
                "or schedule change will be submitted. " +

                "Changed messages may be used by live calls immediately."

            )) {
                return;
            }

            await this.run(async () => {

                try {

                    const config = this.configuration();

                    this.ensurePromptSettingsUnchanged();

                    this.setStatus(
                        "Checking current message configuration..."
                    );

                    const fresh =
                        await this.freshVariables(config);

                    this.ensurePromptSettingsUnchanged();

                    this.setStatus(
                        "Saving and verifying messages..."
                    );

                    // Only CAD variable API calls are made.

                    const updated =
                        await this.saveMessages(config, fresh);

                    this.setStatus(

                        "Messages verified. " +

                        updated +

                        " updated, " +

                        (this.records.length - updated) +

                        " unchanged. No override update was sent.",

                        "success"
                    );

                } catch (error) {

                    this.blocked = true;

                    throw new Error(

                        error.message +

                        " No override update was sent. " +

                        "Refresh to retrieve stored values."
                    );
                }
            });
        }

        // ==================================================
        // PAGE LOADING
        // ==================================================

        async loadPage(preserveSelection = false) {

            this.records = [];
            this.messagesLoaded = false;
            this.reviewed = false;
            this.blocked = false;

            const selected = preserveSelection
                ? this.selected
                : "";

            // Clear previously loaded configuration.

            this.overrideCollection = null;
            this.schedule = null;
            this.selected = "";
            this.promptSettings = null;

            this.promptSettings =
                this.readPromptSettings();

            if (this.tab === "overrides") {

                this.overrideCollection =
                    await this.getOverrides(
                        this.configuration()
                    );

                if (
                    selected &&

                    this.overrideCollection.overrides.some(
                        x => x.name === selected
                    )
                ) {
                    await this.selectOverride(selected);
                }

            } else {

                if (this.tab === "welcome") {

                    await this.loadMessages("welcome");

                } else {

                    const groups = this.closureGroups();

                    if (
                        !groups.some(
                            group => group.name === this.closure
                        )
                    ) {
                        this.closure =
                            groups[0]?.name || "";
                    }

                    if (!this.closure) {

                        this.setStatus(
                            "No scheduled closure message groups " +
                            "are configured."
                        );

                        return;
                    }

                    await this.loadMessages(
                        "closure:" + this.closure
                    );
                }
            }

            this.setStatus("");
        }

        // ==================================================
        // CALCULATE OVERRIDE SCHEDULE
        // ==================================================

        buildOverride(now = new Date()) {

            if (this.messagesOnly()) {
                throw new Error(
                    "Message-only mode must not modify the native override."
                );
            }

            if (this.messagesOnly()) {
                return false;
            }
            
            const s = this.schedule;

            const original = this.currentOverride();

            if (
                !s ||
                !this.supportedOverride(original)
            ) {
                throw new Error(
                    "Unsupported override. Edit it in Control Hub."
                );
            }

            // Disabling changes only workingHours.

            if (!s.enabled) {
                return {
                    ...original,
                    workingHours: false
                };
            }

            if (!this.overrideGroup()) {
                throw new Error(
                    "No prompt mapping is configured for this override."
                );
            }

            if (
                ![FORCE_CLOSED, FORCE_OPEN].includes(s.type)
            ) {
                throw new Error(
                    "Select an override type."
                );
            }

            const zone =
                this.overrideCollection.timezone;

            const minute =
                localMinute(now, zone);

            const day = minute.slice(0, 10);

            let start;
            let end;

            // Activate immediately until end of day.

            if (s.mode === "today") {

                start = minute;
                end = day + "T23:59";

            // Activate immediately with an end time.

            } else if (s.mode === "endtime") {

                start = minute;
                end = day + "T" + s.endTime;

            // Manually scheduled activation.

            } else if (s.mode === "manual") {

                start = s.start;
                end = s.end;

            } else {

                throw new Error(
                    "Select an activation option."
                );
            }

            const startInstant =
                unambiguousInstant(start, zone);

            const endInstant =
                unambiguousInstant(end, zone);

            if (
                endInstant <= startInstant ||
                endInstant <= now.getTime()
            ) {
                throw new Error(
                    "The end time must be after the start time " +
                    "and in the future."
                );
            }

            // Allow an existing active start to remain
            // in the past, but not a new past start.

            if (
                s.mode === "manual" &&

                startInstant <
                    Math.floor(
                        now.getTime() / 60000
                    ) * 60000 &&

                !(
                    original.workingHours &&
                    start === original.startDateTime
                )
            ) {
                throw new Error(
                    "A newly scheduled start time cannot " +
                    "be in the past."
                );
            }

            return {

                ...original,

                workingHours: true,

                type: s.type,

                startDateTime: start,

                endDateTime: end
            };
        }

        // ==================================================
        // BUILD OVERRIDE PUT PAYLOAD
        // ==================================================

        overridePayload(config, draft) {

            return {

                id: config.id,

                name: config.name,

                description: config.description ?? "",

                timezone: config.timezone,

                // Only modify the selected native override.

                overrides: config.overrides.map(
                    x => x.name === this.selected
                        ? draft
                        : x
                )
            };
        }

        // ==================================================
        // SAVE PROMPTS AND OVERRIDE CONFIGURATION
        // ==================================================

        async save() {

            if (this.busy || this.blocked) {
                return;
            }

            // Message-only submissions must never reach
            // the native override update workflow.

            if (this.messagesOnly()) {
                return this.saveMessagesOnly();
            }
            
            const isOverride =
                this.tab === "overrides";

            // Validate before performing any writes.

            try {

                this.ensurePromptSettingsUnchanged();

                if (isOverride) {

                    this.buildOverride();

                    if (
                        this.needsMessages() &&

                        (
                            !this.messagesLoaded ||
                            !this.reviewed
                        )
                    ) {
                        throw new Error(
                            "Review the current messages and confirm " +
                            "your review before saving."
                        );
                    }

                } else if (!this.messagesLoaded) {

                    throw new Error(
                        "Load the messages before saving."
                    );
                }

                if (
                    this.records.some(
                        r => r.value.length > MAX_LENGTH
                    )
                ) {
                    throw new Error(
                        "A message exceeds 256 characters."
                    );
                }

            } catch (e) {

                this.setStatus(
                    e.message,
                    "error"
                );

                return;
            }

            const activationDay =
                isOverride &&
                this.schedule.enabled &&
                this.schedule.mode !== "manual"

                    ? localMinute(
                        new Date(),
                        this.overrideCollection.timezone
                    ).slice(0, 10)

                    : null;

            const question = isOverride

                ? 'Save override "' +
                    this.selected +
                    '"? This may affect live call routing. ' +

                    (
                        this.needsMessages()
                            ? "Any changed messages will be saved " +
                              "before the override."
                            : ""
                    )

                : "Save the changed prompt messages? " +
                  "They may be used by live calls immediately.";

            if (!window.confirm(question)) {
                return;
            }

            await this.run(async () => {

                const config = this.configuration();

                let messageWrites = false;

                let overrideAttempted = false;

                try {

                    this.ensurePromptSettingsUnchanged();

                    // Verify the native override has not changed.

                    if (isOverride) {

                        const latest =
                            await this.getOverrides(config);

                        if (
                            !equal(
                                latest,
                                this.overrideCollection
                            )
                        ) {
                            throw new Error(
                                "Override configuration changed. " +
                                "Refresh first."
                            );
                        }
                    }

                    let updated = 0;

                    // Save all changed messages before
                    // activating a Force Closed override.

                    if (!isOverride || this.needsMessages()) {

                        this.setStatus(
                            "Checking current message configuration..."
                        );

                        const fresh =
                            await this.freshVariables(config);

                        this.ensurePromptSettingsUnchanged();

                        if (isOverride) {
                            this.buildOverride();
                        }

                        messageWrites = true;

                        this.setStatus(
                            "Saving and verifying messages..."
                        );

                        updated =
                            await this.saveMessages(
                                config,
                                fresh
                            );
                    }

                    // Update the native override after
                    // the messages have been verified.

                    if (isOverride) {

                        this.setStatus(
                            "Checking override configuration..."
                        );

                        const fresh =
                            await this.getOverrides(config);

                        if (
                            !equal(
                                fresh,
                                this.overrideCollection
                            )
                        ) {
                            throw new Error(
                                "Override configuration changed " +
                                "before activation."
                            );
                        }

                        if (this.needsMessages()) {

                            // Ensure the message values still match
                            // the reviewed text.

                            await Promise.all(
                                this.records.map(async r => {

                                    const current =
                                        await this.getVariable(
                                            config,
                                            r.name,
                                            r.id
                                        );

                                    if (
                                        !equal(
                                            current,
                                            r.original
                                        ) ||

                                        current.defaultValue !==
                                            r.value
                                    ) {
                                        throw new Error(
                                            r.name +
                                            " changed after message verification."
                                        );
                                    }
                                })
                            );
                        }

                        const now = new Date();

                        if (
                            activationDay &&

                            localMinute(
                                now,
                                fresh.timezone
                            ).slice(0, 10) !== activationDay
                        ) {
                            throw new Error(
                                "The local date changed during submission. " +
                                "Review the activation times again."
                            );
                        }

                        this.ensurePromptSettingsUnchanged();

                        const draft =
                            this.buildOverride(now);

                        const payload =
                            this.overridePayload(
                                fresh,
                                draft
                            );

                        // Preserve all other override entries.

                        if (
                            !equal(
                                fresh.overrides,
                                payload.overrides
                            )
                        ) {

                            this.setStatus(
                                "Saving override configuration..."
                            );

                            overrideAttempted = true;

                            await this.request(
                                config,
                                this.overridePath(),
                                "PUT",
                                payload
                            );
                        }

                        // Verify the entire saved collection.

                        const verified =
                            await this.getOverrides(config);

                        if (
                            !equal(

                                payload,

                                this.overridePayload(

                                    verified,

                                    verified.overrides.find(
                                        x => x.name === this.selected
                                    )
                                )
                            )
                        ) {
                            throw new Error(
                                "Saved override differs from the " +
                                "requested configuration."
                            );
                        }

                        this.overrideCollection =
                            verified;

                        // Retain the stored schedule.

                        this.schedule = {

                            enabled: draft.workingHours,

                            type: draft.type,

                            mode: "manual",

                            start: draft.startDateTime,

                            end: draft.endDateTime,

                            endTime: ""
                        };

                        this.reviewed = false;

                        this.setStatus(

                            "Override verified. " +

                            updated +

                            " message(s) updated.",

                            "success"
                        );

                    } else {

                        this.setStatus(

                            "Messages verified. " +

                            updated +

                            " updated, " +

                            (
                                this.records.length -
                                updated
                            ) +

                            " unchanged.",

                            "success"
                        );
                    }

                } catch (error) {

                    // Never automatically retry PUT requests.

                    this.blocked = true;

                    const warning = overrideAttempted

                        ? "Override update not verified. "

                        : messageWrites && isOverride

                            ? "Override was not changed by this " +
                              "submission; messages may already " +
                              "have been saved. "

                            : messageWrites

                                ? "Messages may have been partially saved. "

                                : "";

                    throw new Error(

                        warning +

                        error.message +

                        " Refresh to retrieve stored values."
                    );
                }
            });
        }

        // ==================================================
        // UNSAVED CHANGES
        // ==================================================

        dirty() {

            if (
                this.records.some(
                    r => r.value !== r.original.defaultValue
                )
            ) {
                return true;
            }

            const s = this.schedule;

            const o = this.currentOverride();

            if (!s || !o) {
                return false;
            }

            if (s.enabled !== o.workingHours) {
                return true;
            }

            if (!s.enabled) {
                return false;
            }

            return (

                s.type !== o.type ||

                s.mode !== "manual" ||

                s.start !== o.startDateTime ||

                s.end !== o.endDateTime
            );
        }

        discardOK() {

            return (

                !this.dirty() ||

                window.confirm(
                    "Discard unsaved changes?"
                )
            );
        }

        // ==================================================
        // LOADING AND ERROR HANDLING
        // ==================================================

        async run(action) {

            if (this.busy) {
                return;
            }

            this.busy = true;

            this.sync();

            this.setStatus("Loading...");

            try {

                await action();

            } catch (error) {

                this.setStatus(

                    error.message ||
                        "Unexpected error.",

                    "error"
                );

                console.warn(
                    "[Prompt Management] Operation failed."
                );

            } finally {

                this.busy = false;

                this.renderContent();

                this.sync();

                if (this._reloadConfig) {

                    this._reloadConfig = false;

                    if (!this.promptSettings) {
                        this.run(
                            () => this.loadPage()
                        );
                    }
                }
            }
        }

        setStatus(text, type = "") {

            this.status = text;

            this.statusType = type;

            if (this.el("status")) {

                this.el("status").textContent =
                    text;

                this.el("status").className =
                    "status " + type;
            }
        }

        // ==================================================
        // MAIN APPLICATION UI
        // ==================================================

        renderShell() {

            this.shadowRoot.innerHTML = `

                <style>

                    :host {
                        display: block;
                        box-sizing: border-box;
                        width: 100%;
                        height: 100%;
                        background: var(--bg, #fff);
                        color: var(--fg, #252525);
                        font: 14px Arial, sans-serif;
                        overflow: auto;
                    }

                    * {
                        box-sizing: border-box;
                    }

                    [hidden] {
                        display: none !important;
                    }

                    main {
                        max-width: 900px;
                        margin: 0 auto;
                        padding: 28px 28px 44px;
                    }

                    h1 {
                        font-size: 25px;
                        margin: 0 0 18px;
                        font-weight: 650;
                    }

                    h2 {
                        font-size: 18px;
                        margin: 0 0 16px;
                    }

                    h3 {
                        font-size: 15px;
                        margin: 0 0 12px;
                    }

                    .tabs {
                        display: flex;
                        gap: 4px;
                        border-bottom: 1px solid var(--border);
                        margin-bottom: 24px;
                        flex-wrap: wrap;
                    }

                    button,
                    select,
                    textarea,
                    input {
                        font: inherit;
                    }

                    button {
                        cursor: pointer;
                        border: 1px solid var(--border);
                        border-radius: 7px;
                        background: var(--bg);
                        color: var(--fg);
                        padding: 10px 16px;
                    }

                    button:disabled,
                    select:disabled,
                    input:disabled,
                    textarea:disabled {
                        cursor: not-allowed;
                        opacity: .58;
                    }

                    button.tab {
                        border: 0;
                        border-bottom: 3px solid transparent;
                        border-radius: 0;
                        padding: 12px 16px;
                        font-weight: 600;
                    }

                    button.tab[aria-pressed="true"] {
                        color: var(--accent);
                        border-bottom-color: var(--accent);
                    }

                    button.primary {
                        background: #0078d4;
                        border-color: #0078d4;
                        color: #fff;
                        font-weight: 600;
                    }

                    button.primary:hover:not(:disabled) {
                        background: #005fa3;
                    }

                    .panel {
                        border: 1px solid var(--border);
                        border-radius: 10px;
                        padding: 22px;
                        margin-bottom: 16px;
                        background: var(--bg);
                    }

                    .field {
                        margin: 0 0 20px;
                    }

                    .field:last-child {
                        margin-bottom: 0;
                    }

                    label {
                        display: block;
                        font-weight: 600;
                        margin-bottom: 7px;
                    }

                    select,
                    textarea,
                    input[type="time"],
                    input[type="datetime-local"] {
                        border: 1px solid var(--border);
                        border-radius: 6px;
                        color: var(--fg);
                        background: var(--bg);
                        padding: 10px;
                        width: 100%;
                        min-width: 0;
                    }

                    textarea {
                        min-height: 100px;
                        line-height: 1.5;
                        resize: vertical;
                    }

                    button:focus-visible,
                    select:focus-visible,
                    input:focus-visible,
                    textarea:focus-visible {
                        outline: 2px solid var(--accent);
                        outline-offset: 2px;
                    }

                    .meta {
                        display: flex;
                        gap: 10px;
                        align-items: start;
                        justify-content: space-between;
                        font-size: 12px;
                        color: var(--muted);
                        margin: 5px 0 0;
                        overflow-wrap: anywhere;
                    }

                    .counter {
                        white-space: nowrap;
                    }

                    .current {
                        padding: 12px 14px;
                        border-radius: 7px;
                        background: var(--surface);
                        line-height: 1.6;
                        margin-bottom: 18px;
                        overflow-wrap: anywhere;
                    }

                    .radio {
                        display: flex;
                        align-items: center;
                        gap: 9px;
                        margin: 9px 0;
                        font-weight: 400;
                    }

                    .radio input {
                        margin: 0;
                        flex-shrink: 0;
                        accent-color: #0078d4;
                    }

                    .grid {
                        display: grid;
                        grid-template-columns:
                            repeat(2, minmax(0, 1fr));
                        gap: 12px;
                    }

                    .note {
                        color: var(--muted);
                        font-size: 13px;
                        line-height: 1.5;
                        margin: 10px 0;
                    }

                    .review {
                        border: 1px solid var(--border);
                        background: var(--surface);
                        padding: 12px;
                        border-radius: 7px;
                        margin-top: 14px;
                    }

                    .actions {
                        display: flex;
                        flex-wrap: wrap;
                        align-items: center;
                        gap: 10px;
                    }

                    .status {
                        margin: 12px 0 0;
                        white-space: pre-wrap;
                        overflow-wrap: anywhere;
                        line-height: 1.5;
                    }

                    .success {
                        color: var(--success);
                    }

                    .error {
                        color: var(--error);
                    }

                    @media (max-width: 560px) {

                        main {
                            padding: 16px;
                        }

                        .panel {
                            padding: 15px;
                        }

                        .grid {
                            grid-template-columns: 1fr;
                        }

                        button.tab {
                            padding: 10px;
                        }
                    }

                </style>

                <main>

                    <h1>Prompt Management</h1>

                    <nav
                        class="tabs"
                        aria-label="Prompt categories"
                    >

                        <button
                            type="button"
                            class="tab"
                            data-tab="welcome"
                        >
                            Welcome Message
                        </button>

                        <button
                            type="button"
                            class="tab"
                            data-tab="closures"
                        >
                            Scheduled Closures
                        </button>

                        <button
                            type="button"
                            class="tab"
                            data-tab="overrides"
                        >
                            Overrides
                        </button>

                    </nav>

                    <div id="content"></div>

                    <div class="actions">

                        <button
                            type="button"
                            id="save"
                            class="primary"
                        >
                            Save Messages
                        </button>

                        <button
                            type="button"
                            id="refresh"
                        >
                            Refresh
                        </button>

                    </div>

                    <div
                        id="status"
                        class="status"
                        role="status"
                        aria-live="polite"
                    ></div>

                </main>

            `;

            // Navigation events.

            this.shadowRoot
                .querySelectorAll("[data-tab]")
                .forEach(button => {

                    button.addEventListener(
                        "click",
                        () => {

                            if (
                                this.busy ||

                                this.tab ===
                                    button.dataset.tab ||

                                !this.discardOK()
                            ) {
                                return;
                            }

                            this.tab = button.dataset.tab;

                            this.selected = "";

                            this.run(
                                () => this.loadPage()
                            );
                        }
                    );
                });

            this.el("save").addEventListener(
                "click",
                () => this.save()
            );

            this.el("refresh").addEventListener(
                "click",
                () => {

                    if (this.discardOK()) {
                        this.run(
                            () => this.loadPage(true)
                        );
                    }
                }
            );

            this.renderContent();
        }

        // ==================================================
        // RENDER SELECTED APPLICATION TAB
        // ==================================================

        renderContent() {

            const content = this.el("content");

            if (!content) return;

            this.shadowRoot
                .querySelectorAll("[data-tab]")
                .forEach(b =>

                    b.setAttribute(
                        "aria-pressed",
                        String(b.dataset.tab === this.tab)
                    )
                );

            // ==============================================
            // WELCOME MESSAGE
            // ==============================================

            if (this.tab === "welcome") {

                content.innerHTML = `
                    <section class="panel">
                        <h2>Welcome Message</h2>
                        <div id="messages"></div>
                    </section>
                `;

                this.renderMessages();

            // ==============================================
            // SCHEDULED CLOSURES
            // ==============================================

            } else if (this.tab === "closures") {

                content.innerHTML = `

                    <style>

                        .message-filter {
                            display: flex;
                            flex-wrap: wrap;
                            gap: 8px;
                            margin: 0 0 20px;
                        }

                        .message-filter button {
                            border-radius: 999px;
                            padding: 7px 15px;
                            font-weight: 600;
                            line-height: 1.4;
                        }

                        .message-filter button[aria-pressed="true"] {
                            background: #0078d4;
                            border-color: #0078d4;
                            color: #fff;
                        }

                    </style>

                    <section class="panel">

                        <h2>Scheduled Closures</h2>

                        <div class="field">

                            <label for="closure">
                                Closure type
                            </label>

                            <select id="closure"></select>

                        </div>

                        <div
                            id="closure-message-filter"
                            class="message-filter"
                            role="group"
                            aria-label="Message type"
                            hidden
                        >

                            <button
                                type="button"
                                data-message-type="closed"
                                aria-pressed="true"
                            >
                                Closed Message
                            </button>

                            <button
                                type="button"
                                data-message-type="return"
                                aria-pressed="false"
                            >
                                Return Message
                            </button>

                        </div>

                        <p
                            id="closure-filter-note"
                            class="note"
                            hidden
                        >
                            Save Messages also saves unsaved edits
                            in the other message type.
                        </p>

                        <div id="messages"></div>

                    </section>

                `;

                const select = this.el("closure");

                const groups = this.closureGroups();

                if (!groups.length) {

                    select.add(
                        new Option(
                            "No closure groups configured",
                            ""
                        )
                    );
                }

                for (const group of groups) {

                    select.add(
                        new Option(
                            group.name,
                            group.name
                        )
                    );
                }

                select.value = this.closure;

                select.addEventListener(
                    "change",
                    e => {

                        if (!this.discardOK()) {

                            e.target.value = this.closure;

                            return;
                        }

                        this.closure = e.target.value;

                        // Default to Closed Message
                        // when switching closure categories.

                        this.closureMessageType = "closed";

                        this.run(
                            () => this.loadPage()
                        );
                    }
                );

                // ==========================================
                // MESSAGE FILTER BUTTONS
                // ==========================================

                const filter =
                    this.el("closure-message-filter");

                filter
                    .querySelectorAll("[data-message-type]")
                    .forEach(button => {

                        button.addEventListener(
                            "click",
                            () => {

                                if (
                                    this.busy ||
                                    !this.messagesLoaded
                                ) {
                                    return;
                                }

                                this.closureMessageType =
                                    button.dataset.messageType;

                                // Change visibility only.
                                // Do not reload messages from the API.

                                this.renderMessages();

                                this.sync();
                            }
                        );
                    });

                this.renderMessages();

            // ==============================================
            // OVERRIDES
            // ==============================================

            } else {

                this.renderOverrides();

            }

            this.setStatus(
                this.status,
                this.statusType
            );

            this.sync();
        }

        // ==================================================
        // IDENTIFY RETURN MESSAGE VARIABLES
        // ==================================================

        closureReturnNames() {

            const group = this.closureGroups().find(
                item => item.name === this.closure
            );

            return new Set(

                group?.returnPrefix

                    ? LANGUAGES.map(language =>

                        group.returnPrefix +

                        "_" +

                        language.suffix
                    )

                    : []
            );
        }

        // ==================================================
        // UPDATE MESSAGE FILTER STATE
        // ==================================================

        updateClosureFilter() {

            const filter =
                this.el("closure-message-filter");

            if (!filter) return;

            const returnNames =
                this.closureReturnNames();

            // Hide the filter if no return messages
            // have been configured.

            filter.hidden =

                !this.messagesLoaded ||

                returnNames.size === 0;

            // Default to Closed Message.

            if (
                this.closureMessageType !== "return" ||
                returnNames.size === 0
            ) {
                this.closureMessageType = "closed";
            }

            const selected =
                this.closureMessageType;

            const kind = record =>

                returnNames.has(record.name)

                    ? "return"

                    : "closed";

            filter
                .querySelectorAll("[data-message-type]")
                .forEach(button => {

                    const type =
                        button.dataset.messageType;

                    const label =

                        type === "return"

                            ? "Return Message"

                            : "Closed Message";

                    // Count unsaved changes for this type.

                    const edited = this.records.filter(

                        record =>

                            kind(record) === type &&

                            record.value !==
                                record.original.defaultValue

                    ).length;

                    button.setAttribute(

                        "aria-pressed",

                        String(type === selected)
                    );

                    button.textContent =

                        label +

                        (
                            edited

                                ? " (" + edited + " edited)"

                                : ""
                        );
                });

            // Warn if the other message type contains
            // unsaved changes.

            const note =
                this.el("closure-filter-note");

            if (note) {

                note.hidden =

                    filter.hidden ||

                    !this.records.some(

                        record =>

                            kind(record) !== selected &&

                            record.value !==
                                record.original.defaultValue
                    );
            }
        }

        // ==================================================
        // RENDER MESSAGE TEXT BOXES
        // ==================================================

        renderMessages() {

            const holder = this.el("messages");

            if (!holder) return;

            holder.replaceChildren();

            this.updateClosureFilter();

            if (!this.messagesLoaded) {

                const p =
                    document.createElement("p");

                p.className = "note";

                p.textContent =
                    "Messages have not been loaded. " +
                    "Use Refresh if loading failed.";

                holder.append(p);

                return;
            }

            // Only Scheduled Closures uses this filter.

            const returnNames =

                this.tab === "closures"

                    ? this.closureReturnNames()

                    : new Set();

            const selected =

                this.closureMessageType === "return"

                    ? "return"

                    : "closed";

            for (
                let i = 0;
                i < this.records.length;
                i++
            ) {

                const r = this.records[i];

                // Hide messages that do not belong
                // to the selected message type.

                if (

                    this.tab === "closures" &&

                    returnNames.size > 0 &&

                    (
                        returnNames.has(r.name)

                            ? "return"

                            : "closed"

                    ) !== selected

                ) {
                    continue;
                }

                const field =
                    document.createElement("div");

                field.className = "field";

                field.innerHTML = `

                    <label></label>

                    <textarea></textarea>

                    <div class="meta">

                        <span class="variable-name"></span>

                        <span class="counter"></span>

                    </div>

                `;

                const input =
                    field.querySelector("textarea");

                const label =
                    field.querySelector("label");

                const counter =
                    field.querySelector(".counter");

                input.id = "message-" + i;

                input.lang = r.lang;

                input.maxLength = MAX_LENGTH;

                input.value = r.value;

                input.setAttribute(
                    "aria-describedby",
                    "counter-" + i
                );

                label.htmlFor = input.id;

                // The selected pill identifies the message type.
                // Only display the language as the field label.

                label.textContent =

                    this.tab === "closures" &&
                    returnNames.size > 0

                        ? (
                            LANGUAGES.find(
                                language =>
                                    language.lang === r.lang
                            )?.label || r.label
                        )

                        : r.label;

                counter.id = "counter-" + i;

                field.querySelector(
                    ".variable-name"
                ).textContent = r.name;

                const count = () => {

                    counter.textContent =

                        r.value.length +

                        " / " +

                        MAX_LENGTH;
                };

                count();

                input.addEventListener(
                    "input",
                    () => {

                        // Preserve the draft in memory,
                        // even when switching filters.

                        r.value = input.value;

                        count();

                        this.reviewed = false;

                        if (this.el("reviewed")) {

                            this.el("reviewed").checked =
                                false;
                        }

                        this.setStatus("");

                        this.updateClosureFilter();

                        this.sync();
                    }
                );

                holder.append(field);
            }
        }

        // ==================================================
        // RENDER NATIVE OVERRIDE CONFIGURATION
        // ==================================================

        renderOverrides() {

            const content = this.el("content");

            content.innerHTML = `

                <section class="panel">

                    <h2>Override Configuration</h2>

                    <div class="field">

                        <label for="override">
                            Override name
                        </label>

                        <select id="override"></select>

                    </div>

                    <div id="details"></div>

                </section>

            `;

            const select = this.el("override");

            select.add(
                new Option(
                    "Select an override to manage",
                    ""
                )
            );

            // Populate from the native API response.

            for (
                const x of
                this.overrideCollection?.overrides || []
            ) {
                select.add(
                    new Option(x.name, x.name)
                );
            }

            select.value = this.selected;

            select.addEventListener(
                "change",
                e => {

                    if (!this.discardOK()) {

                        e.target.value =
                            this.selected;

                        return;
                    }

                    const selected =
                        e.target.value;

                    this.run(async () => {

                        await this.selectOverride(
                            selected
                        );

                        this.setStatus("");
                    });
                }
            );

            const o = this.currentOverride();

            const s = this.schedule;

            // Hide everything until an override is selected.

            if (!o || !s) {
                return;
            }

            const details = this.el("details");

            details.innerHTML =
                '<div class="current" id="current"></div>';

                const current = this.el("current");

            // ==============================================
            // FORMAT OVERRIDE SCHEDULE
            // ==============================================

            const formatLocal = value => {

                if (
                    typeof value !== "string" ||
                    !DATE_TIME.test(value)
                ) {
                    return null;
                }

                // Preserve the local time returned by Webex.
                // UTC is used for formatting only.

                const date = new Date(value + ":00Z");

                if (
                    !Number.isFinite(date.getTime()) ||
                    date.toISOString().slice(0, 16) !== value
                ) {
                    return null;
                }

                return {

                    date: new Intl.DateTimeFormat("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        timeZone: "UTC"
                    }).format(date),

                    time: new Intl.DateTimeFormat("en-US", {
                        hour: "numeric",
                        minute: "2-digit",
                        hour12: true,
                        timeZone: "UTC"
                    }).format(date)
                };
            };

            const start = formatLocal(o.startDateTime);

            const end = formatLocal(o.endDateTime);

            let scheduleText;

            if (start && end) {

                scheduleText =

                    start.date +

                    " " +

                    start.time +

                    " to " +

                    (
                        start.date === end.date

                            ? ""

                            : end.date + " "
                    ) +

                    end.time;

            } else {

                scheduleText =

                    (o.startDateTime ?? "Unavailable") +

                    " to " +

                    (o.endDateTime ?? "Unavailable");
            }

            scheduleText +=

                " (" +

                this.overrideCollection.timezone +

                ")";

            // ==============================================
            // CURRENT STATUS
            // ==============================================

            const statusRow =
                document.createElement("div");

            const statusValue =
                document.createElement("strong");

            statusValue.textContent =

                o.workingHours === true

                    ? "Enabled"

                    : o.workingHours === false

                        ? "Disabled"

                        : "Unknown";

            statusValue.style.color =

                o.workingHours === true

                    ? "var(--success)"

                    : o.workingHours === false

                        ? "var(--error)"

                        : "var(--muted)";

            statusRow.append(
                "Current Status: ",
                statusValue
            );

            // ==============================================
            // OVERRIDE TYPE
            // ==============================================

            const typeRow =
                document.createElement("div");

            typeRow.textContent =

                "Override Type: " +

                (
                    o.type === FORCE_CLOSED

                        ? "Force Closed"

                        : o.type === FORCE_OPEN

                            ? "Force Open"

                            : (o.type ?? "Unknown")
                );

            // ==============================================
            // OVERRIDE SCHEDULE
            // ==============================================

            const scheduleRow =
                document.createElement("div");

            scheduleRow.textContent =
                "Schedule: " + scheduleText;

            // Display all three rows.

            current.replaceChildren(
                statusRow,
                typeRow,
                scheduleRow
            );

            current.style.whiteSpace = "normal";

            if (!this.supportedOverride(o)) {

                const p =
                    document.createElement("p");

                p.className = "note";

                p.textContent =
                    "This override uses an unsupported type or " +
                    "recurrence. Manage it in Control Hub.";

                details.append(p);

                return;
            }

            // ==================================================
            // ENABLE OR DISABLE
            // ==================================================

            details.insertAdjacentHTML(
                "beforeend",
                `

                    <div class="field">

                        <h3>Override status</h3>

                        <label class="radio">

                            <input
                                type="radio"
                                name="enabled"
                                value="yes"
                            >

                            Enable

                        </label>

                        <label class="radio">

                            <input
                                type="radio"
                                name="enabled"
                                value="no"
                            >

                            Disable

                        </label>

                    </div>

                `
            );

            this.bindRadio(

                "enabled",

                s.enabled ? "yes" : "no",

                async value => {

                    const enabled =
                        value === "yes";

                    if (

                        !enabled &&

                        this.records.some(
                            r =>
                                r.value !==
                                r.original.defaultValue
                        ) &&

                        !this.discardOK()
                    ) {

                        this.renderContent();

                        return;
                    }

                    s.enabled = enabled;

                    this.reviewed = false;
                    this.records = [];
                    this.messagesLoaded = false;

                    if (enabled && !o.workingHours) {
                        s.mode = "today";
                    }

                    if (this.needsMessages()) {

                        await this.run(async () => {

                            await this.loadMessages(
                                this.overrideGroup()
                            );

                            this.setStatus("");
                        });

                    } else {

                        this.setStatus("");

                        this.renderContent();
                    }
                }
            );

            // If disabled, do not show any other fields.

            if (!s.enabled) {
                return;
            }

            if (!this.overrideGroup()) {

                const p =
                    document.createElement("p");

                p.className = "note";

                p.textContent =
                    "No prompt group is configured for this " +
                    "override. Enable it in Control Hub or " +
                    "configure its mapping.";

                details.append(p);

                return;
            }

            // ==================================================
            // OVERRIDE TYPE AND ACTIVATION METHOD
            // ==================================================

                        details.insertAdjacentHTML("beforeend", `

                <div class="field">

                    <label for="type">Override type</label>

                    <select id="type">

                        <option value="NON_WORKING_HOURS">
                            Force Closed
                        </option>

                        <option value="WORKING_HOURS">
                            Force Open
                        </option>

                    </select>

                </div>

                <div class="field">

                    <h3>Activation</h3>

                    <label class="radio">
                        <input type="radio" name="mode" value="today">
                        Activate immediately until the end of the day
                    </label>

                    <label class="radio">
                        <input type="radio" name="mode" value="endtime">
                        Activate immediately with an end time
                    </label>

                    <label class="radio">
                        <input type="radio" name="mode" value="manual">
                        Schedule activation manually
                    </label>

                    <label class="radio">
                        <input type="radio" name="mode" value="messages">
                        Do not activate; update messages only.
                    </label>

                    <p class="note" id="zone"></p>

                    <div id="schedule-fields"></div>

                </div>

            `);

            this.el("zone").textContent =
                "Time zone: " + this.overrideCollection.timezone;

            this.el("zone").hidden =
                this.messagesOnly();

            this.el("type").value = s.type;

            this.el("type").addEventListener("change", e => {

                if (this.messagesOnly()) {

                    e.target.value = s.type;

                    return;
                }

                if (
                    this.records.some(
                        r => r.value !== r.original.defaultValue
                    ) &&
                    !this.discardOK()
                ) {

                    e.target.value = s.type;

                    return;
                }

                s.type = e.target.value;

                this.reviewed = false;
                this.records = [];
                this.messagesLoaded = false;

                if (this.needsMessages()) {

                    this.run(async () => {

                        await this.loadMessages(
                            this.overrideGroup()
                        );

                        this.setStatus("");
                    });

                } else {

                    this.setStatus("");
                    this.renderContent();
                }
            });

            // ==============================================
            // ACTIVATION MODE
            // ==============================================

            this.bindRadio("mode", s.mode, async value => {

                if (this.busy || value === s.mode) {
                    return;
                }

                const willNeedMessages =

                    value === "messages" ||

                    s.type === FORCE_CLOSED;

                // Protect unsaved messages when switching
                // to an activation mode that does not use them.

                if (

                    !willNeedMessages &&

                    this.records.some(
                        r => r.value !== r.original.defaultValue
                    ) &&

                    !this.discardOK()

                ) {

                    this.renderContent();

                    return;
                }

                const wasMessagesOnly =
                    this.messagesOnly();

                s.mode = value;

                if (
                    wasMessagesOnly ||
                    this.messagesOnly()
                ) {
                    this.reviewed = false;
                }

                if (
                    value === "manual" &&
                    !o.workingHours
                ) {

                    const minute = localMinute(
                        new Date(),
                        this.overrideCollection.timezone
                    );

                    s.start = minute;

                    s.end =
                        minute.slice(0, 10) + "T23:59";
                }

                if (
                    this.needsMessages() &&
                    !this.messagesLoaded
                ) {

                    await this.run(async () => {

                        await this.loadMessages(
                            this.overrideGroup()
                        );

                        this.setStatus("");
                    });

                } else {

                    if (!this.needsMessages()) {

                        this.records = [];
                        this.messagesLoaded = false;
                        this.reviewed = false;
                    }

                    this.setStatus("");
                    this.renderContent();
                }
            });

            // ==============================================
            // CONDITIONAL SCHEDULE FIELDS
            // ==============================================

            const fields =
                this.el("schedule-fields");

            if (this.messagesOnly()) {

                fields.innerHTML = `

                    <p class="note">

                        Only the global variable messages will be saved.
                        The existing override status, type and schedule
                        will not be changed.

                    </p>

                `;

            } else if (s.mode === "endtime") {

                fields.innerHTML = `

                    <label for="endTime">
                        End time today
                    </label>

                    <input type="time" id="endTime">

                `;

                this.bindValue(
                    "endTime",
                    s,
                    "endTime"
                );

            } else if (s.mode === "manual") {

                fields.innerHTML = `

                    <div class="grid">

                        <div>

                            <label for="start">
                                Start date and time
                            </label>

                            <input
                                type="datetime-local"
                                id="start"
                            >

                        </div>

                        <div>

                            <label for="end">
                                End date and time
                            </label>

                            <input
                                type="datetime-local"
                                id="end"
                            >

                        </div>

                    </div>

                `;

                this.bindValue("start", s, "start");

                this.bindValue("end", s, "end");

            } else {

                fields.innerHTML = `

                    <p class="note">

                        Start times are calculated at submission;
                        the override ends at 11:59 PM today.

                    </p>

                `;
            }

            // ==============================================
            // OTHER ENABLED OVERRIDES
            // ==============================================

            if (!this.messagesOnly()) {

                const others =
                    this.overrideCollection.overrides.filter(

                        x =>

                            x.name !== this.selected &&

                            x.workingHours === true
                    );

                if (others.length) {

                    const p =
                        document.createElement("p");

                    p.className = "note";

                    p.textContent =

                        "Other enabled overrides: " +

                        others.map(
                            x => x.name
                        ).join(", ") +

                        ". Check for schedule overlaps; routing " +
                        "precedence is determined by Webex.";

                    details.append(p);
                }
            }

            // ==============================================
            // OVERRIDE MESSAGES
            // ==============================================

            if (this.needsMessages()) {

                if (this.messagesOnly()) {

                    details.insertAdjacentHTML("beforeend", `

                        <section class="panel">

                            <h2>Override Messages</h2>

                            <p class="note">

                                Messages are stored immediately
                                and may be used by live calls.

                            </p>

                            <div id="messages"></div>

                        </section>

                    `);

                    this.renderMessages();

                } else {

                    // Actual Force Closed activation
                    // still requires message review.

                    details.insertAdjacentHTML("beforeend", `

                        <section class="panel">

                            <h2>Override Messages</h2>

                            <p class="note">

                                Review all three languages before enabling
                                Force Closed. Message changes are stored
                                immediately, even for a future activation.

                            </p>

                            <div id="messages"></div>

                            <label class="radio review">

                                <input
                                    id="reviewed"
                                    type="checkbox"
                                >

                                I have reviewed the English, Spanish
                                and Korean messages.

                            </label>

                        </section>

                    `);

                    this.renderMessages();

                    this.el("reviewed").checked =
                        this.reviewed;

                    this.el("reviewed").addEventListener(
                        "change",
                        e => {

                            this.reviewed = e.target.checked;

                            this.sync();
                        }
                    );
                }
            }
        }

        // ==================================================
        // FORM CONTROL HELPERS
        // ==================================================

        bindRadio(name, value, callback) {

            this.shadowRoot
                .querySelectorAll(
                    'input[name="' + name + '"]'
                )
                .forEach(input => {

                    input.checked =
                        input.value === value;

                    input.addEventListener(

                        "change",

                        () => {

                            if (input.checked) {
                                callback(input.value);
                            }
                        }
                    );
                });
        }

        bindValue(id, object, key) {

            const input = this.el(id);

            input.value = object[key] || "";

            input.addEventListener(
                "input",
                () => {

                    object[key] = input.value;

                    this.setStatus("");

                    this.sync();
                }
            );
        }

        // ==================================================
        // SYNCHRONIZE BUTTON AND CONTROL STATES
        // ==================================================

                sync() {

            if (!this.el("save")) {
                return;
            }

            const override =
                this.tab === "overrides";

            const only =
                this.messagesOnly();

            this.shadowRoot
                .querySelectorAll(
                    "button,select,textarea,input"
                )
                .forEach(el => {
                    el.disabled = this.busy;
                });

            let ready =
                !this.busy &&
                !this.blocked;

            if (override) {

                const supported =
                    this.supportedOverride(
                        this.currentOverride()
                    );

                ready = ready && supported;

                if (ready && this.schedule.enabled) {

                    ready = !!this.overrideGroup();
                }

                if (only) {

                    // Saving messages only requires a changed
                    // message, not an activation schedule or review.

                    ready =

                        ready &&

                        this.messagesLoaded &&

                        this.records.some(

                            r => r.value !==
                                r.original.defaultValue
                        );

                } else if (
                    ready &&
                    this.needsMessages()
                ) {

                    ready =

                        this.messagesLoaded &&

                        this.reviewed;
                }

                if (this.el("type")) {

                    this.el("type").disabled =

                        this.busy ||

                        only;
                }

                if (this.el("reviewed")) {

                    this.el("reviewed").disabled =

                        this.busy ||

                        !this.messagesLoaded;
                }

                this.el("save").hidden =
                    !this.selected;

                this.el("save").textContent =

                    this.busy

                        ? "Working..."

                        : only

                            ? "Save Messages"

                            : "Save Override";

            } else {

                this.el("save").hidden = false;

                ready =

                    ready &&

                    this.messagesLoaded &&

                    this.dirty();

                this.el("save").textContent =

                    this.busy

                        ? "Working..."

                        : "Save Messages";
            }

            if (this.el("override")) {

                this.el("override").disabled =

                    this.busy ||

                    !this.overrideCollection;
            }

            if (this.el("closure")) {

                this.el("closure").disabled =

                    this.busy ||

                    !this.closureGroups().length;
            }

            this.el("save").disabled = !ready;

            this.el("refresh").disabled = this.busy;
        }

    // ==================================================
    // REGISTER CUSTOM WEB COMPONENT
    // ==================================================

    if (!customElements.get("prompt-management")) {

        customElements.define(

            "prompt-management",

            PromptManagement
        );

        log("Component registered");
    }

})();
