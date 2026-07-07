/**
 * services/ai/notificationAgent.js
 *
 * Notification Agent generates initial system/department notifications for a starting workflow.
 */

"use strict";

const aiEngine = require("./aiEngine");
const { AIValidationError } = require("./aiErrors");
const { generateRequestId, logExecutionStart, logExecutionSuccess, logExecutionFailure } = require("./aiLogger");

const NOTIFICATION_GENERATION_CONFIG = Object.freeze({
  temperature: 0.2,
  topP: 0.9,
  maxOutputTokens: 1024,
});

const buildNotificationPrompt = (workflow, extractedInformation) => `You are an enterprise system notification agent for FlowMind AI.

Generate initial notifications that should be sent when this workflow starts.

RULES:
- Return ONLY valid JSON. No explanations, no markdown code fences.
- Return an array of notifications. Ensure each notification message is concise, informative, and mentions relevant context.
- Use dynamic timestamp placeholder "={{$now.toISO()}}" or a hardcoded current timestamp.

Required JSON shape:
{
  "workflow": "string",
  "notifications": [
    {
      "message": "string",
      "department": "string | null",
      "status": "Info | Warning | Success",
      "timestamp": "string"
    }
  ]
}

Workflow:
"""${workflow}"""

Extracted information:
${JSON.stringify(extractedInformation, null, 2)}`;

const generateNotifications = async (input) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new AIValidationError("Input must be a plain object.", { field: "input" });
  }

  const { workflow, extractedInformation } = input;
  const requestId = generateRequestId();

  logExecutionStart(requestId, {
    module: "notificationAgent",
    workflow,
  });

  try {
    const response = await aiEngine.execute({
      prompt: buildNotificationPrompt(workflow, extractedInformation),
      requestId,
      generationConfig: NOTIFICATION_GENERATION_CONFIG,
    });

    if (!response.success) {
      throw new Error(response.error?.message || "AI execution failed");
    }

    const trimmed = response.data.content.trim();
    const cleanJson = trimmed.startsWith("```") ? trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)[1].trim() : trimmed;
    const parsed = JSON.parse(cleanJson);

    logExecutionSuccess(requestId, {
      module: "notificationAgent",
      workflow,
      notificationCount: parsed.notifications?.length || 0,
    });

    return parsed;
  } catch (error) {
    logExecutionFailure(requestId, {
      module: "notificationAgent",
      code: error.code || "AI_ERROR",
      message: error.message,
    });
    // Fallback notifications
    const targetName = extractedInformation.employeeName || "System";
    return {
      workflow,
      notifications: [
        {
          message: `Workflow ${workflow} has been successfully initialized for candidate/employee ${targetName}.`,
          department: null,
          status: "Info",
          timestamp: new Date().toISOString()
        }
      ]
    };
  }
};

module.exports = {
  generateNotifications,
};
