/**
 * services/ai/analyticsAgent.js
 *
 * Analytics Agent evaluates workflow complexity, computes metrics, and updates dashboard models.
 */

"use strict";

const aiEngine = require("./aiEngine");
const { AIValidationError } = require("./aiErrors");
const { generateRequestId, logExecutionStart, logExecutionSuccess, logExecutionFailure } = require("./aiLogger");

const ANALYTICS_GENERATION_CONFIG = Object.freeze({
  temperature: 0.1,
  topP: 0.9,
  maxOutputTokens: 512,
});

const buildAnalyticsPrompt = (workflow, extractedInformation) => `You are an enterprise analytics assessment agent for FlowMind AI.

Assess execution time and complexity metrics for this starting workflow.

RULES:
- Return ONLY valid JSON. No explanations, no markdown code fences.
- Return expectedExecutionTimeMinutes as a positive integer.
- Return complexityScore as an integer between 1 and 100.
- Return activeWorkflowsIncrement as 1.
- Return pendingApprovalsIncrement as 1.

Required JSON shape:
{
  "workflow": "string",
  "metrics": {
    "expectedExecutionTimeMinutes": 0,
    "complexityScore": 0,
    "activeWorkflowsIncrement": 1,
    "pendingApprovalsIncrement": 1
  }
}

Workflow:
"""${workflow}"""

Extracted information:
${JSON.stringify(extractedInformation, null, 2)}`;

const evaluateAnalytics = async (input) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new AIValidationError("Input must be a plain object.", { field: "input" });
  }

  const { workflow, extractedInformation } = input;
  const requestId = generateRequestId();

  logExecutionStart(requestId, {
    module: "analyticsAgent",
    workflow,
  });

  try {
    const response = await aiEngine.execute({
      prompt: buildAnalyticsPrompt(workflow, extractedInformation),
      requestId,
      generationConfig: ANALYTICS_GENERATION_CONFIG,
    });

    if (!response.success) {
      throw new Error(response.error?.message || "AI execution failed");
    }

    const trimmed = response.data.content.trim();
    const cleanJson = trimmed.startsWith("```") ? trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)[1].trim() : trimmed;
    const parsed = JSON.parse(cleanJson);

    logExecutionSuccess(requestId, {
      module: "analyticsAgent",
      workflow,
      complexityScore: parsed.metrics?.complexityScore || 0,
    });

    return parsed;
  } catch (error) {
    logExecutionFailure(requestId, {
      module: "analyticsAgent",
      code: error.code || "AI_ERROR",
      message: error.message,
    });
    // Fallback analytics metrics
    return {
      workflow,
      metrics: {
        expectedExecutionTimeMinutes: 1440,
        complexityScore: 50,
        activeWorkflowsIncrement: 1,
        pendingApprovalsIncrement: 1
      }
    };
  }
};

module.exports = {
  evaluateAnalytics,
};
