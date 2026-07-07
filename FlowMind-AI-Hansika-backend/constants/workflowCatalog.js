/**
 * constants/workflowCatalog.js
 *
 * Centralized workflow catalog for FlowMind AI.
 * Defines supported enterprise workflows, their departments, steps, duration, and status.
 */

"use strict";

const WORKFLOW_CATALOG = [
  {
    id: "employee_onboarding",
    workflow_name: "Employee Onboarding",
    description: "End-to-end employee onboarding process including HR verification, document validation, manager approval, IT hardware/software provisioning, orientation scheduling, and final system integration.",
    departments: ["HR", "IT", "Finance", "Admin", "Manager"],
    estimated_steps: [
      { name: "HR Verification", desc: "Initial profile and eligibility check" },
      { name: "Document Upload", desc: "Employee uploads required documents" },
      { name: "AI Verification", desc: "AI validates document authenticity" },
      { name: "Manager Approval", desc: "Department manager reviews and approves" },
      { name: "IT Setup", desc: "Laptop, accounts, and tools provisioned" },
      { name: "Orientation", desc: "Company culture and policy orientation" },
      { name: "Completed", desc: "Onboarding process finalized" }
    ],
    estimated_duration: "7-10 business days",
    status: "Active",
    implemented: true
  },
  {
    id: "leave_management",
    workflow_name: "Leave Management",
    description: "Request, review, and approve employee leave or time-off. Integrates with reporting manager approval flows, department calendar sync, and payroll balance updates.",
    departments: ["Manager", "HR"],
    estimated_steps: [
      { name: "Leave Request Submission", desc: "Employee submits leave details (dates, type, reason)" },
      { name: "Manager Review", desc: "Reporting Manager reviews and approves/rejects" },
      { name: "Payroll Validation", desc: "HR/Payroll verifies leave balance and updates logs" },
      { name: "Calendar Sync", desc: "Automatic update of team calendars and out-of-office notifications" }
    ],
    estimated_duration: "1-2 business days",
    status: "Active",
    implemented: true
  },
  {
    id: "payroll_processing",
    workflow_name: "Payroll Processing",
    description: "Automate monthly salary calculations, tax deductions, payslip generation, and direct bank transfers for employees.",
    departments: ["Finance", "HR"],
    estimated_steps: [
      { name: "Attendance & Leave Sync", desc: "Aggregate hours worked, unpaid leaves, and overtime" },
      { name: "Salary Calculation", desc: "Calculate base salary, allowances, and variables" },
      { name: "Tax & Deduction Processing", desc: "Process PF, professional tax, and income tax withholdings" },
      { name: "Payslip Generation", desc: "Generate and securely email digital payslips" },
      { name: "Bank Transfer", desc: "Trigger bulk transfer file processing for salary release" }
    ],
    estimated_duration: "3-5 business days",
    status: "Active",
    implemented: true
  },
  {
    id: "recruitment",
    workflow_name: "Recruitment",
    description: "Track candidate lifecycle from job posting, resume screening, technical interviews, background checks to generating the job offer.",
    departments: ["HR", "Manager", "Finance"],
    estimated_steps: [
      { name: "Requisition Approval", desc: "Hiring Manager requests position opening, approved by Finance" },
      { name: "Sourcing & Screening", desc: "Post to job boards, screen incoming resumes using AI screening" },
      { name: "Interview Stages", desc: "Schedule and conduct HR, technical, and leadership interviews" },
      { name: "Offer Generation", desc: "Formulate compensation packages and generate digital offer letters" }
    ],
    estimated_duration: "15-30 business days",
    status: "Active",
    implemented: true
  },
  {
    id: "it_asset_management",
    workflow_name: "Asset Management",
    description: "Request, allocate, track, and retrieve hardware assets like laptops, mobile phones, monitor screens, and security keys.",
    departments: ["IT", "Admin"],
    estimated_steps: [
      { name: "Asset Request", desc: "Employee or Manager submits asset allocation request" },
      { name: "IT Approval", desc: "IT admin reviews inventory levels and approves allocation" },
      { name: "Device Assignment", desc: "Assign serial number, configure OS, and install security agents" },
      { name: "Inventory Update", desc: "Update asset register database and assign custody to employee" }
    ],
    estimated_duration: "2-4 business days",
    status: "Active",
    implemented: true
  },
  {
    id: "procurement",
    workflow_name: "Procurement Approval",
    description: "Purchase raw materials, office supplies, or software licenses. Includes purchase requests, vendor selection, PO generation, and delivery tracking.",
    departments: ["Manager", "Finance", "Procurement"],
    estimated_steps: [
      { name: "Purchase Request", desc: "Submit request with specifications and quantity" },
      { name: "Vendor Selection & Bidding", desc: "Request quotes from approved vendors and compare" },
      { name: "Purchase Order Release", desc: "Generate and send Purchase Order to vendor" },
      { name: "Goods Receipt & Matching", desc: "Verify items received against PO and log invoice details" }
    ],
    estimated_duration: "5-10 business days",
    status: "Active",
    implemented: true
  },
  {
    id: "finance_approval",
    workflow_name: "Finance Approval",
    description: "Manage purchase requisitions, expense claims, vendor payments, and budget adjustments with multi-level approval chains.",
    departments: ["Manager", "Finance"],
    estimated_steps: [
      { name: "Claim Submission", desc: "Employee uploads bills/invoices and specifies project budget code" },
      { name: "Manager Approval", desc: "Manager reviews compliance with expense policies" },
      { name: "Finance Audit", desc: "Finance team checks tax details and receipts" },
      { name: "Reimbursement Release", desc: "Release payment via accounts payable run" }
    ],
    estimated_duration: "3-7 business days",
    status: "Active",
    implemented: true
  },
  {
    id: "meeting_scheduling",
    workflow_name: "Meeting Automation",
    description: "Coordinate dates, timezones, room bookings, and calendar invitations across teams or external candidates.",
    departments: ["Admin", "All Departments"],
    estimated_steps: [
      { name: "Meeting Request", desc: "Specify agenda, required participants, duration, and range of dates" },
      { name: "Calendar Check", desc: "AI checks calendar availability for all invitees" },
      { name: "Room & Link Booking", desc: "Book physical conference room or create online meeting link" },
      { name: "Invitation Send", desc: "Send email invites with calendar attachments and agenda notes" }
    ],
    estimated_duration: "1-2 hours",
    status: "Active",
    implemented: true
  },
  {
    id: "it_service_request",
    workflow_name: "IT Service Request",
    description: "Request technical support, account access, password resets, or software installation from the internal IT team.",
    departments: ["IT"],
    estimated_steps: [
      { name: "Request Submission", desc: "Employee submits technical request description" },
      { name: "IT Diagnosis", desc: "IT agent assesses and triages request priority" },
      { name: "Resolution Execution", desc: "IT solves request (resets credentials/installs software)" },
      { name: "Feedback Capture", desc: "Employee confirms ticket resolution" }
    ],
    estimated_duration: "1-2 business days",
    status: "Active",
    implemented: true
  },
  {
    id: "general_task_automation",
    workflow_name: "General Task Automation",
    description: "Assign work items, projects, or issues to team members with automatic deadlines, status tracking, and performance reporting.",
    departments: ["All Departments"],
    estimated_steps: [
      { name: "Task Creation", desc: "Define task objectives, deliverables, and description" },
      { name: "Assignee & Priority Set", desc: "Assign ownership to a developer/executive and set priority" },
      { name: "Deadline Tracking", desc: "Send automated reminders before task expiry" },
      { name: "Task Review & Close", desc: "Review deliverables and transition status to complete" }
    ],
    estimated_duration: "Ongoing",
    status: "Active",
    implemented: true
  }
];

module.exports = {
  WORKFLOW_CATALOG
};
