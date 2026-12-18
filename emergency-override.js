
class EmergencyOverride extends HTMLElement {

    static get observedAttributes() {
        return ["dark-mode"];
    }

    constructor() {
        super();

        this.attachShadow({ mode: "open" });

        this.initialized = false;
        this.busy = false;

        this.overrideConfig = null;
        this.selectedOverrideName = "";
        this.variables = {};
        this.messagesLoaded = false;

        this.languages = ["EN", "SP", "KR"];
        this.maxLength = 256;

        // Override names associated with emergency announcements.
        // These names must match the Business Hours override names.

        this.messageOverrideNames = ["Emergency"];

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
            this.bindEvents();
            this.initialized = true;
        }

        this.updateTheme();

        console.log(
            "[Emergency Override V10] Initialized"
        );

        this.loadConfiguration();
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

        const colors = {
            "--widget-background":
                darkMode ? "#242424" : "#ffffff",

            "--widget-text":
                darkMode ? "#ffffff" : "#242424",

            "--widget-border":
                darkMode ? "#777777" : "#cccccc",

            "--widget-secondary":
                darkMode ? "#353535" : "#f5f6f8",

            "--widget-success":
                darkMode ? "#70d890" : "#16833B",

            "--widget-error":
                darkMode ? "#ff9999" : "#D93636",

            "--widget-warning":
                darkMode ? "#ffd580" : "#8a5700",

            "--widget-color-scheme":
                darkMode ? "dark" : "light"
        };

        Object.entries(colors).forEach(
            ([name, value]) => {
                this.style.setProperty(name, value);
            }
        );
    }

    // ==================================================
    // LANGUAGE FIELD RENDERING
    // ==================================================

    renderLanguageField(language) {

        return `
            <div class="message-field">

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
                    color-scheme: var(--widget-color-scheme);
                }

                * {
                    box-sizing: border-box;
                }

                [hidden] {
                    display: none !important;
                }

                .page {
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
                    margin: 0 0 8px 0;
                }

                h2 {
                    font-size: 21px;
                    font-weight: 600;
                    margin: 0 0 18px 0;
                }

                h3 {
                    font-size: 17px;
                    font-weight: 600;
                    margin: 0 0 14px 0;
                }

                .configuration-name {
                    font-size: 14px;
                    opacity: 0.75;
                    margin: 0 0 24px 0;
                }

                .description {
                    font-size: 14px;
                    line-height: 1.6;
                    margin: 0 0 20px 0;
                }

                .panel {
                    padding: 24px;
                    background: var(--widget-background);
                    border: 1px solid var(--widget-border);
                    border-radius: 12px;
                }

                .section {
                    border-top: 1px solid var(--widget-border);
                    margin-top: 24px;
                    padding-top: 24px;
                }

                .field {
                    margin-bottom: 18px;
                }

                label {
                    display: block;
                    font-size: 14px;
                    font-weight: 600;
                    margin-bottom: 8px;
                }

                select,
                input[type="date"],
                input[type="time"],
                textarea {
                    width: 100%;
                    padding: 11px;
                    border: 1px solid var(--widget-border);
                    border-radius: 6px;
                    background: var(--widget-background);
                    color: var(--widget-text);
                    font-family: inherit;
                    font-size: 14px;
                }

                select:focus,
                input:focus-visible,
                textarea:focus {
                    outline: 2px solid #0078D4;
                    outline-offset: 1px;
                }

                textarea {
                    display: block;
                    min-height: 110px;
                    line-height: 1.5;
                    resize: vertical;
                }

                select:disabled,
                input:disabled,
                textarea:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                fieldset {
                    border: 0;
                    padding: 0;
                    margin: 20px 0;
                    min-width: 0;
                }

                legend {
                    font-size: 15px;
                    font-weight: 600;
                    margin-bottom: 12px;
                }

                .radio-row {
                    display: flex;
                    flex-wrap: wrap;
                    gap: 12px 24px;
                }

                .radio-column {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .radio-option {
                    display: flex;
                    align-items: center;
                    gap: 9px;
                    font-weight: normal;
                    line-height: 1.5;
                    margin: 0;
                    cursor: pointer;
                }

                input[type="radio"],
                input[type="checkbox"] {
                    accent-color: #0078D4;
                    flex-shrink: 0;
                    width: 17px;
                    height: 17px;
                    margin: 0;
                }

                .current-status {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 10px;
                    background: var(--widget-secondary);
                    padding: 14px;
                    border-radius: 6px;
                    margin: 20px 0;
                    font-size: 14px;
                }

                .status-enabled {
                    color: var(--widget-success);
                    font-weight: 600;
                }

                .status-disabled {
                    font-weight: 600;
                    opacity: 0.8;
                }

                .saved-details {
                    font-size: 13px;
                    line-height: 1.7;
                    overflow-wrap: anywhere;
                    margin-bottom: 18px;
                    opacity: 0.85;
                }

                .schedule-grid {
                    display: grid;
                    grid-template-columns:
                        repeat(2, minmax(0, 1fr));
                    gap: 16px;
                    margin-bottom: 16px;
                }

                .activation-summary {
                    padding: 16px;
                    margin: 16px 0;
                    border-radius: 6px;
                    background: var(--widget-secondary);
                }

                .summary-title {
                    font-size: 14px;
                    font-weight: 600;
                    margin-bottom: 12px;
                }

                .summary-row {
                    display: flex;
                    justify-content: space-between;
                    flex-wrap: wrap;
                    gap: 8px;
                    font-size: 13px;
                    line-height: 1.5;
                    margin-top: 8px;
                }

                .summary-label {
                    opacity: 0.75;
                }

                .timezone {
                    font-size: 12px;
                    opacity: 0.75;
                    margin: 12px 0;
                }

                .help-text {
                    font-size: 12px;
                    line-height: 1.5;
                    opacity: 0.75;
                    margin-top: 6px;
                }

                .message-field {
                    margin-bottom: 24px;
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
                    font-weight: 600;
                    opacity: 1;
                }

                .review-box {
                    border-top: 1px solid var(--widget-border);
                    padding-top: 18px;
                    margin-top: 20px;
                }

                .review-label {
                    display: flex;
                    align-items: flex-start;
                    gap: 10px;
                    font-weight: normal;
                    line-height: 1.6;
                    cursor: pointer;
                }

                .review-label input {
                    margin-top: 3px;
                }

                .notice {
                    border-left: 3px solid var(--widget-warning);
                    background: var(--widget-secondary);
                    color: var(--widget-warning);
                    padding: 12px;
                    margin: 16px 0;
                    font-size: 13px;
                    line-height: 1.6;
                }

                .footer {
                    display: flex;
                    justify-content: flex-end;
                    flex-wrap: wrap;
                    gap: 12px;
                    padding-top: 20px;
                    margin-top: 24px;
                    border-top: 1px solid var(--widget-border);
                }

                button {
                    min-height: 38px;
                    padding: 9px 16px;
                    background: #0078D4;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    font-size: 14px;
                    cursor: pointer;
                }

                button:hover:not(:disabled) {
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

                .secondary-button:hover:not(:disabled) {
                    background: var(--widget-secondary);
                    opacity: 0.8;
                }

                .status {
                    font-size: 13px;
                    line-height: 1.5;
                    margin-top: 6px;
                    overflow-wrap: anywhere;
                }

                .overall-status {
                    padding: 12px;
                    margin-top: 20px;
                    border-radius: 6px;
                    background: var(--widget-secondary);
                }

                .overall-status:empty {
                    display: none;
                }

                .success {
                    color: var(--widget-success);
                }

                .error {
                    color: var(--widget-error);
                }

                .warning {
                    color: var(--widget-warning);
                }

                .info {
                    color: var(--widget-text);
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

                    <p
                        id="configurationName"
                        class="configuration-name"
                    ></p>

                    <section class="panel">

                        <h2>Override Configuration</h2>

                        <!-- OVERRIDE SELECTION -->

                        <div class="field">

                            <label for="overrideSelect">
                                Override Name
                            </label>

                            <select
                                id="overrideSelect"
                                disabled
                            >
                                <option value="">
                                    Select an override to manage...
                                </option>
                            </select>

                        </div>

                        <!-- SELECTED OVERRIDE DETAILS -->

                        <div id="overrideDetails" hidden>

                            <div class="current-status">

                                <strong>Current Status</strong>

                                <span id="currentStatus"></span>

                            </div>

                            <div
                                id="savedDetails"
                                class="saved-details"
                            ></div>

                            <!-- ENABLE / DISABLE -->

                            <fieldset>

                                <legend>Override Status</legend>

                                <div class="radio-row">

                                    <label class="radio-option">

                                        <input
                                            type="radio"
                                            name="overrideEnabled"
                                            value="true"
                                        >

                                        Enable

                                    </label>

                                    <label class="radio-option">

                                        <input
                                            type="radio"
                                            name="overrideEnabled"
                                            value="false"
                                        >

                                        Disable

                                    </label>

                                </div>

                            </fieldset>

                            <!-- ENABLED CONFIGURATION -->

                            <div id="enabledFields" hidden>

                                <!-- OVERRIDE TYPE -->

                                <div class="section">

                                    <fieldset>

                                        <legend>
                                            Override Type
                                        </legend>

                                        <div class="radio-row">

                                            <label class="radio-option">

                                                <input
                                                    type="radio"
                                                    name="overrideType"
                                                    value="NON_WORKING_HOURS"
                                                >

                                                Force Closed

                                            </label>

                                            <label class="radio-option">

                                                <input
                                                    type="radio"
                                                    name="overrideType"
                                                    value="WORKING_HOURS"
                                                >

                                                Force Open

                                            </label>

                                        </div>

                                    </fieldset>

                                </div>

                                <!-- ACTIVATION METHOD -->

                                <div class="section">

                                    <fieldset>

                                        <legend>
                                            Activation Method
                                        </legend>

                                        <div class="radio-column">

                                            <label class="radio-option">

                                                <input
                                                    type="radio"
                                                    name="activationMethod"
                                                    value="EOD"
                                                >

                                                Activate immediately until the end of the day

                                            </label>

                                            <label class="radio-option">

                                                <input
                                                    type="radio"
                                                    name="activationMethod"
                                                    value="END_TIME"
                                                >

                                                Activate immediately with an end time

                                            </label>

                                            <label class="radio-option">

                                                <input
                                                    type="radio"
                                                    name="activationMethod"
                                                    value="MANUAL"
                                                >

                                                Schedule activation manually

                                            </label>

                                        </div>

                                    </fieldset>

                                    <!-- IMMEDIATE END TIME -->

                                    <div id="immediateEndFields" hidden>

                                        <div class="field">

                                            <label for="immediateEndTime">
                                                End Time
                                            </label>

                                            <input
                                                id="immediateEndTime"
                                                type="time"
                                                step="60"
                                            >

                                            <div class="help-text">
                                                Select an end time for today.
                                                For an overnight override,
                                                use manual scheduling.
                                            </div>

                                        </div>

                                    </div>

                                    <!-- MANUAL SCHEDULER -->

                                    <div id="manualSchedule" hidden>

                                        <h3>Override Schedule</h3>

                                        <div class="schedule-grid">

                                            <div>

                                                <label for="startDate">
                                                    Start Date
                                                </label>

                                                <input
                                                    id="startDate"
                                                    type="date"
                                                >

                                            </div>

                                            <div>

                                                <label for="startTime">
                                                    Start Time
                                                </label>

                                                <input
                                                    id="startTime"
                                                    type="time"
                                                    step="60"
                                                >

                                            </div>

                                            <div>

                                                <label for="endDate">
                                                    End Date
                                                </label>

                                                <input
                                                    id="endDate"
                                                    type="date"
                                                >

                                            </div>

                                            <div>

                                                <label for="endTime">
                                                    End Time
                                                </label>

                                                <input
                                                    id="endTime"
                                                    type="time"
                                                    step="60"
                                                >

                                            </div>

                                        </div>

                                    </div>

                                    <!-- ACTIVATION SUMMARY -->

                                    <div
                                        id="activationSummary"
                                        class="activation-summary"
                                    >

                                        <div class="summary-title">
                                            Activation Summary
                                        </div>

                                        <div class="summary-row">

                                            <span class="summary-label">
                                                Start
                                            </span>

                                            <strong id="summaryStart"></strong>

                                        </div>

                                        <div class="summary-row">

                                            <span class="summary-label">
                                                End
                                            </span>

                                            <strong id="summaryEnd"></strong>

                                        </div>

                                    </div>

                                    <div
                                        id="timezone"
                                        class="timezone"
                                    ></div>

                                    <div
                                        id="scheduleValidation"
                                        class="status error"
                                        role="status"
                                    ></div>

                                </div>

                                <!-- EMERGENCY MESSAGES -->

                                <div
                                    id="messageSection"
                                    class="section"
                                    hidden
                                >

                                    <h2>
                                        Emergency Override Messages
                                    </h2>

                                    <p class="description">
                                        Review and update the announcements
                                        callers will hear during this
                                        emergency override. Each message
                                        may contain a maximum of
                                        ${this.maxLength} characters.
                                    </p>

                                    <div
                                        id="messageLoadStatus"
                                        class="status"
                                        role="status"
                                    ></div>

                                    ${this.languages.map(
                                        language =>
                                            this.renderLanguageField(
                                                language
                                            )
                                    ).join("")}

                                    <!-- SHARED VARIABLE WARNING -->

                                    <div
                                        id="futureMessageWarning"
                                        class="notice"
                                        hidden
                                    >
                                        Announcement changes take effect
                                        immediately, even when override
                                        activation is scheduled for a
                                        future date. These messages are
                                        shared global variables.
                                    </div>

                                    <div
                                        id="activeMessageWarning"
                                        class="notice"
                                        hidden
                                    >
                                        This override is currently within
                                        its enabled schedule. Changing
                                        announcements may affect callers
                                        before the override configuration
                                        update is completed.
                                    </div>

                                    <!-- MESSAGE REVIEW -->

                                    <div class="review-box">

                                        <label class="review-label">

                                            <input
                                                id="messagesReviewed"
                                                type="checkbox"
                                                disabled
                                            >

                                            <span>
                                                I have reviewed all emergency
                                                override messages and confirm
                                                they are appropriate for this
                                                override.
                                            </span>

                                        </label>

                                        <div class="help-text">
                                            Modified messages will be saved
                                            and verified before the override
                                            configuration is updated.
                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>

                        <!-- OVERALL STATUS -->

                        <div
                            id="overallStatus"
                            class="status overall-status"
                            role="status"
                            aria-live="polite"
                        ></div>

                        <!-- PAGE ACTIONS -->

                        <div class="footer">

                            <button
                                id="refreshButton"
                                class="secondary-button"
                            >
                                Refresh
                            </button>

                            <button
                                id="cancelButton"
                                class="secondary-button"
                                hidden
                            >
                                Cancel
                            </button>

                            <button
                                id="updateButton"
                                hidden
                                disabled
                            >
                                Update Override Configuration
                            </button>

                        </div>

                    </section>

                </div>

            </main>
        `;
    }

    // ==================================================
    // DOM HELPERS
    // ==================================================

    el(id) {
        return this.shadowRoot.getElementById(id);
    }

    getRadio(name) {

        return this.shadowRoot.querySelector(
            `input[name="${name}"]:checked`
        )?.value;
    }

    setRadio(name, value) {

        this.shadowRoot.querySelectorAll(
            `input[name="${name}"]`
        ).forEach(input => {

            input.checked =
                input.value === String(value);
        });
    }

    setStatus(id, message, type = "info") {

        const element = this.el(id);

        element.textContent = message;

        element.className =

            id === "overallStatus"

                ? `status overall-status ${type}`

                : `status ${type}`;
    }

    setOverallStatus(message, type = "info") {

        this.setStatus(
            "overallStatus",
            message,
            type
        );
    }

    resetReview() {

        this.el("messagesReviewed").checked = false;
    }

    // ==================================================
    // EVENT LISTENERS
    // ==================================================

    bindEvents() {

        // Override selection.

        this.el("overrideSelect")
            .addEventListener("change", event => {

                if (this.busy) {
                    event.target.value =
                        this.selectedOverrideName;
                    return;
                }

                if (
                    this.hasUnsavedChanges() &&
                    !window.confirm(
                        "Discard unsaved override changes?"
                    )
                ) {

                    event.target.value =
                        this.selectedOverrideName;

                    return;
                }

                this.showOverride(
                    event.target.value
                );

                this.setOverallStatus("");

                this.ensureMessagesLoaded();
            });

        // Override status, type and activation method.

        this.el("overrideDetails")
            .addEventListener("input", event => {

                if (
                    event.target.id === "messagesReviewed"
                ) {

                    this.syncUI();
                    return;
                }

                this.resetReview();

                this.setOverallStatus("");

                this.syncUI();

                this.ensureMessagesLoaded();
            });

        // Language message changes.

        for (const language of this.languages) {

            this.el(`message${language}`)
                .addEventListener("input", () => {

                    this.updateCounter(language);

                    this.setStatus(
                        `status${language}`,
                        ""
                    );
                });
        }

        // Refresh.

        this.el("refreshButton")
            .addEventListener("click", () => {

                if (this.busy) {
                    return;
                }

                if (
                    this.hasUnsavedChanges() &&
                    !window.confirm(
                        "Refresh current configuration? " +
                        "Unsaved changes will be discarded."
                    )
                ) {
                    return;
                }

                this.loadConfiguration(
                    this.selectedOverrideName
                );
            });

        // Cancel.

        this.el("cancelButton")
            .addEventListener("click", () => {

                if (this.busy) {
                    return;
                }

                if (
                    this.hasUnsavedChanges() &&
                    !window.confirm(
                        "Discard unsaved changes?"
                    )
                ) {
                    return;
                }

                this.el("overrideSelect").value = "";

                this.showOverride("");

                this.setOverallStatus("");
            });

        // Submit coordinated update.

        this.el("updateButton")
            .addEventListener("click", () => {

                this.updateConfiguration();
            });
    }

    // ==================================================
    // API CONFIGURATION
    // ==================================================

    getBaseConfiguration() {

        const accessToken =
            this.getAttribute("access-token");

        const orgId =
            this.getAttribute("org-id");

        // Retain the working US1 configuration
        // from Versions 8 and 9.

        const dataCenter = "us1";

        if (
            [accessToken, orgId].some(value =>

                !value ||

                !value.trim() ||

                value.startsWith("$STORE")
            )
        ) {

            throw new Error(
                "Widget authentication configuration is incomplete."
            );
        }

        return {

            accessToken,

            orgId,

            dataCenter,

            baseUrl:
                `https://api.wxcc-${dataCenter}.cisco.com` +
                `/organization/${encodeURIComponent(orgId)}`
        };
    }

    getOverrideConfiguration() {

        const config =
            this.getBaseConfiguration();

        const overrideId =
            this.getAttribute("override-id");

        if (
            !overrideId ||
            !overrideId.trim() ||
            overrideId.startsWith("$STORE")
        ) {

            throw new Error(
                "Override configuration ID is missing."
            );
        }

        return {

            ...config,

            overrideId,

            url:
                `${config.baseUrl}/overrides/` +
                encodeURIComponent(overrideId)
        };
    }

    getVariableConfiguration() {

        const config =
            this.getBaseConfiguration();

        const variableIds = {

            EN: this.getAttribute("variable-id-en"),

            SP: this.getAttribute("variable-id-sp"),

            KR: this.getAttribute("variable-id-kr")
        };

        const ids =
            Object.values(variableIds);

        if (
            ids.some(value =>

                !value ||

                !value.trim() ||

                value.startsWith("$STORE")
            )
        ) {

            throw new Error(
                "Global variable configuration is incomplete."
            );
        }

        if (new Set(ids).size !== ids.length) {

            throw new Error(
                "Each language must have a unique variable ID."
            );
        }

        return {
            ...config,
            variableIds
        };
    }

    getHeaders(accessToken) {

        return {

            "Authorization":
                `Bearer ${accessToken}`,

            "Content-Type":
                "application/json",

            "Accept":
                "application/json"
        };
    }

    getVariableUrl(config, language) {

        return (

            `${config.baseUrl}/cad-variable/` +

            encodeURIComponent(
                config.variableIds[language]
            )
        );
    }

    // ==================================================
    // API ERROR HANDLING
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
                return "Resource not found (404).";

            case 409:
                return "Configuration conflict (409).";

            case 412:
                return "Configuration changed (412).";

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
    // CONFIGURATION COMPARISON
    // ==================================================

    canonical(value) {

        if (Array.isArray(value)) {

            return value.map(
                item => this.canonical(item)
            );
        }

        if (
            value &&
            typeof value === "object"
        ) {

            return Object.fromEntries(

                Object.keys(value)
                    .sort()
                    .map(key => [

                        key,

                        this.canonical(value[key])
                    ])
            );
        }

        return value;
    }

    configurationsEqual(a, b) {

        return (

            JSON.stringify(this.canonical(a)) ===

            JSON.stringify(this.canonical(b))
        );
    }

    // ==================================================
    // TIME ZONE UTILITIES
    // ==================================================

    getLocalParts(timezone, date = new Date()) {

        // Convert the current instant into the
        // configured Business Hours time zone.

        const formatter =
            new Intl.DateTimeFormat("en-GB", {

                timeZone: timezone,

                year: "numeric",

                month: "2-digit",

                day: "2-digit",

                hour: "2-digit",

                minute: "2-digit",

                hourCycle: "h23"
            });

        const parts =
            formatter.formatToParts(date);

        const values =
            Object.fromEntries(

                parts
                    .filter(part =>
                        part.type !== "literal"
                    )
                    .map(part => [
                        part.type,
                        part.value
                    ])
            );

        const localDate =

            `${values.year}-` +

            `${values.month}-` +

            `${values.day}`;

        const localTime =

            `${values.hour}:` +

            `${values.minute}`;

        return {

            date: localDate,

            time: localTime,

            dateTime:
                `${localDate}T${localTime}`
        };
    }

    getLocalNow() {

        if (!this.overrideConfig?.timezone) {

            throw new Error(
                "Business Hours time zone is unavailable."
            );
        }

        return this.getLocalParts(
            this.overrideConfig.timezone
        );
    }

    validDateTime(value) {

        if (
            typeof value !== "string" ||

            !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/
                .test(value)
        ) {
            return false;
        }

        // Validate calendar dates without interpreting
        // the supplied value as the browser's local time.

        const parsed =
            new Date(`${value}:00Z`);

        if (Number.isNaN(parsed.getTime())) {
            return false;
        }

        return (
            parsed.toISOString().slice(0, 16) ===
            value
        );
    }

    // Determine whether a local date/time is valid
    // and unambiguous in the Business Hours time zone.
    //
    // This prevents manually scheduling a nonexistent
    // or repeated time during daylight saving changes.

    validateZonedDateTime(value, timezone) {

        if (!this.validDateTime(value)) {
            return false;
        }

        const target =
            Date.parse(`${value}:00Z`);

        const offsets = new Set();

        // Sample offsets around the requested date.

        for (const hours of [-36, -12, 0, 12, 36]) {

            const sample =
                new Date(target + hours * 3600000);

            const local =
                this.getLocalParts(
                    timezone,
                    sample
                ).dateTime;

            const localAsUTC =
                Date.parse(`${local}:00Z`);

            offsets.add(
                localAsUTC - sample.getTime()
            );
        }

        const matches = new Set();

        for (const offset of offsets) {

            const candidate =
                new Date(target - offset);

            if (
                this.getLocalParts(
                    timezone,
                    candidate
                ).dateTime === value
            ) {

                matches.add(
                    candidate.getTime()
                );
            }
        }

        return matches.size === 1;
    }

    formatDateTime(value) {

        if (!this.validDateTime(value)) {
            return "Not selected";
        }

        // Format the wall-clock value without converting
        // it to the supervisor's browser time zone.

        return new Intl.DateTimeFormat("en-US", {

            timeZone: "UTC",

            month: "short",

            day: "numeric",

            year: "numeric",

            hour: "numeric",

            minute: "2-digit",

            hour12: true

        }).format(
            new Date(`${value}:00Z`)
        );
    }

    formatTime(value) {

        if (
            !/^(?:[01]\d|2[0-3]):[0-5]\d$/
                .test(value || "")
        ) {

            return "Not selected";
        }

        const [hour, minute] =
            value.split(":").map(Number);

        return (

            `${hour % 12 || 12}:` +

            `${String(minute).padStart(2, "0")} ` +

            `${hour >= 12 ? "PM" : "AM"}`
        );
    }

    // ==================================================
    // GET OVERRIDE CONFIGURATION
    // ==================================================

    async fetchOverride(config) {

        const response = await fetch(config.url, {

            method: "GET",

            redirect: "error",

            cache: "no-store",

            headers:
                this.getHeaders(config.accessToken)
        });

        console.log(
            "[Override Configuration] GET",
            response.status
        );

        if (!response.ok) {

            throw new Error(

                "Unable to retrieve override configuration. " +

                this.getApiError(response.status)
            );
        }

        const data =
            await response.json();

        if (

            !data ||

            data.id !== config.overrideId ||

            typeof data.name !== "string" ||

            typeof data.timezone !== "string" ||

            !Array.isArray(data.overrides)
        ) {

            throw new Error(
                "Unexpected override configuration response."
            );
        }

        // Validate the configured time zone.

        this.getLocalParts(data.timezone);

        // Override entries must have unique names.

        const names =
            data.overrides.map(entry =>
                entry?.name
            );

        if (

            names.some(name =>

                typeof name !== "string" ||

                !name.trim()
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
    // GET GLOBAL VARIABLE
    // ==================================================

    async fetchVariable(config, language) {

        const response = await fetch(

            this.getVariableUrl(config, language),

            {

                method: "GET",

                redirect: "error",

                cache: "no-store",

                headers:
                    this.getHeaders(config.accessToken)
            }
        );

        console.log(

            `[Emergency Messages] GET ${language}`,

            response.status
        );

        if (!response.ok) {

            throw new Error(
                this.getApiError(response.status)
            );
        }

        const variable =
            await response.json();

        if (

            !variable ||

            typeof variable !== "object" ||

            Array.isArray(variable)
        ) {

            throw new Error(
                "Unexpected global variable response."
            );
        }

        if (
            variable.id !==
            config.variableIds[language]
        ) {

            throw new Error(
                "Global variable ID mismatch."
            );
        }

        if (
            variable.name !==
            this.variableNames[language]
        ) {

            throw new Error(

                "Global variable name mismatch. " +

                `Expected: ${this.variableNames[language]}`
            );
        }

        // Organization ID is not always returned.

        if (

            typeof variable.organizationId === "string" &&

            variable.organizationId.trim() &&

            variable.organizationId !== config.orgId
        ) {

            throw new Error(
                "Global variable organization ID mismatch."
            );
        }

        if (
            String(variable.variableType).toUpperCase()
            !== "STRING"
        ) {

            throw new Error(
                "Expected a STRING global variable."
            );
        }

        if (

            !Object.prototype.hasOwnProperty.call(
                variable,
                "defaultValue"
            ) ||

            (

                variable.defaultValue !== null &&

                typeof variable.defaultValue !== "string"
            )
        ) {

            throw new Error(
                "Invalid global variable defaultValue."
            );
        }

        console.log(

            `[Emergency Messages] Validation ${language}: PASSED`,

            {

                name: variable.name,

                id: variable.id,

                variableType: variable.variableType,

                responseKeys: Object.keys(variable)
            }
        );

        return variable;
    }

    // ==================================================
    // LOAD OVERRIDE CONFIGURATION
    // ==================================================

    async loadConfiguration(
        retainSelection = ""
    ) {

        if (this.busy) {
            return;
        }

        this.busy = true;

        this.overrideConfig = null;

        this.selectedOverrideName = "";

        this.variables = {};

        this.messagesLoaded = false;

        this.resetReview();

        this.el("configurationName").textContent = "";

        this.el("overrideDetails").hidden = true;

        this.el("overrideSelect").replaceChildren(

            new Option(
                "Select an override to manage...",
                ""
            )
        );

        this.el("refreshButton").textContent =
            "Loading...";

        this.setOverallStatus(
            "Retrieving override configuration..."
        );

        this.syncUI();

        try {

            const config =
                this.getOverrideConfiguration();

            const data =
                await this.fetchOverride(config);

            this.populateOverrides(
                data,
                retainSelection
            );

            this.setOverallStatus(

                data.overrides.length

                    ? ""

                    : "No override entries found."
            );

        } catch (error) {

            console.error(

                "[Override Configuration]",

                error.message
            );

            this.setOverallStatus(

                error.message ||

                    "Unable to retrieve override configuration.",

                "error"
            );

        } finally {

            this.busy = false;

            this.el("refreshButton").textContent =
                "Refresh";

            this.syncUI();
        }

        await this.ensureMessagesLoaded();
    }

    // ==================================================
    // POPULATE OVERRIDE DROPDOWN
    // ==================================================

    populateOverrides(data, selected = "") {

        this.overrideConfig = data;

        this.el("configurationName").textContent =
            data.name;

        this.el("timezone").textContent =

            `Time zone: ${data.timezone}`;

        const select =
            this.el("overrideSelect");

        select.replaceChildren(

            new Option(
                "Select an override to manage...",
                ""
            )
        );

        data.overrides.forEach(entry => {

            select.add(

                new Option(
                    entry.name,
                    entry.name
                )
            );
        });

        select.value =

            data.overrides.some(entry =>
                entry.name === selected
            )

                ? selected

                : "";

        this.showOverride(select.value);
    }

    // ==================================================
    // SELECTED OVERRIDE
    // ==================================================

    getSelectedOverride() {

        return this.overrideConfig?.overrides.find(

            entry =>
                entry.name === this.selectedOverrideName
        );
    }

    isEditable(entry) {

        return (

            !!entry &&

            typeof entry.workingHours === "boolean" &&

            entry.frequency === "DontRepeat" &&

            [

                "WORKING_HOURS",

                "NON_WORKING_HOURS"

            ].includes(entry.type) &&

            this.validDateTime(entry.startDateTime) &&

            this.validDateTime(entry.endDateTime)
        );
    }

    showOverride(name) {

        this.selectedOverrideName = name;

        this.variables = {};

        this.messagesLoaded = false;

        this.resetReview();

        this.setStatus(
            "messageLoadStatus",
            ""
        );

        for (const language of this.languages) {

            this.el(`message${language}`).value = "";

            this.setStatus(
                `status${language}`,
                ""
            );

            this.updateCounter(language);
        }

        const entry =
            this.getSelectedOverride();

        this.el("overrideDetails").hidden =
            !entry;

        if (!entry) {

            this.syncUI();

            return;
        }

        // Display the currently saved status.

        const status =
            this.el("currentStatus");

        status.textContent =

            entry.workingHours === true

                ? "Enabled"

                : entry.workingHours === false

                    ? "Disabled"

                    : "Unknown";

        status.className =

            entry.workingHours === true

                ? "status-enabled"

                : "status-disabled";

        // Display the existing saved configuration
        // separately from the proposed configuration.

        const savedType =

            entry.type === "NON_WORKING_HOURS"

                ? "Force Closed"

                : entry.type === "WORKING_HOURS"

                    ? "Force Open"

                    : entry.type;

        this.el("savedDetails").textContent =

            `Saved configuration: ${savedType} | ` +

            `${this.formatDateTime(entry.startDateTime)} ` +

            `to ${this.formatDateTime(entry.endDateTime)}`;

        // Prepopulate status and type.

        this.setRadio(
            "overrideEnabled",
            entry.workingHours
        );

        this.setRadio(
            "overrideType",
            entry.type
        );

        // Default activation method.
        //
        // Selecting an already enabled override does
        // not change its saved schedule until Update
        // is explicitly confirmed.

        this.setRadio(
            "activationMethod",
            "EOD"
        );

        // Prepopulate the manual scheduler with
        // the existing saved configuration.

        const [startDate, startTime] =

            String(entry.startDateTime || "")
                .split("T");

        const [endDate, endTime] =

            String(entry.endDateTime || "")
                .split("T");

        this.el("startDate").value =
            startDate || "";

        this.el("startTime").value =
            startTime || "";

        this.el("endDate").value =
            endDate || "";

        this.el("endTime").value =
            endTime || "";

        // Immediate end time requires an explicit
        // user selection.

        this.el("immediateEndTime").value = "";

        // Capture the initial form state for
        // unsaved-change detection.

        this.initialDraft =
            this.captureFormState();

        this.syncUI();
    }

    // ==================================================
    // CONDITIONAL MESSAGE REQUIREMENTS
    // ==================================================

    requiresMessages() {

        return (

            this.messageOverrideNames.includes(
                this.selectedOverrideName
            ) &&

            this.getRadio("overrideEnabled") === "true" &&

            this.getRadio("overrideType") ===
                "NON_WORKING_HOURS"
        );
    }

    // ==================================================
    // LOAD EMERGENCY MESSAGES WHEN REQUIRED
    // ==================================================

    async ensureMessagesLoaded() {

        if (

            this.busy ||

            this.messagesLoaded ||

            !this.requiresMessages() ||

            !this.isEditable(
                this.getSelectedOverride()
            )
        ) {

            return;
        }

        this.busy = true;

        this.resetReview();

        this.syncUI();

        this.setStatus(

            "messageLoadStatus",

            "Retrieving current emergency announcements..."
        );

        try {

            const config =
                this.getVariableConfiguration();

            const results =
                await Promise.allSettled(

                    this.languages.map(language =>

                        this.fetchVariable(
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

                    const variable =
                        result.value;

                    this.variables[language] =
                        variable;

                    this.el(`message${language}`).value =

                        variable.defaultValue ?? "";

                    this.updateCounter(language);

                    this.setStatus(

                        `status${language}`,

                        "Current message loaded.",

                        "success"
                    );

                    successful++;

                } else {

                    this.setStatus(

                        `status${language}`,

                        result.reason.message ||

                            "Unable to retrieve message.",

                        "error"
                    );
                }
            });

            this.messagesLoaded =

                successful === this.languages.length;

            if (this.messagesLoaded) {

                this.setStatus(

                    "messageLoadStatus",

                    "All current announcements loaded.",

                    "success"
                );

            } else {

                this.setStatus(

                    "messageLoadStatus",

                    "Unable to load all announcements. " +

                    "Refresh before activating this override.",

                    "error"
                );
            }

        } catch (error) {

            this.messagesLoaded = false;

            this.setStatus(

                "messageLoadStatus",

                error.message,

                "error"
            );

        } finally {

            this.busy = false;

            this.syncUI();
        }
    }

    // ==================================================
    // MESSAGE CHARACTER COUNTERS
    // ==================================================

    updateCounter(language) {

        const length =

            this.el(`message${language}`)
                .value.length;

        const counter =
            this.el(`counter${language}`);

        counter.textContent =

            `${length} / ${this.maxLength}`;

        counter.classList.toggle(

            "limit",

            length >= this.maxLength
        );
    }

    getMessages() {

        return Object.fromEntries(

            this.languages.map(language => [

                language,

                this.el(`message${language}`).value
            ])
        );
    }

    validateMessages(messages) {

        if (!this.messagesLoaded) {

            throw new Error(
                "All emergency announcements must be loaded."
            );
        }

        for (const language of this.languages) {

            const message =
                messages[language];

            if (!message.trim()) {

                throw new Error(

                    `${this.languageLabels[language]} ` +

                    "announcement cannot be blank."
                );
            }

            if (message.length > this.maxLength) {

                throw new Error(

                    `${this.languageLabels[language]} ` +

                    `announcement exceeds ${this.maxLength} characters.`
                );
            }
        }

        if (!this.el("messagesReviewed").checked) {

            throw new Error(
                "Review and confirm all emergency announcements."
            );
        }
    }

    // ==================================================
    // UNSAVED CHANGE DETECTION
    // ==================================================

    captureFormState() {

        return {

            enabled:
                this.getRadio("overrideEnabled"),

            type:
                this.getRadio("overrideType"),

            method:
                this.getRadio("activationMethod"),

            immediateEndTime:
                this.el("immediateEndTime").value,

            startDate:
                this.el("startDate").value,

            startTime:
                this.el("startTime").value,

            endDate:
                this.el("endDate").value,

            endTime:
                this.el("endTime").value
        };
    }

    hasUnsavedChanges() {

        if (!this.getSelectedOverride()) {

            return false;
        }

        const configurationChanged =

            !this.configurationsEqual(

                this.initialDraft,

                this.captureFormState()
            );

        const messagesChanged =

            this.languages.some(language => {

                const original =
                    this.variables[language];

                if (!original) {
                    return false;
                }

                return (

                    this.el(`message${language}`).value !==

                    (original.defaultValue ?? "")
                );
            });

        return (
            configurationChanged ||
            messagesChanged
        );
    }

    // ==================================================
    // CAPTURE ACTIVATION INTENT
    // ==================================================

    getActivationIntent() {

        const enabled =
            this.getRadio("overrideEnabled");

        if (enabled === "false") {

            return {
                workingHours: false
            };
        }

        if (enabled !== "true") {

            throw new Error(
                "Select an override status."
            );
        }

        const type =
            this.getRadio("overrideType");

        if (

            ![

                "WORKING_HOURS",

                "NON_WORKING_HOURS"

            ].includes(type)
        ) {

            throw new Error(
                "Select an override type."
            );
        }

        const method =
            this.getRadio("activationMethod");

        const intent = {

            workingHours: true,

            type,

            method
        };

        if (method === "EOD") {

            // Capture the intended local calendar date.
            // Do not silently roll into tomorrow if the
            // update crosses midnight.

            intent.activationDate =
                this.getLocalNow().date;

        } else if (method === "END_TIME") {

            intent.activationDate =
                this.getLocalNow().date;

            intent.immediateEndTime =
                this.el("immediateEndTime").value;

        } else if (method === "MANUAL") {

            intent.startDateTime =

                this.el("startDate").value +

                "T" +

                this.el("startTime").value;

            intent.endDateTime =

                this.el("endDate").value +

                "T" +

                this.el("endTime").value;

        } else {

            throw new Error(
                "Select an activation method."
            );
        }

        return intent;
    }

    // ==================================================
    // CALCULATE FINAL ACTIVATION SCHEDULE
    // ==================================================

    calculateSchedule(
        intent,
        timezone,
        now = new Date()
    ) {

        if (!intent.workingHours) {

            return null;
        }

        const localNow =
            this.getLocalParts(
                timezone,
                now
            );

        let startDateTime;
        let endDateTime;

        switch (intent.method) {

            // ------------------------------------------
            // IMMEDIATELY UNTIL END OF DAY
            // ------------------------------------------

            case "EOD":

                if (
                    intent.activationDate !==
                    localNow.date
                ) {

                    throw new Error(

                        "The local date changed during the update. " +

                        "Review the activation schedule and try again."
                    );
                }

                startDateTime =
                    localNow.dateTime;

                endDateTime =
                    `${localNow.date}T23:59`;

                break;

            // ------------------------------------------
            // IMMEDIATELY WITH AN END TIME
            // ------------------------------------------

            case "END_TIME":

                if (
                    intent.activationDate !==
                    localNow.date
                ) {

                    throw new Error(

                        "The local date changed during the update. " +

                        "Review the selected end time."
                    );
                }

                if (

                    !/^(?:[01]\d|2[0-3]):[0-5]\d$/

                        .test(intent.immediateEndTime || "")
                ) {

                    throw new Error(
                        "Select a valid end time."
                    );
                }

                startDateTime =
                    localNow.dateTime;

                endDateTime =

                    `${localNow.date}T` +

                    intent.immediateEndTime;

                break;

            // ------------------------------------------
            // MANUAL SCHEDULING
            // ------------------------------------------

            case "MANUAL":

                startDateTime =
                    intent.startDateTime;

                endDateTime =
                    intent.endDateTime;

                break;

            default:

                throw new Error(
                    "Invalid activation method."
                );
        }

        // Validate the calendar dates and time format.

        if (

            !this.validDateTime(startDateTime) ||

            !this.validDateTime(endDateTime)
        ) {

            throw new Error(
                "Enter valid activation dates and times."
            );
        }

        // Prevent ambiguous or nonexistent local times
        // during daylight saving time transitions.

        if (

            !this.validateZonedDateTime(
                startDateTime,
                timezone
            ) ||

            !this.validateZonedDateTime(
                endDateTime,
                timezone
            )
        ) {

            throw new Error(

                "The selected schedule contains an ambiguous " +

                "or nonexistent local time. Select another time."
            );
        }

        // End must occur after start.

        if (endDateTime <= startDateTime) {

            throw new Error(

                "The end time must occur after the start time. " +

                "For an overnight override, use manual scheduling."
            );
        }

        // End must still be in the future.

        if (endDateTime <= localNow.dateTime) {

            throw new Error(
                "The selected end time has already passed."
            );
        }

        // For manual scheduling, permit retaining an
        // existing start time for an already active
        // override. Otherwise require a current or
        // future start time.

        if (

            intent.method === "MANUAL" &&

            startDateTime < localNow.dateTime
        ) {

            const existing =
                this.getSelectedOverride();

            const retainingExistingStart =

                existing?.workingHours === true &&

                existing.startDateTime === startDateTime &&

                existing.endDateTime > localNow.dateTime;

            if (!retainingExistingStart) {

                throw new Error(
                    "The selected start time has already passed."
                );
            }
        }

        return {

            startDateTime,

            endDateTime
        };
    }

    // ==================================================
    // ACTIVATION SUMMARY
    // ==================================================

    updateActivationSummary() {

        const method =
            this.getRadio("activationMethod");

        const timezone =
            this.overrideConfig?.timezone;

        this.el("scheduleValidation").textContent = "";

        if (!timezone) {
            return false;
        }

        if (method === "EOD") {

            this.el("summaryStart").textContent =
                "Immediately upon update";

            this.el("summaryEnd").textContent =
                "Today at 11:59 PM";

        } else if (method === "END_TIME") {

            this.el("summaryStart").textContent =
                "Immediately upon update";

            const endTime =
                this.el("immediateEndTime").value;

            this.el("summaryEnd").textContent =

                endTime

                    ? `Today at ${this.formatTime(endTime)}`

                    : "Select an end time";

        } else {

            this.el("summaryStart").textContent =

                this.formatDateTime(

                    this.el("startDate").value +

                    "T" +

                    this.el("startTime").value
                );

            this.el("summaryEnd").textContent =

                this.formatDateTime(

                    this.el("endDate").value +

                    "T" +

                    this.el("endTime").value
                );
        }

        try {

            const intent =
                this.getActivationIntent();

            this.calculateSchedule(
                intent,
                timezone
            );

            return true;

        } catch (error) {

            this.el("scheduleValidation").textContent =
                error.message;

            return false;
        }
    }

    // ==================================================
    // CURRENTLY WITHIN SAVED OVERRIDE SCHEDULE
    // ==================================================

    isWithinSavedSchedule(entry) {

        if (

            !entry ||

            entry.workingHours !== true ||

            !this.overrideConfig?.timezone
        ) {

            return false;
        }

        const now =
            this.getLocalNow().dateTime;

        return (

            entry.startDateTime <= now &&

            entry.endDateTime > now
        );
    }

    // ==================================================
    // SYNCHRONIZE USER INTERFACE
    // ==================================================

    syncUI() {

        const entry =
            this.getSelectedOverride();

        const selected =
            !!entry;

        const editable =
            this.isEditable(entry);

        const enabled =

            this.getRadio("overrideEnabled") ===
                "true";

        const method =
            this.getRadio("activationMethod");

        const needsMessages =
            this.requiresMessages();

        this.el("overrideDetails").hidden =
            !selected;

        this.el("enabledFields").hidden =
            !enabled;

        this.el("immediateEndFields").hidden =
            method !== "END_TIME";

        this.el("manualSchedule").hidden =
            method !== "MANUAL";

        this.el("messageSection").hidden =
            !needsMessages;

        this.el("cancelButton").hidden =
            !selected;

        this.el("updateButton").hidden =
            !selected;

        this.el("overrideSelect").disabled =

            this.busy ||

            !this.overrideConfig;

        this.el("refreshButton").disabled =
            this.busy;

        this.el("cancelButton").disabled =
            this.busy;

        // Disable configuration fields while busy
        // or when an unsupported entry is selected.

        this.shadowRoot.querySelectorAll(

            "#overrideDetails input, " +

            "#overrideDetails textarea"

        ).forEach(element => {

            element.disabled =

                this.busy ||

                !editable;
        });

        // Message editing requires successful GETs.

        for (const language of this.languages) {

            this.el(`message${language}`).disabled =

                this.busy ||

                !editable ||

                !this.messagesLoaded;
        }

        this.el("messagesReviewed").disabled =

            this.busy ||

            !editable ||

            !this.messagesLoaded;

        // Display warnings when applicable.

        let futureSchedule = false;

        if (

            selected &&

            enabled &&

            method === "MANUAL" &&

            this.overrideConfig?.timezone
        ) {

            const start =

                this.el("startDate").value +

                "T" +

                this.el("startTime").value;

            futureSchedule =

                this.validDateTime(start) &&

                start > this.getLocalNow().dateTime;
        }

        this.el("futureMessageWarning").hidden =

            !needsMessages ||

            !futureSchedule;

        this.el("activeMessageWarning").hidden =

            !needsMessages ||

            !this.overrideConfig?.overrides.some(

                override =>

                    this.messageOverrideNames.includes(
                        override.name
                    ) &&

                    override.type === "NON_WORKING_HOURS" &&

                    this.isWithinSavedSchedule(override)
            );

        let valid =
            selected && editable;

        if (valid && enabled) {

            valid =
                this.updateActivationSummary();

            if (needsMessages) {

                try {

                    this.validateMessages(
                        this.getMessages()
                    );

                } catch (error) {

                    valid = false;
                }
            }

        } else {

            this.el("scheduleValidation").textContent =
                "";
        }

        // Disabling an already disabled override
        // does not require an API update.

        if (

            selected &&

            !enabled &&

            entry.workingHours === false
        ) {

            valid = false;
        }

        this.el("updateButton").disabled =

            this.busy ||

            !valid;

        if (

            selected &&

            !editable &&

            !this.busy
        ) {

            this.setOverallStatus(

                "This override uses an unsupported " +

                "configuration or recurrence. " +

                "Edit it in Control Hub.",

                "error"
            );
        }
    }

    // ==================================================
    // GLOBAL VARIABLE CHANGE DETECTION
    // ==================================================

    variableChanged(original, current) {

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

        return properties.some(property =>

            original[property] !== current[property]
        );
    }

    // ==================================================
    // BUILD GLOBAL VARIABLE PUT PAYLOAD
    // ==================================================

    buildVariablePayload(
        config,
        variable,
        message
    ) {

        // Retain the working Version 8 payload.
        // Only defaultValue is modified.

        return {

            organizationId:
                config.orgId,

            id:
                variable.id,

            name:
                variable.name,

            active:
                variable.active,

            agentEditable:
                variable.agentEditable,

            variableType:
                variable.variableType,

            defaultValue:
                message,

            reportable:
                variable.reportable,

            agentViewable:
                variable.agentViewable,

            sensitive:
                variable.sensitive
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

        const payload =

            this.buildVariablePayload(

                config,

                variable,

                message
            );

        console.log(

            `[Emergency Messages] PUT ${language}`,

            {

                name: payload.name,

                messageLength: message.length,

                payloadKeys: Object.keys(payload)
            }
        );

        const response = await fetch(

            this.getVariableUrl(config, language),

            {

                method: "PUT",

                redirect: "error",

                headers:
                    this.getHeaders(config.accessToken),

                body:
                    JSON.stringify(payload)
            }
        );

        console.log(

            `[Emergency Messages] PUT ${language}`,

            response.status
        );

        if (!response.ok) {

            throw new Error(
                this.getApiError(response.status)
            );
        }

        // Verify the saved global variable.

        const verified =
            await this.fetchVariable(
                config,
                language
            );

        if (verified.defaultValue !== message) {

            throw new Error(

                "Global variable update was submitted " +

                "but the saved value could not be verified."
            );
        }

        // Confirm that unrelated variable properties
        // were not changed.

        const preservedProperties = [

            "id",

            "name",

            "active",

            "agentEditable",

            "variableType",

            "reportable",

            "agentViewable",

            "sensitive"
        ];

        if (

            preservedProperties.some(property =>

                variable[property] !== verified[property]
            )
        ) {

            throw new Error(

                "Unexpected global variable configuration " +

                "change detected."
            );
        }

        console.log(

            `[Emergency Messages] ${language}: VERIFIED`
        );

        return verified;
    }

    // ==================================================
    // PREFLIGHT GLOBAL VARIABLE VALIDATION
    // ==================================================

    async preflightMessages(config) {

        const current =
            await Promise.all(

                this.languages.map(language =>

                    this.fetchVariable(
                        config,
                        language
                    )
                )
            );

        const changed =
            this.languages.filter(

                (language, index) =>

                    this.variableChanged(

                        this.variables[language],

                        current[index]
                    )
            );

        if (changed.length) {

            throw new Error(

                "Emergency announcements changed since loading: " +

                changed.map(language =>

                    this.languageLabels[language]

                ).join(", ") +

                ". Refresh and review the current announcements."
            );
        }

        return Object.fromEntries(

            this.languages.map((language, index) => [

                language,

                current[index]
            ])
        );
    }

    // ==================================================
    // SAVE AND VERIFY EMERGENCY MESSAGES
    // ==================================================

    async saveMessages(
        config,
        currentVariables,
        messages,
        progress
    ) {

        let updated = 0;

        let unchanged = 0;

        // Save only modified messages.
        //
        // Process sequentially so that a failed
        // update prevents subsequent PUT requests.

        for (const language of this.languages) {

            const current =
                currentVariables[language];

            const message =
                messages[language];

            if (current.defaultValue === message) {

                unchanged++;

                this.setStatus(

                    `status${language}`,

                    "Message unchanged.",

                    "success"
                );

                continue;
            }

            this.setStatus(

                `status${language}`,

                "Updating announcement..."
            );

            try {

                progress.messageWriteAttempted = true;

                const verified =

                    await this.putVariable(

                        config,

                        language,

                        current,

                        message
                    );

                this.variables[language] =
                    verified;

                currentVariables[language] =
                    verified;

                updated++;

                progress.messagesUpdated =
                    updated;

                this.setStatus(

                    `status${language}`,

                    "Announcement updated successfully.",

                    "success"
                );

            } catch (error) {

                this.setStatus(

                    `status${language}`,

                    error.message,

                    "error"
                );

                throw new Error(

                    `${this.languageLabels[language]} ` +

                    `announcement update failed: ${error.message}`
                );
            }
        }

        // Verify all three messages again, including
        // announcements that were not modified.

        this.setOverallStatus(
            "Verifying all emergency announcements..."
        );

        await this.verifyMessages(

            config,

            messages,

            currentVariables
        );

        progress.messagesVerified = true;

        return {

            updated,

            unchanged
        };
    }

    // ==================================================
    // VERIFY ALL EMERGENCY MESSAGES
    // ==================================================

    async verifyMessages(
        config,
        messages,
        expectedVariables
    ) {

        const results =
            await Promise.all(

                this.languages.map(language =>

                    this.fetchVariable(
                        config,
                        language
                    )
                )
            );

        for (let index = 0;
             index < this.languages.length;
             index++) {

            const language =
                this.languages[index];

            const variable =
                results[index];

            if (

                variable.defaultValue !==

                messages[language]
            ) {

                throw new Error(

                    `${this.languageLabels[language]} ` +

                    "announcement does not match the reviewed value."
                );
            }

            if (

                expectedVariables &&

                this.variableChanged(

                    expectedVariables[language],

                    variable
                )
            ) {

                throw new Error(

                    `${this.languageLabels[language]} ` +

                    "announcement configuration changed during verification."
                );
            }

            this.variables[language] =
                variable;

            this.setStatus(

                `status${language}`,

                "Announcement verified.",

                "success"
            );
        }

        console.log(
            "[Emergency Messages] All announcements verified"
        );
    }

    // ==================================================
    // BUILD OVERRIDE PUT PAYLOAD
    // ==================================================

    buildOverridePayload(
        fresh,
        selectedName,
        intent,
        schedule
    ) {

        return {

            id:
                fresh.id,

            name:
                fresh.name,

            description:
                fresh.description,

            timezone:
                fresh.timezone,

            overrides:

                fresh.overrides.map(entry => {

                    // Preserve every unrelated entry.

                    if (entry.name !== selectedName) {

                        return entry;
                    }

                    // Disabling changes only workingHours.
                    // Preserve type, schedule and frequency.

                    if (!intent.workingHours) {

                        return {

                            ...entry,

                            workingHours: false
                        };
                    }

                    // Enabling updates status, type
                    // and activation schedule.

                    return {

                        ...entry,

                        workingHours: true,

                        type:
                            intent.type,

                        startDateTime:
                            schedule.startDateTime,

                        endDateTime:
                            schedule.endDateTime
                    };
                })
        };
    }

    // ==================================================
    // PUT OVERRIDE CONFIGURATION
    // ==================================================

    async putOverride(config, payload) {

        const response = await fetch(config.url, {

            method: "PUT",

            redirect: "error",

            headers:
                this.getHeaders(config.accessToken),

            body:
                JSON.stringify(payload)
        });

        console.log(

            "[Override Configuration] PUT",

            response.status
        );

        if (!response.ok) {

            throw new Error(

                "Override update failed. " +

                this.getApiError(response.status)
            );
        }

        // Retrieve the stored configuration
        // after submitting the PUT.

        const verified =
            await this.fetchOverride(config);

        const actual = {

            id:
                verified.id,

            name:
                verified.name,

            description:
                verified.description,

            timezone:
                verified.timezone,

            overrides:
                verified.overrides
        };

        // Verify the complete parent configuration,
        // including unrelated override entries.

        if (

            !this.configurationsEqual(
                payload,
                actual
            )
        ) {

            throw new Error(

                "The saved override configuration differs " +

                "from the requested configuration."
            );
        }

        console.log(
            "[Override Configuration] PUT VERIFIED"
        );

        return verified;
    }

    // ==================================================
    // CONFIRMATION MESSAGE
    // ==================================================

    buildConfirmation(
        selectedName,
        intent,
        needsMessages
    ) {

        if (!intent.workingHours) {

            return (

                `Disable override "${selectedName}"?\n\n` +

                "The existing schedule and override type " +

                "will be preserved."
            );
        }

        const type =

            intent.type === "NON_WORKING_HOURS"

                ? "Force Closed"

                : "Force Open";

        let confirmation =

            `Enable override "${selectedName}"?\n\n` +

            `Override type: ${type}\n`;

        if (intent.method === "EOD") {

            confirmation +=

                "Start: Immediately upon update\n" +

                "End: Today at 11:59 PM\n";

        } else if (intent.method === "END_TIME") {

            confirmation +=

                "Start: Immediately upon update\n" +

                `End: Today at ${this.formatTime(intent.immediateEndTime)}\n`;

        } else {

            confirmation +=

                `Start: ${this.formatDateTime(intent.startDateTime)}\n` +

                `End: ${this.formatDateTime(intent.endDateTime)}\n`;
        }

        confirmation +=

            `Time zone: ${this.overrideConfig.timezone}\n\n`;

        if (needsMessages) {

            confirmation +=

                "Modified emergency announcements will be " +

                "saved immediately and all three announcements " +

                "will be verified before the override is updated.\n\n" +

                "Announcement changes may affect other calls " +

                "using these shared global variables.\n\n";
        }

        confirmation +=

            "This update may affect live call routing.";

        return confirmation;
    }

    // ==================================================
    // COORDINATED UPDATE WORKFLOW
    // ==================================================

    async updateConfiguration() {

        if (

            this.busy ||

            !this.overrideConfig ||

            !this.getSelectedOverride() ||

            this.el("updateButton").disabled
        ) {

            return;
        }

        const originalConfig =
            this.overrideConfig;

        const selectedName =
            this.selectedOverrideName;

        const selectedEntry =
            this.getSelectedOverride();

        if (!this.isEditable(selectedEntry)) {

            this.setOverallStatus(

                "This override configuration cannot be edited.",

                "error"
            );

            return;
        }

        const needsMessages =
            this.requiresMessages();

        let intent;

        let messages;

        // ----------------------------------------------
        // STEP 1 - VALIDATE USER INPUT
        // ----------------------------------------------

        try {

            intent =
                this.getActivationIntent();

            if (intent.workingHours) {

                this.calculateSchedule(

                    intent,

                    originalConfig.timezone
                );
            }

            if (needsMessages) {

                messages =
                    this.getMessages();

                this.validateMessages(messages);
            }

        } catch (error) {

            this.setOverallStatus(

                error.message,

                "error"
            );

            return;
        }

        // ----------------------------------------------
        // STEP 2 - CONFIRM UPDATE
        // ----------------------------------------------

        if (

            !window.confirm(

                this.buildConfirmation(

                    selectedName,

                    intent,

                    needsMessages
                )
            )
        ) {

            return;
        }

        this.busy = true;

        this.syncUI();

        this.el("updateButton").textContent =
            "Updating...";

        const progress = {

            messageWriteAttempted: false,

            messagesUpdated: 0,

            messagesVerified: false,

            overrideWriteAttempted: false,

            overrideVerified: false
        };

        let messageResult = {

            updated: 0,

            unchanged: 0
        };

        try {

            // ------------------------------------------
            // STEP 3 - PREFLIGHT OVERRIDE CONFIGURATION
            // ------------------------------------------

            this.setOverallStatus(

                "Checking current override configuration..."
            );

            const overrideConnection =
                this.getOverrideConfiguration();

            let freshOverride =

                await this.fetchOverride(
                    overrideConnection
                );

            if (

                !this.configurationsEqual(

                    originalConfig,

                    freshOverride
                )
            ) {

                throw new Error(

                    "Override configuration changed since loading. " +

                    "Refresh before updating."
                );
            }

            let variableConnection;

            let currentVariables;

            // ------------------------------------------
            // STEP 4 - PREFLIGHT EMERGENCY MESSAGES
            // ------------------------------------------

            if (needsMessages) {

                this.setOverallStatus(

                    "Checking current emergency announcements..."
                );

                variableConnection =
                    this.getVariableConfiguration();

                currentVariables =

                    await this.preflightMessages(
                        variableConnection
                    );
            }

            // Revalidate the schedule before making
            // any global variable changes.

            if (intent.workingHours) {

                this.calculateSchedule(

                    intent,

                    freshOverride.timezone
                );
            }

            // ------------------------------------------
            // STEP 5 - SAVE AND VERIFY MESSAGES
            // ------------------------------------------

            if (needsMessages) {

                this.setOverallStatus(

                    "Saving and verifying emergency announcements..."
                );

                messageResult =

                    await this.saveMessages(

                        variableConnection,

                        currentVariables,

                        messages,

                        progress
                    );
            }

            // ------------------------------------------
            // STEP 6 - RECHECK OVERRIDE CONFIGURATION
            // ------------------------------------------

            this.setOverallStatus(

                "Rechecking override configuration..."
            );

            freshOverride =

                await this.fetchOverride(
                    overrideConnection
                );

            if (

                !this.configurationsEqual(

                    originalConfig,

                    freshOverride
                )
            ) {

                throw new Error(

                    "Override configuration changed during the update. " +

                    "Refresh before attempting another update."
                );
            }

            // ------------------------------------------
            // STEP 7 - FINAL MESSAGE VERIFICATION
            // ------------------------------------------

            if (needsMessages) {

                this.setOverallStatus(

                    "Performing final announcement verification..."
                );

                await this.verifyMessages(

                    variableConnection,

                    messages,

                    currentVariables
                );

                progress.messagesVerified = true;
            }

            // ------------------------------------------
            // STEP 8 - CALCULATE FINAL TIMESTAMPS
            // ------------------------------------------

            // Immediate activation timestamps are
            // calculated only after message updates
            // and verification are complete.

            const schedule =

                intent.workingHours

                    ? this.calculateSchedule(

                        intent,

                        freshOverride.timezone
                    )

                    : null;

            const payload =

                this.buildOverridePayload(

                    freshOverride,

                    selectedName,

                    intent,

                    schedule
                );

            // Final safeguard:
            // Never submit an Emergency Force Closed
            // override without verified announcements.

            if (

                needsMessages &&

                !progress.messagesVerified
            ) {

                throw new Error(

                    "Emergency announcements have not been verified."
                );
            }

            // ------------------------------------------
            // STEP 9 - UPDATE OVERRIDE CONFIGURATION
            // ------------------------------------------

            this.setOverallStatus(

                "Updating override configuration..."
            );

            console.log(

                "[Override Configuration] Submitting update",

                {

                    overrideName:
                        selectedName,

                    enabled:
                        intent.workingHours,

                    type:
                        intent.type,

                    activationMethod:
                        intent.method,

                    schedule,

                    messagesVerified:
                        progress.messagesVerified
                }
            );

            progress.overrideWriteAttempted = true;

            const verified =

                await this.putOverride(

                    overrideConnection,

                    payload
                );

            progress.overrideVerified = true;

            // ------------------------------------------
            // STEP 10 - REFRESH VERIFIED CONFIGURATION
            // ------------------------------------------

            const verifiedVariables =
                { ...this.variables };

            this.populateOverrides(

                verified,

                selectedName
            );

            // Restore verified messages without
            // performing unnecessary additional GETs.

            if (needsMessages) {

                this.variables =
                    verifiedVariables;

                this.messagesLoaded = true;

                for (const language of this.languages) {

                    this.el(`message${language}`).value =

                        this.variables[language].defaultValue ?? "";

                    this.updateCounter(language);

                    this.setStatus(

                        `status${language}`,

                        "Announcement verified.",

                        "success"
                    );
                }

                this.setStatus(

                    "messageLoadStatus",

                    "All emergency announcements verified.",

                    "success"
                );
            }

            // Display the verified saved schedule after
            // updating instead of proposing a new
            // immediate activation.

            if (intent.workingHours) {

                this.setRadio(

                    "activationMethod",

                    "MANUAL"
                );

                this.initialDraft =
                    this.captureFormState();
            }

            this.resetReview();

            // ------------------------------------------
            // STEP 11 - SUCCESS STATUS
            // ------------------------------------------

            let successMessage;

            if (!intent.workingHours) {

                successMessage =

                    `Override "${selectedName}" ` +

                    "disabled successfully.";

            } else {

                successMessage =

                    `Override "${selectedName}" ` +

                    "updated and verified successfully. " +

                    `Start: ${this.formatDateTime(schedule.startDateTime)}. ` +

                    `End: ${this.formatDateTime(schedule.endDateTime)}.`;

                if (needsMessages) {

                    successMessage +=

                        ` Announcements: ${messageResult.updated} updated, ` +

                        `${messageResult.unchanged} unchanged.`;
                }
            }

            this.setOverallStatus(

                successMessage,

                "success"
            );

            console.log(

                "[Emergency Override V10] Update completed",

                progress
            );

        } catch (error) {

            // ------------------------------------------
            // FAILURE HANDLING
            // ------------------------------------------

            console.error(

                "[Emergency Override V10] Update failed",

                {

                    error: error.message,

                    progress
                }
            );

            let failureMessage =
                error.message;

            if (!progress.overrideWriteAttempted) {

                failureMessage +=

                    " No override configuration update was submitted.";

            } else if (!progress.overrideVerified) {

                failureMessage +=

                    " The override update was submitted but " +

                    "could not be verified. Check the saved " +

                    "configuration before retrying.";
            }

            if (progress.messageWriteAttempted) {

                failureMessage +=

                    " One or more announcement changes may " +

                    "already have been saved.";

                if (progress.messagesUpdated > 0) {

                    failureMessage +=

                        ` ${progress.messagesUpdated} announcement(s) ` +

                        "were individually verified.";
                }
            }

            if (progress.messagesVerified) {

                failureMessage +=

                    " All three announcements passed verification " +

                    "at an earlier step in this update.";
            }

            failureMessage +=

                " Refresh to retrieve the current configuration.";

            // Force a refresh after an unsuccessful
            // coordinated update. Do not permit retry
            // against stale configuration.

            this.overrideConfig = null;

            this.messagesLoaded = false;

            this.resetReview();

            this.setOverallStatus(

                failureMessage,

                "error"
            );

        } finally {

            this.busy = false;

            this.el("updateButton").textContent =

                "Update Override Configuration";

            this.syncUI();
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

        "[Emergency Override V10] Component registered"
    );
}
