import "./block-network.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWorkflowFailureAlert } from "../src/messages/slack.ts";

test("failure alert includes the real step error message", () => {
  const alert = buildWorkflowFailureAlert({
    instanceId: "rec4CPrpfuHUXXEtA",
    error: new Error(
      'HTTP 400 from https://oauth2.googleapis.com/token: {"error":"access_not_configured","error_description":"Account Restricted"}',
    ),
    channel: "C0CABUPL2BW",
  });
  assert.equal(alert.channel, "C0CABUPL2BW");
  assert.match(alert.text, /^A Workflow instance errored\./);
  assert.match(alert.text, /Workflow: instructor-onboarding/);
  assert.match(alert.text, /Instance: rec4CPrpfuHUXXEtA/);
  assert.match(alert.text, /Error: HTTP 400 from https:\/\/oauth2\.googleapis\.com\/token/);
  assert.match(alert.text, /access_not_configured/);
  assert.equal(alert.text.includes("The event did not include an error message"), false);
});

test("failure alert falls back when the error has no message and escapes mrkdwn", () => {
  const empty = buildWorkflowFailureAlert({
    instanceId: "recExample",
    error: new Error("   "),
    channel: "C-TEST",
  });
  assert.match(empty.text, /Error: The step did not include an error message\./);

  const escaped = buildWorkflowFailureAlert({
    workflowName: "instructor-onboarding",
    instanceId: "rec<bad>",
    error: "boom <script> & more",
    channel: "C-TEST",
  });
  assert.match(escaped.text, /Instance: rec&lt;bad&gt;/);
  assert.match(escaped.text, /Error: boom &lt;script&gt; &amp; more/);
});
