
class EmergencyOverride extends HTMLElement {

    static get observedAttributes() {
        return ["dark-mode"];
    }

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this.isSubmitting = false;
        this.isLoading = false;
        this.loaded = false;
        this.initialized = false;

        this.variables = {};
        this.languages = ["EN", "SP", "KR"];
        this.maxLength = 256;

        this.variableNames = {
            EN: "gStr_OverrideMessage_ENG",
            SP: "gStr_OverrideMessage_SPN",
            KR: "gStr_OverrideMessage_KOR"
        };

        this.languageLabels = {
            EN: "English",
            SP: "Spanish",
            KR: "Korean"
        };

        this.languageCodes = {
            EN: "en",
            SP: "es",
            KR: "ko"
        };
    }

    // ==================================================
    // COMPONENT INITIALIZATION
    // ==================================================

    connectedCallback() {
        if (!this.initialized) {
            this.render();
            this.initialized = true;
        }

        this.updateTheme();

        console.log("[Emergency Override] Initialized");

        this.loadMessages();
        this.loadSchedules();
    }

    attributeChangedCallback(name, oldValue, newValue) {
        if (name === "dark-mode") {
            this.updateTheme();
        }
    }

    // ==================================================
    // THEME
    // ==================================================

    updateTheme() {
        const darkMode =
            this.getAttribute("dark-mode") === "true";

        this.style.setProperty(
            "--widget-background",
            darkMode ? "#242424" : "#ffffff"
        );

        this.style.setProperty(
            "--widget-text",
            darkMode ? "#ffffff" : "#242424"
        );

        this.style.setProperty(
            "--widget-border",
            darkMode ? "#777777" : "#cccccc"
        );

        this.style.setProperty(
            "--widget-secondary",
            darkMode ? "#353535" : "#f5f6f8"
        );

        this.style.setProperty(
            "--widget-success",
            darkMode ? "#70d890" : "#16833B"
        );

        this.style.setProperty(
            "--widget-error",
            darkMode ? "#ff9999" : "#D93636"
        );
    }

    // ==================================================
    // LANGUAGE FIELD RENDERING
    // ==================================================

    renderLanguageField(language) {
        return `
            <div class="field">
                <label for="message${language}">
                    ${this.languageLabels[language]}
                </label>

                <textarea
                    id="message${language}"
                    lang="${this.languageCodes[language]}"
                    maxlength="${this.maxLength}"
                    placeholder="Enter ${this.languageLabels[language]} override message..."
                    aria-describedby="counter${language} status${language}"
                    disabled
                ></textarea>

                <div class="field-details">
                    <span class="variable-name">
                        ${this.variableNames[language]}
                    </span>

                    <span
                        id="counter${language}"
                        class="counter"
                    >
                        0 / ${this.maxLength}
                    </span>
                </div>

                <div
                    id="status${language}"
                    class="status"
                    role="status"
                ></div>
            </div>
        `;
    }

    // ==================================================
    // PAGE RENDERING
    // ==================================================

    render() {
        this.shadowRoot.innerHTML = `
            <style>

                :host {
                    display: block;
                    width: 100%;
                    height: 100%;
                    overflow: auto;
                    font-family: Arial, sans-serif;
                    color: var(--widget-text);
                    background: var(--widget-background);
                }

                .page {
                    box-sizing: border-box;
                    width: 100%;
                    min-height: 100%;
                    padding: 32px;
                    background: var(--widget-secondary);
                }

                .page-content {
                    max-width: 900px;
                    margin: 0 auto;
                }

                h1 {
                    font-size: 26px;
                    font-weight: 600;
                    margin: 0 0 10px 0;
                }

                .description {
                    font-size: 14px;
                    line-height: 1.5;
                    margin-bottom: 24px;
                }

                .panel {
                    padding: 24px;
                    background: var(--widget-background);
                    border: 1px solid var(--widget-border);
                    border-radius: 12px;
                }

                .field {
                    margin-bottom: 24px;
                }

                label {
                    display: block;
                    font-size: 15px;
                    font-weight: 600;
                    margin-bottom: 8px;
                }

                textarea {
                    display: block;
                    width: 100%;
                    min-height: 110px;
                    box-sizing: border-box;
                    padding: 12px;
                    border: 1px solid var(--widget-border);
                    border-radius: 6px;
                    background: var(--widget-background);
                    color: var(--widget-text);
                    font-family: inherit;
                    font-size: 14px;
                    line-height: 1.5;
                    resize: vertical;
                }

                textarea:focus {
                    outline: 2px solid #0078D4;
                    outline-offset: 1px;
                }

                textarea:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                .field-details {
                    display: flex;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 6px;
                    margin-top: 6px;
                    font-size: 12px;
                }

                .variable-name {
                    opacity: 0.7;
                }

                .counter {
                    opacity: 0.8;
                    font-variant-numeric: tabular-nums;
                }

                .counter.limit {
                    color: var(--widget-error);
                    opacity: 1;
                    font-weight: 600;
                }

                .footer {
                    display: flex;
                    justify-content: flex-end;
                    flex-wrap: wrap;
                    gap: 12px;
                    padding-top: 20px;
                    border-top: 1px solid var(--widget-border);
                }

                button {
                    min-height: 36px;
                    padding: 8px 16px;
                    background: #0078D4;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    font-size: 14px;
                    cursor: pointer;
                    white-space: nowrap;
                }

                button:hover {
                    background: #005FA3;
                }

                button:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }

                .secondary-button {
                    background: var(--widget-secondary);
                    color: var(--widget-text);
                    border: 1px solid var(--widget-border);
                }

                .secondary-button:hover {
                    background: var(--widget-secondary);
                    opacity: 0.8;
                }

                .status {
                    font-size: 13px;
                    line-height: 1.5;
                    margin-top: 6px;
                    overflow-wrap: anywhere;
                }

                .success {
                    color: var(--widget-success);
                }

                .error {
                    color: var(--widget-error);
                }

                .info {
                    color: var(--widget-text);
                }

                .overall-status {
                    padding: 12px;
                    margin-bottom: 20px;
                    border-radius: 6px;
                    background: var(--widget-secondary);
                }

                .overall-status:empty {
                    display: none;
                }

                [hidden] {
                    display: none !important;
                }

                /* Override Configuration */

                .schedule-panel {
                    margin-bottom: 28px;
                }

                .schedule-panel label {
                    display: block;
                    margin-bottom: 6px;
                    font-weight: 600;
                }

                .schedule-panel select,
                .schedule-panel input:not([type=radio]) {
                    box-sizing: border-box;
                    width: 100%;
                    padding: 10px;
                    border: 1px solid var(--widget-border);
                    border-radius: 6px;
                    background: var(--widget-background);
                    color: var(--widget-text);
                    font: inherit;
                }

                .schedule-panel fieldset {
                    border: 0;
                    padding: 0;
                    margin: 16px 0;
                }

                .schedule-panel legend {
                    font-weight: 600;
                    margin-bottom: 8px;
                }

                .schedule-panel fieldset label {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    margin-right: 20px;
                    font-weight: normal;
                }

                .schedule-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 16px;
                    margin-bottom: 12px;
                }

                .schedule-current {
                    background: var(--widget-secondary);
                    padding: 12px;
                    border-radius: 6px;
                    margin-top: 16px;
                }

                @media (max-width: 600px) {
                    .page {
                        padding: 16px;
                    }

                    .panel {
                        padding: 16px;
                    }

                    h1 {
                        font-size: 22px;
                    }

                    .schedule-grid {
                        grid-template-columns: 1fr;
                    }
                }

            </style>

            <main class="page">
                <div class="page-content">

                    <h1>Emergency Override Management</h1>

                    <!-- OVERRIDE CONFIGURATION SECTION -->

                    <section class="panel schedule-panel">

                        <h2>Override Configuration</h2>

                        <p id="scheduleName"></p>

                        <label for="scheduleSelect">
                            Override Name
                        </label>

                        <select id="scheduleSelect" disabled>
                            <option value="">
                                Select an override to manage...
                            </option>
                        </select>

                        <div id="scheduleDetails" hidden>

                            <div class="schedule-current">
                                Current Status:
                                <strong id="scheduleCurrent"></strong>
                            </div>

                            <fieldset>
                                <legend>Override Status</legend>

                                <label>
                                    <input
                                        type="radio"
                                        name="scheduleEnabled"
                                        value="true"
                                    >
                                    Enable
                                </label>

                                <label>
                                    <input
                                        type="radio"
                                        name="scheduleEnabled"
                                        value="false"
                                    >
                                    Disable
                                </label>
                            </fieldset>

                            <div id="scheduleFields" hidden>

                                <fieldset>
                                    <legend>Override Type</legend>

                                    <label>
                                        <input
                                            type="radio"
                                            name="scheduleType"
                                            value="NON_WORKING_HOURS"
                                        >
                                        Force Closed
                                    </label>

                                    <label>
                                        <input
                                            type="radio"
                                            name="scheduleType"
                                            value="WORKING_HOURS"
                                        >
                                        Force Open
                                    </label>
                                </fieldset>

                                <h3>Override Schedule</h3>

                                <div class="schedule-grid">

                                    <div>
                                        <label for="scheduleStartDate">
                                            Start Date
                                        </label>
                                        <input
                                            id="scheduleStartDate"
                                            type="date"
                                        >
                                    </div>

                                    <div>
                                        <label for="scheduleStartTime">
                                            Start Time
                                        </label>
                                        <input
                                            id="scheduleStartTime"
                                            type="time"
                                        >
                                    </div>

                                    <div>
                                        <label for="scheduleEndDate">
                                            End Date
                                        </label>
                                        <input
                                            id="scheduleEndDate"
                                            type="date"
                                        >
                                    </div>

                                    <div>
                                        <label for="scheduleEndTime">
                                            End Time
                                        </label>
                                        <input
                                            id="scheduleEndTime"
                                            type="time"
                                        >
                                    </div>

                                </div>

                                <p id="scheduleZone"></p>

                            </div>

                        </div>

                        <div
                            id="scheduleStatus"
                            class="status overall-status"
                            role="status"
                            aria-live="polite"
                        ></div>

                        <div class="footer">

                            <button
                                id="scheduleRefresh"
                                class="secondary-button"
                            >
                                Refresh
                            </button>

                            <button
                                id="scheduleSave"
                                hidden
                                disabled
                            >
                                Update Override Configuration
                            </button>

                        </div>

                    </section>

                    <!-- EMERGENCY OVERRIDE MESSAGES SECTION -->

                    <h1>Emergency Override Messages</h1>

                    <div class="description">
                        Manage the multilingual emergency
                        announcements used by the voice flow.
                        Each message may contain a maximum
                        of ${this.maxLength} characters.
                    </div>

                    <div class="panel">

                        ${this.languages.map(
                            language =>
                                this.renderLanguageField(language)
                        ).join("")}

                        <div
                            id="overallStatus"
                            class="status overall-status"
                            role="status"
                            aria-live="polite"
                        ></div>

                        <div class="footer">

                            <button
                                id="refreshMessages"
                                class="secondary-button"
                            >
                                Refresh
                            </button>

                            <button
                                id="submitOverride"
                                disabled
                            >
                                Update Override Messages
                            </button>

                        </div>

                    </div>

                </div>
            </main>
        `;

        this.bindSchedules();

        // Monitor changes to each message.

        for (const language of this.languages) {
            this.shadowRoot
                .getElementById(`message${language}`)
                .addEventListener("input", () => {
                    this.updateCounter(language);
                    this.setStatus(language, "");
                    this.setOverallStatus("");
                });
        }

        // Refresh messages.

        this.shadowRoot
            .getElementById("refreshMessages")
            .addEventListener("click", () => {

                if (this.isLoading || this.isSubmitting) {
                    return;
                }

                if (
                    this.hasUnsavedChanges() &&
                    !window.confirm(
                        "Reload current messages? " +
                        "Unsaved edits will be discarded."
                    )
                ) {
                    return;
                }

                this.loadMessages();
            });

        // Submit messages.

        this.shadowRoot
            .getElementById("submitOverride")
            .addEventListener("click", () => {
                this.updateMessages();
            });
    }

    // ==================================================
    // GLOBAL VARIABLE CONFIGURATION
    // ==================================================

    getConfiguration() {
        const accessToken =
            this.getAttribute("access-token");

        const orgId =
            this.getAttribute("org-id");

        // Hardcoded for US1 deployments.

        const dataCenter = "us1";

        // Dynamic alternative for future use.
        //
        // const dataCenter =
        //     (this.getAttribute("data-center") || "")
        //         .trim()
        //         .toLowerCase()
        //         .replace(/^prod/, "");

        const variableIds = {
            EN: this.getAttribute("variable-id-en"),
            SP: this.getAttribute("variable-id-sp"),
            KR: this.getAttribute("variable-id-kr")
        };

        const values = [
            accessToken,
            orgId,
            dataCenter,
            ...Object.values(variableIds)
        ];

        if (
            values.some(value =>
                !value ||
                !value.trim() ||
                value.startsWith("$STORE")
            )
        ) {
            throw new Error(
                "Widget configuration incomplete."
            );
        }

        if (new Set(Object.values(variableIds)).size !== 3) {
            throw new Error(
                "Each language must have a unique variable ID."
            );
        }

        if (!/^[a-z]{2}\d{1,2}$/.test(dataCenter)) {
            throw new Error(
                "Invalid data center configuration."
            );
        }

        return {
            accessToken,
            orgId,
            dataCenter,
            variableIds
        };
    }

    getExpectedName(language) {
        return this.variableNames[language];
    }

    getVariableUrl(config, language) {
        return (
            `https://api.wxcc-${config.dataCenter}.cisco.com` +
            `/organization/${encodeURIComponent(config.orgId)}` +
            `/cad-variable/` +
            encodeURIComponent(config.variableIds[language])
        );
    }

    getHeaders(accessToken) {
        return {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            "Accept": "application/json"
        };
    }

    // ==================================================
    // ERROR HANDLING
    // ==================================================

    getApiError(status) {
        switch (status) {
            case 400:
                return "Invalid request (400).";
            case 401:
                return "Authentication failed (401).";
            case 403:
                return "Permission denied (403).";
            case 404:
                return "Global variable not found (404).";
            case 409:
                return "Configuration conflict (409).";
            case 412:
                return "Configuration has changed (412).";
            case 429:
                return "Too many requests (429).";
            case 500:
                return "Internal server error (500).";
            case 503:
                return "Service unavailable (503).";
            default:
                return `API error (${status}).`;
        }
    }

    // ==================================================
    // MESSAGE STATUS AND UI FUNCTIONS
    // ==================================================

    setStatus(language, message, type = "info") {
        const status =
            this.shadowRoot.getElementById(
                `status${language}`
            );

        status.textContent = message;
        status.className = "status " + type;
    }

    setOverallStatus(message, type = "info") {
        const status =
            this.shadowRoot.getElementById(
                "overallStatus"
            );

        status.textContent = message;
        status.className =
            "status overall-status " + type;
    }

    updateCounter(language) {
        const input =
            this.shadowRoot.getElementById(
                `message${language}`
            );

        const counter =
            this.shadowRoot.getElementById(
                `counter${language}`
            );

        const length = input.value.length;

        counter.textContent =
            `${length} / ${this.maxLength}`;

        counter.classList.toggle(
            "limit",
            length >= this.maxLength
        );
    }

    setBusy(busy) {
        const root = this.shadowRoot;

        root.getElementById(
            "submitOverride"
        ).disabled = busy || !this.loaded;

        root.getElementById(
            "refreshMessages"
        ).disabled = busy;

        for (const language of this.languages) {
            root.getElementById(
                `message${language}`
            ).disabled = busy || !this.loaded;
        }
    }

    hasUnsavedChanges() {
        return this.languages.some(language => {

            const variable = this.variables[language];

            if (!variable) {
                return false;
            }

            const currentValue =
                this.shadowRoot.getElementById(
                    `message${language}`
                ).value;

            return (
                currentValue !==
                (variable.defaultValue ?? "")
            );
        });
    }

    // ==================================================
    // GET GLOBAL VARIABLE
    // ==================================================

    async getVariable(config, language) {
        const url =
            this.getVariableUrl(config, language);

        console.log(
            `[Emergency Override] GET ${language}`
        );

        const response = await fetch(url, {
            method: "GET",
            redirect: "error",
            cache: "no-store",
            headers: this.getHeaders(config.accessToken)
        });

        console.log(
            `[Emergency Override] GET ${language}:`,
            response.status
        );

        if (!response.ok) {
            throw new Error(
                this.getApiError(response.status)
            );
        }

        const variable = await response.json();

        if (
            !variable ||
            typeof variable !== "object" ||
            Array.isArray(variable)
        ) {
            throw new Error(
                "Unexpected global variable response."
            );
        }

        // Diagnostic logging.
        // Do not log access tokens or message content.

        console.log(
            `[Emergency Override] Validation ${language}`,
            {
                expectedName: this.getExpectedName(language),
                actualName: variable.name,
                expectedId: config.variableIds[language],
                actualId: variable.id,
                expectedOrgId: config.orgId,
                actualOrgId: variable.organizationId,
                variableType: variable.variableType,
                version: variable.version,
                responseKeys: Object.keys(variable)
            }
        );

        if (variable.name !== this.getExpectedName(language)) {
            throw new Error(
                "Variable name mismatch. " +
                `Expected: ${this.getExpectedName(language)}. ` +
                `Received: ${variable.name}`
            );
        }

        if (variable.id !== config.variableIds[language]) {
            throw new Error(
                "Global variable ID mismatch."
            );
        }

        // Validate organization ID only if returned.

        if (
            typeof variable.organizationId === "string" &&
            variable.organizationId.trim() !== ""
        ) {
            if (variable.organizationId !== config.orgId) {
                throw new Error(
                    "Organization ID mismatch."
                );
            }
        } else {
            console.log(
                `[Emergency Override] ${language}: ` +
                "Organization ID not returned by API. " +
                "Skipping response organization ID validation."
            );
        }

        // Case-insensitive variable type validation.

        if (
            String(variable.variableType).toUpperCase()
            !== "STRING"
        ) {
            throw new Error(
                "Expected a STRING global variable. " +
                `Received: ${variable.variableType}`
            );
        }

        if (
            !Object.prototype.hasOwnProperty.call(
                variable,
                "defaultValue"
            )
        ) {
            throw new Error(
                "Global variable defaultValue missing."
            );
        }

        if (
            variable.defaultValue !== null &&
            typeof variable.defaultValue !== "string"
        ) {
            throw new Error(
                "Unexpected global variable value type."
            );
        }

        console.log(
            `[Emergency Override] Validation ${language}: PASSED`
        );

        console.log(
            `[Emergency Override] Response keys ${language}:`,
            Object.keys(variable).join(", ")
        );

        return variable;
    }

    // ==================================================
    // LOAD CURRENT OVERRIDE MESSAGES
    // ==================================================

    async loadMessages() {

        if (this.isLoading || this.isSubmitting) {
            return;
        }

        this.isLoading = true;
        this.loaded = false;
        this.variables = {};

        this.setBusy(true);

        this.shadowRoot.getElementById(
            "refreshMessages"
        ).textContent = "Loading...";

        this.setOverallStatus(
            "Retrieving current override messages..."
        );

        for (const language of this.languages) {
            this.setStatus(language, "");

            this.shadowRoot.getElementById(
                `message${language}`
            ).value = "";

            this.updateCounter(language);
        }

        try {
            const config = this.getConfiguration();

            const results = await Promise.allSettled(
                this.languages.map(language =>
                    this.getVariable(config, language)
                )
            );

            let successful = 0;

            results.forEach((result, index) => {

                const language = this.languages[index];

                if (result.status === "fulfilled") {

                    const variable = result.value;

                    this.variables[language] = variable;

                    this.shadowRoot.getElementById(
                        `message${language}`
                    ).value = variable.defaultValue ?? "";

                    this.updateCounter(language);

                    this.setStatus(
                        language,
                        "Current message loaded.",
                        "success"
                    );

                    successful++;

                } else {

                    this.setStatus(
                        language,
                        result.reason.message ||
                            "Unable to retrieve message.",
                        "error"
                    );
                }
            });

            this.loaded =
                successful === this.languages.length;

            if (this.loaded) {
                this.setOverallStatus(
                    "All current messages loaded.",
                    "success"
                );
            } else {
                this.setOverallStatus(
                    "Unable to load all three messages. " +
                    "Refresh before attempting an update.",
                    "error"
                );
            }

        } catch (error) {

            console.error(
                "[Emergency Override]",
                error.message
            );

            this.setOverallStatus(
                error.message ||
                    "Unable to retrieve override messages.",
                "error"
            );

        } finally {

            this.isLoading = false;

            this.shadowRoot.getElementById(
                "refreshMessages"
            ).textContent = "Refresh";

            this.setBusy(false);
        }
    }

    // ==================================================
    // BUILD GLOBAL VARIABLE PUT PAYLOAD
    // ==================================================

    buildPayload(config, variable, message) {

        // Preserve existing global variable configuration.
        // Only modify defaultValue.

        return {
            organizationId: config.orgId,
            id: variable.id,
            name: variable.name,
            active: variable.active,
            agentEditable: variable.agentEditable,
            variableType: variable.variableType,
            defaultValue: message,
            reportable: variable.reportable,
            agentViewable: variable.agentViewable,
            sensitive: variable.sensitive
        };
    }

    // ==================================================
    // PUT GLOBAL VARIABLE
    // ==================================================

    async putVariable(
        config,
        language,
        variable,
        message
    ) {

        const url =
            this.getVariableUrl(config, language);

        const payload =
            this.buildPayload(config, variable, message);

        console.log(
            `[Emergency Override] PUT ${language}`
        );

        console.log(
            `[Emergency Override] PUT payload ${language}`,
            {
                name: payload.name,
                variableType: payload.variableType,
                version: payload.version,
                messageLength: message.length,
                payloadKeys: Object.keys(payload)
            }
        );

        const response = await fetch(url, {
            method: "PUT",
            redirect: "error",
            headers: this.getHeaders(config.accessToken),
            body: JSON.stringify(payload)
        });

        console.log(
            `[Emergency Override] PUT ${language}:`,
            response.status
        );

        if (!response.ok) {

            let errorCode;

            try {
                const errorBody = await response.json();

                const candidate =
                    errorBody?.errorCode ??
                    errorBody?.code;

                if (
                    typeof candidate === "number" ||
                    (
                        typeof candidate === "string" &&
                        /^[A-Za-z0-9_.-]{1,80}$/.test(candidate)
                    )
                ) {
                    errorCode = candidate;
                }

            } catch (error) {
                // Response may not contain JSON.
            }

            console.error(
                `[Emergency Override] PUT ${language} failed`,
                {
                    status: response.status,
                    errorCode: errorCode
                }
            );

            throw new Error(
                this.getApiError(response.status) +
                (
                    errorCode !== undefined
                        ? ` Error code: ${errorCode}`
                        : ""
                )
            );
        }

        // Retrieve the variable again to verify the update.

        let verified;

        try {
            verified = await this.getVariable(
                config,
                language
            );
        } catch (error) {
            throw new Error(
                "Update accepted, but verification failed: " +
                error.message
            );
        }

        if (verified.defaultValue !== message) {
            throw new Error(
                "Update submitted, but stored value " +
                "could not be verified."
            );
        }

        console.log(
            `[Emergency Override] PUT ${language}: VERIFIED`
        );

        return verified;
    }

    // ==================================================
    // GLOBAL VARIABLE CONFIGURATION CHANGE DETECTION
    // ==================================================

    hasConfigurationChanged(original, current) {

        if (!original || !current) {
            return true;
        }

        if (
            original.lastUpdatedTime !==
            current.lastUpdatedTime
        ) {
            return true;
        }

        const properties = [
            "id",
            "name",
            "active",
            "agentEditable",
            "variableType",
            "defaultValue",
            "reportable",
            "agentViewable",
            "sensitive"
        ];

        return properties.some(
            property =>
                original[property] !== current[property]
        );
    }

    // ==================================================
    // UPDATE OVERRIDE MESSAGES
    // ==================================================

    async updateMessages() {

        if (
            this.isSubmitting ||
            this.isLoading ||
            !this.loaded
        ) {
            return;
        }

        const messages = {};

        for (const language of this.languages) {
            messages[language] =
                this.shadowRoot.getElementById(
                    `message${language}`
                ).value;
        }

        // Require a non-blank message for every language.

        const blankMessages =
            this.languages.filter(language =>
                !messages[language].trim()
            );

        if (blankMessages.length > 0) {

            this.setOverallStatus(
                "Enter an override message for all " +
                "three languages. Missing: " +
                blankMessages.map(
                    language => this.languageLabels[language]
                ).join(", "),
                "error"
            );

            return;
        }

        // Validate maximum message length.

        const invalidLengths =
            this.languages.filter(language =>
                messages[language].length > this.maxLength
            );

        if (invalidLengths.length > 0) {

            this.setOverallStatus(
                "The following messages exceed " +
                `${this.maxLength} characters: ` +
                invalidLengths.map(
                    language => this.languageLabels[language]
                ).join(", "),
                "error"
            );

            return;
        }

        if (!this.hasUnsavedChanges()) {

            this.setOverallStatus(
                "No changes detected.",
                "info"
            );

            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to update the " +
            "emergency override messages?\n\n" +
            "These changes will update the associated " +
            "Webex Contact Center global variables."
        );

        if (!confirmed) {
            return;
        }

        this.isSubmitting = true;
        this.setBusy(true);

        const submitButton =
            this.shadowRoot.getElementById(
                "submitOverride"
            );

        submitButton.textContent = "Updating...";

        this.setOverallStatus(
            "Checking current configuration..."
        );

        for (const language of this.languages) {
            this.setStatus(language, "");
        }

        try {

            const config = this.getConfiguration();

            // Retrieve the latest configuration.

            const currentVariables = await Promise.all(
                this.languages.map(language =>
                    this.getVariable(config, language)
                )
            );

            // Detect changes made by another supervisor.

            const changed = this.languages.filter(
                (language, index) => {
                    return this.hasConfigurationChanged(
                        this.variables[language],
                        currentVariables[index]
                    );
                }
            );

            if (changed.length > 0) {

                this.loaded = false;

                throw new Error(
                    "Configuration changed since loading: " +
                    changed.map(
                        language => this.languageLabels[language]
                    ).join(", ") +
                    ". Refresh before updating."
                );
            }

            this.setOverallStatus(
                "Updating override messages..."
            );

            // Update only changed global variables.

            const results = await Promise.allSettled(
                this.languages.map(
                    async (language, index) => {

                        const variable =
                            currentVariables[index];

                        if (
                            variable.defaultValue ===
                            messages[language]
                        ) {
                            return {
                                variable,
                                unchanged: true
                            };
                        }

                        this.setStatus(
                            language,
                            "Updating message..."
                        );

                        const updated =
                            await this.putVariable(
                                config,
                                language,
                                variable,
                                messages[language]
                            );

                        return {
                            variable: updated,
                            unchanged: false
                        };
                    }
                )
            );

            let successful = 0;
            let updatedCount = 0;
            let unchangedCount = 0;

            results.forEach((result, index) => {

                const language = this.languages[index];

                if (result.status === "fulfilled") {

                    this.variables[language] =
                        result.value.variable;

                    if (result.value.unchanged) {

                        unchangedCount++;

                        this.setStatus(
                            language,
                            "Message unchanged.",
                            "success"
                        );

                    } else {

                        updatedCount++;

                        this.setStatus(
                            language,
                            "Message updated successfully.",
                            "success"
                        );
                    }

                    successful++;

                } else {

                    this.setStatus(
                        language,
                        result.reason.message ||
                            "Unable to update message.",
                        "error"
                    );
                }
            });

            if (successful === this.languages.length) {

                this.setOverallStatus(
                    "All three override messages are current. " +
                    `${updatedCount} updated, ` +
                    `${unchangedCount} unchanged.`,
                    "success"
                );

                console.log(
                    "[Emergency Override] Update completed:",
                    `${updatedCount} updated,`,
                    `${unchangedCount} unchanged`
                );

            } else {

                this.loaded = false;

                this.setOverallStatus(
                    `${successful} of 3 messages verified. ` +
                    "A partial update may have occurred. " +
                    "Refresh to check the stored values.",
                    "error"
                );

                console.warn(
                    "[Emergency Override] Partial update."
                );
            }

        } catch (error) {

            console.error(
                "[Emergency Override]",
                error.message
            );

            this.setOverallStatus(
                error.message ||
                    "Unable to update override messages.",
                "error"
            );

        } finally {

            this.isSubmitting = false;

            submitButton.textContent =
                "Update Override Messages";

            this.setBusy(false);
        }
    }

    // ==================================================
    // VERSION 9 - NATIVE BUSINESS HOURS OVERRIDES
    // ==================================================

    scheduleEl(id) {
        return this.shadowRoot.getElementById(id);
    }

    scheduleRadio(name) {
        return this.shadowRoot.querySelector(
            `input[name="${name}"]:checked`
        )?.value;
    }

    scheduleSetRadio(name, value) {
        this.shadowRoot.querySelectorAll(
            `input[name="${name}"]`
        ).forEach(el => {
            el.checked = el.value === value;
        });
    }

    scheduleStatus(message, error = false) {

        const el = this.scheduleEl("scheduleStatus");

        el.textContent = message;

        el.style.color = error
            ? "var(--widget-error)"
            : "var(--widget-text)";
    }

    // ==================================================
    // OVERRIDE CONFIGURATION EVENT LISTENERS
    // ==================================================

    bindSchedules() {

        this.scheduleBusy = false;
        this.scheduleConfig = null;
        this.scheduleSelected = "";

        // Override name selection.

        this.scheduleEl("scheduleSelect")
            .addEventListener("change", e => {

                if (
                    this.scheduleDirty() &&
                    !window.confirm(
                        "Discard unsaved override changes?"
                    )
                ) {
                    e.target.value = this.scheduleSelected;
                    return;
                }

                this.showSchedule(e.target.value);
                this.scheduleStatus("");
            });

        // Monitor status, type and schedule changes.

        this.scheduleEl("scheduleDetails")
            .addEventListener("input", () => {

                this.scheduleStatus("");
                this.syncSchedule();
            });

        // Refresh override configuration.

        this.scheduleEl("scheduleRefresh")
            .addEventListener("click", () => {

                if (
                    !this.scheduleDirty() ||
                    window.confirm(
                        "Discard unsaved override changes and refresh?"
                    )
                ) {
                    this.loadSchedules();
                }
            });

        // Save override configuration.

        this.scheduleEl("scheduleSave")
            .addEventListener("click", () => {
                this.saveSchedule();
            });
    }

    // ==================================================
    // OVERRIDES API CONNECTION
    // ==================================================

    scheduleConnection() {

        const token =
            this.getAttribute("access-token");

        const org =
            this.getAttribute("org-id");

        const id =
            this.getAttribute("override-id");

        if (
            [token, org, id].some(v =>
                !v ||
                !v.trim() ||
                v.startsWith("$STORE")
            )
        ) {
            throw new Error(
                "Override configuration attributes are incomplete."
            );
        }

        return {
            token,
            id,
            url:
                "https://api.wxcc-us1.cisco.com" +
                `/organization/${encodeURIComponent(org)}` +
                `/overrides/${encodeURIComponent(id)}`
        };
    }

    // ==================================================
    // GET OVERRIDE CONFIGURATION
    // ==================================================

    async fetchSchedule(conn) {

        const res = await fetch(conn.url, {
            method: "GET",
            headers: this.getHeaders(conn.token),
            cache: "no-store",
            redirect: "error"
        });

        console.log(
            "[Override Configuration] GET",
            res.status
        );

        if (!res.ok) {
            throw new Error(
                `Override GET failed (HTTP ${res.status}).`
            );
        }

        const data = await res.json();

        // Validate the response.

        if (
            !data ||
            data.id !== conn.id ||
            typeof data.name !== "string" ||
            typeof data.timezone !== "string" ||
            !Array.isArray(data.overrides)
        ) {
            throw new Error(
                "Unexpected override configuration response."
            );
        }

        // Override names must uniquely identify entries.

        const names = data.overrides.map(
            e => e?.name
        );

        if (
            names.some(n =>
                typeof n !== "string" ||
                !n.trim()
            ) ||
            new Set(names).size !== names.length
        ) {
            throw new Error(
                "Override names must be nonempty and unique."
            );
        }

        return data;
    }

    // ==================================================
    // POPULATE OVERRIDE DROPDOWN
    // ==================================================

    populateSchedules(data, selected = "") {

        this.scheduleConfig = data;

        this.scheduleEl(
            "scheduleName"
        ).textContent = data.name;

        this.scheduleEl(
            "scheduleZone"
        ).textContent = `Time zone: ${data.timezone}`;

        const select =
            this.scheduleEl("scheduleSelect");

        select.replaceChildren(
            new Option(
                "Select an override to manage...",
                ""
            )
        );

        // Populate the dropdown dynamically.

        data.overrides.forEach(e => {
            select.add(
                new Option(e.name, e.name)
            );
        });

        // Retain the selection after refreshing, if possible.

        select.value =
            data.overrides.some(e => e.name === selected)
                ? selected
                : "";

        this.showSchedule(select.value);
    }

    // ==================================================
    // LOAD OVERRIDE CONFIGURATION
    // ==================================================

    async loadSchedules() {

        if (this.scheduleBusy) {
            return;
        }

        const selected = this.scheduleSelected;

        this.scheduleBusy = true;

        this.syncSchedule();

        this.scheduleStatus(
            "Loading overrides..."
        );

        try {

            const data = await this.fetchSchedule(
                this.scheduleConnection()
            );

            this.populateSchedules(data, selected);

            this.scheduleStatus(
                data.overrides.length
                    ? ""
                    : "No override entries found."
            );

        } catch (e) {

            this.scheduleConfig = null;

            this.showSchedule("");

            this.scheduleStatus(
                e.message,
                true
            );

        } finally {

            this.scheduleBusy = false;

            this.syncSchedule();
        }
    }

    // ==================================================
    // RETRIEVE SELECTED OVERRIDE
    // ==================================================

    selectedSchedule() {

        return this.scheduleConfig?.overrides.find(
            e => e.name === this.scheduleSelected
        );
    }

    // ==================================================
    // DISPLAY SELECTED OVERRIDE
    // ==================================================

    showSchedule(name) {

        this.scheduleSelected = name;

        const e = this.selectedSchedule();

        // Hide all configuration fields until an override
        // is selected.

        this.scheduleEl(
            "scheduleDetails"
        ).hidden = !e;

        this.scheduleEl(
            "scheduleSave"
        ).hidden = !e;

        if (e) {

            // Display the current saved status.

            this.scheduleEl(
                "scheduleCurrent"
            ).textContent =
                e.workingHours === true
                    ? "Enabled"
                    : e.workingHours === false
                        ? "Disabled"
                        : "Unknown";

            // Prepopulate status and override type.

            this.scheduleSetRadio(
                "scheduleEnabled",
                String(e.workingHours)
            );

            this.scheduleSetRadio(
                "scheduleType",
                e.type
            );

            // Prepopulate start and end dates and times.

            for (const [prefix, value] of [
                ["Start", e.startDateTime],
                ["End", e.endDateTime]
            ]) {

                const [date, time] =
                    String(value ?? "").split("T");

                this.scheduleEl(
                    `schedule${prefix}Date`
                ).value = date || "";

                this.scheduleEl(
                    `schedule${prefix}Time`
                ).value = time || "";
            }
        }

        this.syncSchedule();
    }

    // ==================================================
    // BUILD SELECTED OVERRIDE DRAFT
    // ==================================================

    scheduleDraft() {

        const original = this.selectedSchedule();

        if (!original) {
            return null;
        }

        const enabled =
            this.scheduleRadio("scheduleEnabled");

        // When disabling an override, change only
        // workingHours. Preserve the existing schedule,
        // override type and frequency.

        if (enabled === "false") {

            return {
                ...original,
                workingHours: false
            };
        }

        if (enabled !== "true") {
            return null;
        }

        // When enabling an override, update the status,
        // override type and schedule.

        return {
            ...original,

            workingHours: true,

            type: this.scheduleRadio("scheduleType"),

            startDateTime:
                this.scheduleEl("scheduleStartDate").value +
                "T" +
                this.scheduleEl("scheduleStartTime").value,

            endDateTime:
                this.scheduleEl("scheduleEndDate").value +
                "T" +
                this.scheduleEl("scheduleEndTime").value
        };
    }

    // ==================================================
    // DETECT UNSAVED OVERRIDE CHANGES
    // ==================================================

    scheduleDirty() {

        const draft = this.scheduleDraft();

        return (
            !!draft &&
            !this.scheduleEqual(
                draft,
                this.selectedSchedule()
            )
        );
    }

    // ==================================================
    // COMPARE OVERRIDE CONFIGURATIONS
    // ==================================================

    scheduleEqual(a, b) {

        // Normalize object property ordering before
        // comparing configurations.

        const canonical = v =>
            Array.isArray(v)
                ? v.map(canonical)
                : v && typeof v === "object"
                    ? Object.fromEntries(
                        Object.keys(v)
                            .sort()
                            .map(k => [
                                k,
                                canonical(v[k])
                            ])
                    )
                    : v;

        return (
            JSON.stringify(canonical(a)) ===
            JSON.stringify(canonical(b))
        );
    }

    // ==================================================
    // VALIDATE SUPPORTED OVERRIDE CONFIGURATION
    // ==================================================

    scheduleEditable(e) {

        // Initially support only non-recurring overrides.
        // Recurring overrides require additional validation.

        return (
            !!e &&

            typeof e.workingHours === "boolean" &&

            e.frequency === "DontRepeat" &&

            [
                "WORKING_HOURS",
                "NON_WORKING_HOURS"
            ].includes(e.type) &&

            [
                e.startDateTime,
                e.endDateTime
            ].every(v =>
                typeof v === "string" &&
                /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)
            )
        );
    }

    // ==================================================
    // VALIDATE OVERRIDE DRAFT
    // ==================================================

    scheduleValid(draft) {

        if (
            !draft ||
            !this.scheduleEditable(
                this.selectedSchedule()
            )
        ) {
            return false;
        }

        // No schedule changes are required when disabling.

        if (!draft.workingHours) {
            return true;
        }

        // Validate type and date/time format.

        return (

            [
                "WORKING_HOURS",
                "NON_WORKING_HOURS"
            ].includes(draft.type) &&

            [
                draft.startDateTime,
                draft.endDateTime
            ].every(v =>
                /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/
                    .test(v)
            ) &&

            // End time must occur after start time.

            draft.startDateTime < draft.endDateTime &&

            // Validate native browser date/time inputs.

            [
                "StartDate",
                "StartTime",
                "EndDate",
                "EndTime"
            ].every(k =>
                this.scheduleEl(
                    "schedule" + k
                ).validity.valid
            )
        );
    }

    // ==================================================
    // SYNCHRONIZE OVERRIDE UI
    // ==================================================

    syncSchedule() {

        const e = this.selectedSchedule();

        const editable = this.scheduleEditable(e);

        // Show type and schedule only when Enable
        // is selected.

        this.scheduleEl(
            "scheduleFields"
        ).hidden =
            this.scheduleRadio("scheduleEnabled") !== "true";

        this.scheduleEl(
            "scheduleSelect"
        ).disabled =
            this.scheduleBusy ||
            !this.scheduleConfig;

        this.scheduleEl(
            "scheduleRefresh"
        ).disabled = this.scheduleBusy;

        this.shadowRoot.querySelectorAll(
            "#scheduleDetails input"
        ).forEach(el => {

            el.disabled =
                this.scheduleBusy ||
                !editable;
        });

        // Enable Update only when valid changes exist.

        this.scheduleEl(
            "scheduleSave"
        ).disabled =
            this.scheduleBusy ||
            !this.scheduleDirty() ||
            !this.scheduleValid(
                this.scheduleDraft()
            );

        if (
            e &&
            !editable &&
            !this.scheduleBusy
        ) {

            this.scheduleStatus(
                "This override uses an unsupported " +
                "configuration or recurrence. " +
                "Edit it in Control Hub.",
                true
            );
        }
    }

    // ==================================================
    // SAVE OVERRIDE CONFIGURATION
    // ==================================================

    async saveSchedule() {

        const draft = this.scheduleDraft();

        const original = this.scheduleConfig;

        const selected = this.scheduleSelected;

        if (
            this.scheduleBusy ||
            !this.scheduleDirty() ||
            !this.scheduleValid(draft)
        ) {
            return;
        }

        // Require confirmation before affecting routing.

        if (
            !window.confirm(
                `Update override "${selected}"? ` +
                "This may affect live call routing."
            )
        ) {
            return;
        }

        this.scheduleBusy = true;

        this.syncSchedule();

        this.scheduleStatus(
            "Updating override..."
        );

        let attempted = false;

        try {

            const conn =
                this.scheduleConnection();

            // Retrieve the latest configuration before
            // submitting changes.

            const fresh =
                await this.fetchSchedule(conn);

            // Detect concurrent modifications.

            if (
                !this.scheduleEqual(original, fresh)
            ) {
                throw new Error(
                    "Override configuration changed since loading. " +
                    "Refresh before updating."
                );
            }

            // Preserve the parent override configuration.
            // Preserve every unrelated override entry.
            // Modify only the selected override.

            const payload = {

                id: fresh.id,

                name: fresh.name,

                description: fresh.description,

                timezone: fresh.timezone,

                overrides: fresh.overrides.map(e =>
                    e.name === selected
                        ? draft
                        : e
                )
            };

            // Submit the updated configuration.

            attempted = true;

            const res = await fetch(conn.url, {
                method: "PUT",
                headers: this.getHeaders(conn.token),
                redirect: "error",
                body: JSON.stringify(payload)
            });

            console.log(
                "[Override Configuration] PUT",
                res.status
            );

            if (!res.ok) {

                throw new Error(
                    `Override PUT failed (HTTP ${res.status}).`
                );
            }

            // Retrieve the configuration again to verify
            // the selected override and unrelated entries.

            const verified =
                await this.fetchSchedule(conn);

            const actual = {
                id: verified.id,
                name: verified.name,
                description: verified.description,
                timezone: verified.timezone,
                overrides: verified.overrides
            };

            if (
                !this.scheduleEqual(payload, actual)
            ) {

                throw new Error(
                    "Saved configuration differs from " +
                    "the requested configuration."
                );
            }

            // Refresh the UI using verified API data.

            this.populateSchedules(
                verified,
                selected
            );

            this.scheduleStatus(
                "Override configuration updated successfully."
            );

        } catch (e) {

            // Require a fresh GET before attempting
            // another update.

            this.scheduleConfig = null;

            this.showSchedule("");

            this.scheduleStatus(
                (attempted ? "Update not verified. " : "") +
                e.message +
                " Refresh to retrieve current configuration.",
                true
            );

        } finally {

            this.scheduleBusy = false;

            this.syncSchedule();
        }
    }
}

// ======================================================
// REGISTER CUSTOM WEB COMPONENT
// ======================================================

if (!customElements.get("emergency-override")) {

    customElements.define(
        "emergency-override",
        EmergencyOverride
    );

    console.log(
        "[Emergency Override] Component registered"
    );
}
