/**
 * services/ai/approvalAgent.js
 *
 * Approval Agent determines required approval levels and structures for a workflow based on context.
 */

"use strict";

const aiEngine = require("./aiEngine");
const { AIValidationError } = require("./aiErrors");
const { generateRequestId, logExecutionStart, logExecutionSuccess, logExecutionFailure } = require("./aiLogger");

const APPROVAL_GENERATION_CONFIG = Object.freeze({
  temperature: 0.1,
  topP: 0.9,
  maxOutputTokens: 1024,
});

const buildApprovalPrompt = (workflow, extractedInformation) => `You are an enterprise approval routing agent for FlowMind AI.

Determine the required approvals for the following workflow based on the business context.

RULES:
- Return ONLY valid JSON. No explanations, no markdown code fences.
- Return the required approvals in order. Typical roles include: Reporting Manager, Department Head, HR Admin, IT Director, CFO, Procurement Manager.
- Ensure status is set to "Pending".

Required JSON shape:
{
  "workflow": "string",
  "approvals": [
    {
      "role": "string",
      "description": "string",
      "status": "Pending"
    }
  ]
}

Workflow:
"""${workflow}"""

Extracted information:
${JSON.stringify(extractedInformation, null, 2)}`;

const analyzeApprovals = async (input) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new AIValidationError("Input must be a plain object.", { field: "input" });
  }

  const { workflow, extractedInformation } = input;
  const requestId = generateRequestId();

  logExecutionStart(requestId, {
    module: "approvalAgent",
    workflow,
  });

  try {
    const response = await aiEngine.execute({
      prompt: buildApprovalPrompt(workflow, extractedInformation),
      requestId,
      generationConfig: APPROVAL_GENERATION_CONFIG,
    });

    if (!response.success) {
      throw new Error(response.error?.message || "AI execution failed");
    }

    const trimmed = response.data.content.trim();
    const cleanJson = trimmed.startsWith("```") ? trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)[1].trim() : trimmed;
    const parsed = JSON.parse(cleanJson);

    logExecutionSuccess(requestId, {
      module: "approvalAgent",
      workflow,
      approvalCount: parsed.approvals?.length || 0,
    });

    return parsed;
  } catch (error) {
    logExecutionFailure(requestId, {
      module: "approvalAgent",
      code: error.code || "AI_ERROR",
      message: error.message,
    });
    // Fallback static approvals matching workflow
    let approvals = [{ role: "Reporting Manager", description: "Standard manager review and approval", status: "Pending" }];
    if (workflow === "finance_approval" || workflow === "procurement") {
      approvals.push({ role: "CFO", description: "Finance audit and budget sign-off", status: "Pending" });
    } else if (workflow === "employee_onboarding" || workflow === "leave_management") {
      approvals.push({ role: "HR Admin", description: "Human Resources compliance sign-off", status: "Pending" });
    }
    return { workflow, approvals };
  }
};

module.exports = {
  analyzeApprovals,
};
