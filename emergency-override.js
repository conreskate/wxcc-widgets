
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

                }

            </style>

            <main class="page">

                <div class="page-content">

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

        // Refresh button.

        this.shadowRoot
            .getElementById("refreshMessages")
            .addEventListener("click", () => {

                if (
                    this.isLoading ||
                    this.isSubmitting
                ) {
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

        // Submit button.

        this.shadowRoot
            .getElementById("submitOverride")
            .addEventListener("click", () => {

                this.updateMessages();

            });
    }

    // ==================================================
    // CONFIGURATION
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

        // Validate configuration attributes.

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

        // Ensure each language has a unique variable ID.

        if (
            new Set(
                Object.values(variableIds)
            ).size !== 3
        ) {

            throw new Error(
                "Each language must have a unique variable ID."
            );

        }

        // Prevent unexpected API host construction.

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

            encodeURIComponent(
                config.variableIds[language]
            )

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
    // STATUS AND UI FUNCTIONS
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

            headers: this.getHeaders(
                config.accessToken
            )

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

        // Ensure the response is a JSON object.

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
        // Do not log the access token or message content.

        console.log(
            `[Emergency Override] Validation ${language}`,
            {
                expectedName:
                    this.getExpectedName(language),

                actualName:
                    variable.name,

                expectedId:
                    config.variableIds[language],

                actualId:
                    variable.id,

                expectedOrgId:
                    config.orgId,

                actualOrgId:
                    variable.organizationId,

                variableType:
                    variable.variableType,

                version:
                    variable.version,

                responseKeys:
                    Object.keys(variable)
            }
        );

        // Validate global variable name.

        if (
            variable.name !==
            this.getExpectedName(language)
        ) {

            throw new Error(

                "Variable name mismatch. " +

                `Expected: ${this.getExpectedName(language)}. ` +

                `Received: ${variable.name}`

            );

        }

        // Validate global variable ID.

        if (
            variable.id !==
            config.variableIds[language]
        ) {

            throw new Error(
                "Global variable ID mismatch."
            );

        }

        // The GET API does not currently return
        // organizationId.
        //
        // Validate it only if it is present.

// Validate organization ID only if returned by Cisco.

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

        // The GET API returns "String" instead of
        // "STRING". Perform case-insensitive validation.

        if (
            String(variable.variableType).toUpperCase()
            !== "STRING"
        ) {

            throw new Error(

                "Expected a STRING global variable. " +

                `Received: ${variable.variableType}`

            );

        }

        // Verify defaultValue exists.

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

        // Verify defaultValue is a string or null.

        if (
            variable.defaultValue !== null &&
            typeof variable.defaultValue !== "string"
        ) {

            throw new Error(
                "Unexpected global variable value type."
            );

        }

        // The GET API does not currently return version.
        // Do not require it during retrieval.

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

        if (
            this.isLoading ||
            this.isSubmitting
        ) {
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

        // Clear existing messages and status indicators.

        for (const language of this.languages) {

            this.setStatus(language, "");

            this.shadowRoot.getElementById(
                `message${language}`
            ).value = "";

            this.updateCounter(language);

        }

        try {

            const config = this.getConfiguration();

            // Retrieve all three global variables.

            const results = await Promise.allSettled(

                this.languages.map(language =>

                    this.getVariable(
                        config,
                        language
                    )

                )

            );

            let successful = 0;

            results.forEach((result, index) => {

                const language =
                    this.languages[index];

                if (result.status === "fulfilled") {

                    const variable = result.value;

                    this.variables[language] = variable;

                    this.shadowRoot.getElementById(
                        `message${language}`
                    ).value =
                        variable.defaultValue ?? "";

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
    // BUILD PUT PAYLOAD
    // ==================================================

    buildPayload(config, variable, message) {

        // Use organizationId from the Desktop Layout
        // because it is not returned by the GET API.
        //
        // Preserve all existing configuration values
        // returned by the GET request.

        const payload = {

            organizationId: config.orgId,

            id: variable.id,

            name: variable.name,

            description: variable.description,

            active: variable.active,

            agentEditable: variable.agentEditable,

            variableType: variable.variableType,

            defaultValue: message,

            reportable: variable.reportable,

            agentViewable: variable.agentViewable,

            sensitive: variable.sensitive,

            desktopLabel: variable.desktopLabel,

            systemDefault: variable.systemDefault

        };

        // Include version only if returned by the API.
        // Do not invent or hardcode a version number.

        if (
            variable.version !== undefined &&
            variable.version !== null
        ) {

            payload.version = variable.version;

        }

        // Remove undefined properties.
        // Preserve false, zero, empty strings and null.

        for (const key of Object.keys(payload)) {

            if (payload[key] === undefined) {

                delete payload[key];

            }

        }

        return payload;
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

        const payload = this.buildPayload(

            config,

            variable,

            message

        );

        console.log(

            `[Emergency Override] PUT ${language}`

        );

        // Diagnostic logging.
        // Log payload keys, but not message content.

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

            headers: this.getHeaders(
                config.accessToken
            ),

            body: JSON.stringify(payload)

        });

        console.log(

            `[Emergency Override] PUT ${language}:`,

            response.status

        );

        if (!response.ok) {

            // Retrieve structured API error details when
            // available, without logging response content.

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

                // The response may not contain JSON.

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

        // Retrieve the global variable again to verify
        // the updated defaultValue.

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
    // CONFIGURATION CHANGE DETECTION
    // ==================================================

    hasConfigurationChanged(original, current) {

        if (!original || !current) {

            return true;

        }

        // Compare version when available.

        if (
            original.version != null &&
            current.version != null &&
            original.version !== current.version
        ) {

            return true;

        }

        // Because version is not returned by the GET API,
        // compare the configuration properties directly.

        const properties = [

            "id",
            "name",
            "description",
            "active",
            "agentEditable",
            "variableType",
            "defaultValue",
            "reportable",
            "agentViewable",
            "sensitive",
            "desktopLabel",
            "systemDefault"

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

        // Retrieve the messages entered by the supervisor.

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

        // Validate maximum global variable length.

        const invalidLengths =
            this.languages.filter(language =>

                messages[language].length >
                    this.maxLength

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

        // Check whether any messages have changed.

        if (!this.hasUnsavedChanges()) {

            this.setOverallStatus(

                "No changes detected.",

                "info"

            );

            return;

        }

        // Confirm before updating the global variables.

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

            // Retrieve the latest configuration for
            // all three global variables.

            const currentVariables = await Promise.all(

                this.languages.map(language =>

                    this.getVariable(

                        config,

                        language

                    )

                )

            );

            // Detect configuration changes made by another
            // supervisor since this page was loaded.

            const changed =
                this.languages.filter(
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

            // Update each global variable independently.
            // Skip variables that have not changed.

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

                const language =
                    this.languages[index];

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

            // Display overall transaction status.

            if (
                successful === this.languages.length
            ) {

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

                // Force a fresh read after a partial update.

                this.loaded = false;

                this.setOverallStatus(

                    `${successful} of 3 messages verified. ` +

                    "A partial update may have occurred. " +

                    "Refresh to check the stored values.",

                    "error"

                );

                console.warn(

                    "[Emergency Override] Partial update:",

                    `${successful} of 3 verified`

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
