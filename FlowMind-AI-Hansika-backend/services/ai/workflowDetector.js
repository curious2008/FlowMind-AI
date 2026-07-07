/**
 * services/ai/workflowDetector.js
 *
 * Determines which enterprise workflow should execute based on a business
 * command and previously extracted information. Generic by design — supports
 * current and future workflows without architectural changes.
 *
 * Uses aiEngine exclusively; never imports Gemini directly.
 */

"use strict";

const aiEngine = require("./aiEngine");
const { AIValidationError, AIResponseError } = require("./aiErrors");
const {
  generateRequestId,
  logExecutionStart,
  logExecutionSuccess,
  logExecutionFailure,
} = require("./aiLogger");

// ─── Workflow Catalog ─────────────────────────────────────────────────────────

/** @type {Readonly<Record<string, string>>} */
const WORKFLOW_CATALOG = Object.freeze({
  employee_onboarding: "Employee Onboarding",
  leave_management: "Leave Management",
  payroll_processing: "Payroll Processing",
  recruitment: "Recruitment",
  it_asset_management: "Asset Management",
  procurement: "Procurement Approval",
  finance_approval: "Finance Approval",
  meeting_scheduling: "Meeting Automation",
  it_service_request: "IT Service Request",
  general_task_automation: "General Task Automation",
  unknown: "Unknown",
});

/** @type {readonly string[]} */
const SUPPORTED_WORKFLOWS = Object.freeze(Object.keys(WORKFLOW_CATALOG));

const DETECTION_GENERATION_CONFIG = Object.freeze({
  temperature: 0.1,
  topP: 0.9,
  maxOutputTokens: 1024,
});

// ─── Intent Helper Mapping ───────────────────────────────────────────────────

/**
 * Maps a natural language intent or workflow name to our catalog keys.
 * @param {string} intent 
 * @param {string} workflowName 
 * @returns {string}
 */
const mapIntentToWorkflowKey = (intent, workflowName) => {
  const normIntent = String(intent || "").replace(/[^a-zA-Z]/g, "").toLowerCase();
  const normName = String(workflowName || "").replace(/[^a-zA-Z]/g, "").toLowerCase();

  if (normIntent.includes("onboarding") || normName.includes("onboarding")) {
    return "employee_onboarding";
  }
  if (normIntent.includes("leave") || normName.includes("leave")) {
    return "leave_management";
  }
  if (normIntent.includes("payroll") || normName.includes("payroll")) {
    return "payroll_processing";
  }
  if (normIntent.includes("recruit") || normName.includes("recruit")) {
    return "recruitment";
  }
  if (normIntent.includes("asset") || normName.includes("asset") || normIntent.includes("itasset") || normName.includes("itasset")) {
    return "it_asset_management";
  }
  if (normIntent.includes("procure") || normName.includes("procure")) {
    return "procurement";
  }
  if (normIntent.includes("finance") || normName.includes("finance")) {
    return "finance_approval";
  }
  if (normIntent.includes("meeting") || normName.includes("meeting") || normIntent.includes("schedul") || normName.includes("schedul") || normIntent.includes("automat") || normName.includes("automat")) {
    return "meeting_scheduling";
  }
  if (normIntent.includes("itservice") || normName.includes("itservice") || normIntent.includes("service") || normName.includes("service")) {
    return "it_service_request";
  }
  if (normIntent.includes("task") || normName.includes("task") || normIntent.includes("assign") || normName.includes("assign") || normIntent.includes("general") || normName.includes("general")) {
    return "general_task_automation";
  }
  
  return "unknown";
};

// ─── Prompt ───────────────────────────────────────────────────────────────────

/**
 * Build the system prompt for workflow detection.
 * @param {string} command
 * @param {object} extractedInformation
 * @returns {string}
 */
const buildDetectionPrompt = (command, extractedInformation) => `You are an enterprise intent and workflow classification engine for FlowMind AI.

Classify the user's natural language command into the correct business process.

WORKFLOW INTENTS:
1. EmployeeOnboarding: For hiring new employees, setting up their details, registering new staff, onboarding them. (Key: employee_onboarding)
2. LeaveManagement: For requesting leave, PTO, vacation, time off, approving leave. (Key: leave_management)
3. PayrollProcessing: For calculating salary, generating payroll, processing payslips, bank salary transfers. (Key: payroll_processing)
4. Recruitment: For hiring pipelines, interview scheduling, sourcing candidates, job postings, candidate offers. (Key: recruitment)
5. ITAssetManagement: For allocating laptops, IT hardware requests, assigning software/devices. (Key: it_asset_management)
6. Procurement: For ordering supplies, vendor bidding, purchasing equipment. (Key: procurement)
7. FinanceApproval: For purchase requests, expense claims, invoice approvals, budget releases. (Key: finance_approval)
8. MeetingScheduling: For booking rooms, coordinating calendar invites, scheduling syncs, meeting automation. (Key: meeting_scheduling)
9. ITServiceRequest: For technical requests, support tickets, account setup or resets. (Key: it_service_request)
10. GeneralTaskAutomation: For general task automation, tracking assignees, todo items. (Key: general_task_automation)

RULES:
- Return ONLY valid JSON. No markdown code fences, no preamble, no tailing explanation.
- Choose the most matching workflow intent.
- Ensure confidence is between 0 and 1 (e.g. 0.98).
- Ensure reasoning is a short explanation of why the intent matches.
- If the request does not match any of these intents, return "Unknown" for intent and workflow, with a lower confidence.

Required JSON shape:
{
  "intent": "EmployeeOnboarding",
  "confidence": 0.98,
  "reason": "Hiring a new employee",
  "workflow": "Employee Onboarding"
}

Business command:
"""${command}"""

Extracted information:
${JSON.stringify(extractedInformation, null, 2)}`;

// ─── Validation Helpers ─────────────────────────────────────────────────────────

/**
 * Validate detectWorkflow input parameters.
 * @param {unknown} input
 * @returns {{ command: string, extractedInformation: object }}
 */
const validateInput = (input) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new AIValidationError("Input must be a plain object.", { field: "input" });
  }

  if (typeof input.command !== "string" || input.command.trim() === "") {
    throw new AIValidationError("command must be a non-empty string.", { field: "command" });
  }

  if (
    !input.extractedInformation
    || typeof input.extractedInformation !== "object"
    || Array.isArray(input.extractedInformation)
  ) {
    throw new AIValidationError("extractedInformation must be a plain object.", {
      field: "extractedInformation",
    });
  }

  return {
    command: input.command.trim(),
    extractedInformation: input.extractedInformation,
  };
};

/**
 * Validate workflow identifier.
 * @param {unknown} workflow
 */
const validateWorkflow = (workflow) => {
  if (typeof workflow !== "string" || workflow.trim() === "") {
    throw new AIValidationError("workflow must be a non-empty string.", {
      field: "workflow",
      received: workflow,
    });
  }

  if (!SUPPORTED_WORKFLOWS.includes(workflow.trim())) {
    throw new AIValidationError("workflow must be a supported workflow identifier.", {
      field: "workflow",
      received: workflow,
      supportedWorkflows: SUPPORTED_WORKFLOWS,
    });
  }
};

/**
 * Validate confidence field.
 * @param {unknown} confidence
 */
const validateConfidence = (confidence) => {
  if (typeof confidence !== "number" || !Number.isFinite(confidence)) {
    throw new AIValidationError("confidence must be a finite number.", {
      field: "confidence",
      received: confidence,
    });
  }

  if (confidence < 0 || confidence > 1) {
    throw new AIValidationError("confidence must be between 0 and 1 inclusive.", {
      field: "confidence",
      received: confidence,
    });
  }
};

/**
 * Validate the full workflow detection result structure.
 * @param {unknown} result
 * @returns {object}
 */
const validateDetectionResult = (result) => {
  if (!result || typeof result !== "object" || Array.isArray(result)) {
    throw new AIValidationError("Detection result must be a plain object.", {
      field: "result",
      received: result,
    });
  }

  const rawIntent = result.intent || result.workflow || "";
  const rawWorkflow = result.workflow || result.intent || "";
  const confidence = result.confidence ?? 0.0;
  const reasoning = result.reason || result.reasoning || "";

  const workflowKey = mapIntentToWorkflowKey(rawIntent, rawWorkflow);

  validateWorkflow(workflowKey);
  validateConfidence(confidence);

  return {
    workflow: workflowKey,
    displayName: WORKFLOW_CATALOG[workflowKey],
    confidence: confidence,
    reasoning: reasoning.trim(),
    intent: rawIntent,
    reason: reasoning.trim(),
  };
};

// ─── Response Parsing ───────────────────────────────────────────────────────────

/**
 * Strip markdown code fences from an AI response.
 * @param {string} content
 * @returns {string}
 */
const stripCodeFences = (content) => {
  const trimmed = content.trim();

  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }

  return trimmed;
};

/**
 * Parse JSON content from an AI response.
 * @param {string} content
 * @returns {object}
 */
const parseJsonResponse = (content) => {
  if (!content || typeof content !== "string") {
    throw new AIResponseError("AI response content is empty or invalid.", {
      field: "content",
    });
  }

  const sanitized = stripCodeFences(content);

  try {
    return JSON.parse(sanitized);
  } catch (error) {
    throw new AIResponseError("Failed to parse AI response as JSON.", {
      cause: error instanceof Error ? error.message : String(error),
      preview: sanitized.slice(0, 200),
    });
  }
};

/**
 * Map an aiEngine failure envelope to a thrown AIError.
 * @param {object} response
 */
const throwEngineFailure = (response) => {
  const errorPayload = response.error || {};
  const message = errorPayload.message || "AI engine execution failed.";
  const code = errorPayload.code;

  if (code === "AI_VALIDATION_ERROR") {
    throw new AIValidationError(message, errorPayload.details || {});
  }

  throw new AIResponseError(message, errorPayload.details || {});
};

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Detect which enterprise workflow should execute for a business command.
 *
 * @param {object} input
 * @param {string} input.command - Original business command
 * @param {object} input.extractedInformation - Structured data from information extraction
 * @returns {Promise<{
 *   workflow: string,
 *   displayName: string,
 *   confidence: number,
 *   reasoning: string,
 *   intent: string,
 *   reason: string
 * }>}
 */
const detectWorkflow = async (input) => {
  const { command, extractedInformation } = validateInput(input);
  const requestId = generateRequestId();

  logExecutionStart(requestId, {
    module: "workflowDetector",
    commandLength: command.length,
  });

  try {
    const response = await aiEngine.execute({
      prompt: buildDetectionPrompt(command, extractedInformation),
      requestId,
      generationConfig: DETECTION_GENERATION_CONFIG,
    });

    if (!response.success) {
      throwEngineFailure(response);
    }

    const parsed = parseJsonResponse(response.data.content);
    const result = validateDetectionResult(parsed);

    logExecutionSuccess(requestId, {
      module: "workflowDetector",
      workflow: result.workflow,
      confidence: result.confidence,
      usage: response.usage,
    });

    return result;
  } catch (error) {
    logExecutionFailure(requestId, {
      module: "workflowDetector",
      code: error.code,
      message: error.message,
    });

    throw error;
  }
};

module.exports = {
  detectWorkflow,
};
