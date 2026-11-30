import {
  abrAbnUrl,
  airtableInboxUrl,
  contactActivityUrl,
  employeeDetailsUrl,
  type WorkflowConfig,
} from "../config.ts";
import { instructorFullName } from "../mappings/contact.ts";
import type { InstructorRecord, SlackMessage } from "../types.ts";

function escapeMrkdwn(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export function buildSlackMessage(input: {
  record: InstructorRecord;
  employeeId: string;
  contactId: string;
  config: WorkflowConfig;
}): SlackMessage {
  const { record, config } = input;
  const fullName = instructorFullName(record);
  const abr = abrAbnUrl(record.abn);
  const lines = [
    `${escapeMrkdwn(fullName)} has successfully been created in Xero`,
    "",
    employeeDetailsUrl(input.employeeId, config.orgShortCode),
    contactActivityUrl(input.contactId, config.orgShortCode),
    config.confluenceGuideUrl,
    airtableInboxUrl(record.recordId),
    "",
    `Name: ${escapeMrkdwn(fullName)}`,
    `Email: ${escapeMrkdwn(record.email)}`,
    `Mobile: ${escapeMrkdwn(record.mobile)}`,
    `Bank: ${escapeMrkdwn(record.account)}`,
    `BSB: ${escapeMrkdwn(record.bsb)}`,
    `ABN: ${escapeMrkdwn(record.abn)} (${abr})`,
    `TFN: ${escapeMrkdwn(record.tfn)}`,
    `Super fund: ${escapeMrkdwn(record.superFund)}`,
    `Member no: ${escapeMrkdwn(record.memberNumber)}`,
    "",
    "Note: admin@balancemoves.com.au emails the instructor to confirm these details.",
  ];
  return { channel: config.slackChannelId, text: lines.join("\n") };
}

/** Person-check flag. No TFN, bank, BSB, ABN, or super member number. */
export function buildXeroHoldMessage(input: {
  recordId: string;
  firstName: string;
  lastName: string;
  employeeIds: readonly string[];
  contactIds: readonly string[];
  channel: string;
}): SlackMessage {
  const name = escapeMrkdwn(`${input.firstName} ${input.lastName}`.trim());
  const lines = [
    "Instructor onboarding is held for a person to check.",
    `Airtable record: ${escapeMrkdwn(input.recordId)}`,
    `Name: ${name}`,
    `Xero employees: ${input.employeeIds.length > 0 ? input.employeeIds.map(escapeMrkdwn).join(", ") : "none"}`,
    `Xero contacts: ${input.contactIds.length > 0 ? input.contactIds.map(escapeMrkdwn).join(", ") : "none"}`,
    "The name matched in Xero and the email did not. Nothing was created.",
  ];
  return { channel: input.channel, text: lines.join("\n") };
}

/**
 * Failure alert for a Workflow instance. Cloudflare's `instance.errored` queue
 * event only carries instanceId (no error text), so this Worker posts the step
 * error itself. Cap the message so a long upstream body cannot flood Slack.
 */
export function buildWorkflowFailureAlert(input: {
  workflowName?: string;
  instanceId: string;
  error: unknown;
  channel: string;
}): SlackMessage {
  const workflow = escapeMrkdwn(input.workflowName?.trim() || "instructor-onboarding");
  const instanceId = escapeMrkdwn(input.instanceId.trim() || "(unknown instance)");
  const raw =
    input.error instanceof Error
      ? input.error.message
      : typeof input.error === "string"
        ? input.error
        : String(input.error ?? "");
  const trimmed = raw.trim() || "The step did not include an error message.";
  const error = escapeMrkdwn(trimmed.length > 500 ? `${trimmed.slice(0, 500)}...` : trimmed);
  const lines = [
    "A Workflow instance errored.",
    "",
    `Workflow: ${workflow}`,
    `Instance: ${instanceId}`,
    `Error: ${error}`,
  ];
  return { channel: input.channel, text: lines.join("\n") };
}
