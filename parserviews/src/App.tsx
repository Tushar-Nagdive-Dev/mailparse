import { useEffect, useMemo, useState } from "react";
import type {
  AiProvider,
  DownstreamReceipt,
  EmailSummaryPayload,
  GraphMessageDto,
  OutputMode,
  PipelineEventLog,
  PipelineStage,
  ProcessEmailResponse,
} from "./types";

const DUMMY_MOCK_MESSAGES: GraphMessageDto[] = [
  {
    id: "AAMkADdummy001=",
    conversationId: "AAQkADconv101=",
    subject: "New Hire Verification & Tax Setup — EMP-48291",
    receivedDateTime: "2026-12-07T09:15:00Z",
    from: {
      emailAddress: {
        name: "Jane Doe",
        address: "jane.doe@acme-demo.test",
      },
    },
    toRecipients: [
      {
        emailAddress: {
          name: "John Smith",
          address: "john.smith@acme-demo.test",
        },
      },
    ],
    ccRecipients: [
      {
        emailAddress: {
          name: "Pat Lee",
          address: "pat.lee@acme-demo.test",
        },
      },
    ],
    bodyPreview:
        "Hi John, please complete background and payroll verification for EMP-48291...",
    body: {
      contentType: "html",
      content: `
        <p>Hi John,</p>
        <p>Please complete the onboarding and payroll verification for our incoming Systems Analyst before <strong>Wednesday, December 9, 2026</strong>.</p>
        <ul>
          <li><strong>Employee ID:</strong> EMP-48291</li>
          <li><strong>Security / SSN No.:</strong> 123-45-6789</li>
          <li><strong>Primary Contact:</strong> +1-555-014-8821</li>
          <li><strong>Personal Backup Email:</strong> candidate.demo01@example.test</li>
        </ul>
        <p>The signed W-4 and direct deposit authorization are attached for audit compliance. Please confirm once HRIS provisioning is complete and notify Pat Lee.</p>
        <p>Best regards,<br/>Jane Doe<br/>People Operations Lead</p>
      `,
    },
    hasAttachments: true,
    attachments: [
      {
        id: "AAMkAT101=",
        name: "w4-authorization-emp48291.pdf",
        contentType: "application/pdf",
        size: 184320,
      },
      {
        id: "AAMkAT102=",
        name: "id-verification-checklist.docx",
        contentType:
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        size: 64200,
      },
    ],
  },
  {
    id: "AAMkADdummy002=",
    conversationId: "AAQkADconv202=",
    subject: "Urgent: Vendor Contract Renewal & Account ACC-90341 Sign-Off",
    receivedDateTime: "2026-12-07T11:40:00Z",
    from: {
      emailAddress: {
        name: "Alex Mercer",
        address: "alex.mercer@northwind-demo.test",
      },
    },
    toRecipients: [
      {
        emailAddress: {
          name: "Sam Taylor",
          address: "sam.taylor@acme-demo.test",
        },
      },
    ],
    ccRecipients: [],
    bodyPreview:
        "Hello Sam, following our Q4 procurement review for Account ACC-90341...",
    body: {
      contentType: "html",
      content: `
        <p>Hello Sam,</p>
        <p>Following our Q4 procurement review, we are ready to finalize the annual cloud infrastructure renewal under vendor account <strong>ACC-90341</strong>.</p>
        <p>For tax withholding and compliance records, our authorized signatory details are:</p>
        <ul>
          <li><strong>Signatory Name:</strong> Alex Mercer</li>
          <li><strong>Tax / Security Identifier:</strong> 987-65-4321</li>
          <li><strong>Direct Desk Line:</strong> (555) 019-3340</li>
          <li><strong>Billing Desk:</strong> billing@northwind-demo.test</li>
        </ul>
        <p><strong>Action Required:</strong> Please review the attached Master Services Addendum, approve the $48,500 annual tier by <strong>Friday, December 11, 2026</strong>, and return the countersigned copy.</p>
        <p>Thanks,<br/>Alex Mercer<br/>Enterprise Account Director</p>
      `,
    },
    hasAttachments: true,
    attachments: [
      {
        id: "AAMkAT201=",
        name: "msa-renewal-2027-draft.pdf",
        contentType: "application/pdf",
        size: 412900,
      },
    ],
  },
  {
    id: "AAMkADdummy003=",
    conversationId: "AAQkADconv303=",
    subject: "P1 Incident Follow-Up — Security Ticket SEC-77410",
    receivedDateTime: "2026-12-07T14:05:00Z",
    from: {
      emailAddress: {
        name: "Chris Morgan",
        address: "chris.morgan@acme-demo.test",
      },
    },
    toRecipients: [
      {
        emailAddress: {
          name: "John Smith",
          address: "john.smith@acme-demo.test",
        },
      },
      {
        emailAddress: {
          name: "Sam Taylor",
          address: "sam.taylor@acme-demo.test",
        },
      },
    ],
    ccRecipients: [],
    bodyPreview:
        "Team, we isolated the gateway timeout reported under SEC-77410...",
    body: {
      contentType: "html",
      content: `
        <p>Team,</p>
        <p>We isolated the API gateway latency spike logged under security review <strong>SEC-77410</strong>. No customer records were exposed, though two test payloads containing synthetic SSN <strong>456-78-9012</strong> were quarantined in staging logs.</p>
        <p><strong>Next Steps:</strong></p>
        <ol>
          <li>John Smith to purge staging cache snapshots by <strong>6:00 PM today</strong>.</li>
          <li>Sam Taylor to verify rate-limiter thresholds and call on-call bridge at <strong>+1-555-017-9900</strong> once deployed.</li>
        </ol>
        <p>Full diagnostic trace and sanitized header dump are attached.</p>
        <p>— Chris Morgan, Site Reliability</p>
      `,
    },
    hasAttachments: true,
    attachments: [
      {
        id: "AAMkAT301=",
        name: "gateway-latency-report.csv",
        contentType: "text/csv",
        size: 92400,
      },
    ],
  },
];

const STEPS: { key: PipelineStage; number: string; label: string }[] = [
  { key: "mail_arrived", number: "1", label: "Mail Arrived" },
  { key: "pii_stripped", number: "2", label: "Detected & PII Stripped" },
  { key: "json_prepared", number: "3", label: "Summary & JSON Ready" },
  { key: "sent_complete", number: "4", label: "Sent & Complete" },
];

const STAGE_ORDER: Record<PipelineStage, number> = {
  idle: 0,
  mail_arrived: 1,
  pii_stripped: 2,
  json_prepared: 3,
  sent_complete: 4,
};

type LeftInputTab = "mail" | "json";

function nowTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatRecipients(list?: GraphMessageDto["toRecipients"]): string {
  if (!list || list.length === 0) return "—";
  return list
      .map((r) => {
        const name = r.emailAddress?.name;
        const addr = r.emailAddress?.address;
        if (name && addr) return `${name} <${addr}>`;
        return name || addr || "";
      })
      .filter(Boolean)
      .join(", ");
}

export default function App() {
  const [mockEmails, setMockEmails] = useState<GraphMessageDto[]>(DUMMY_MOCK_MESSAGES);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [graphJsonText, setGraphJsonText] = useState<string>(
      JSON.stringify(DUMMY_MOCK_MESSAGES[0], null, 2)
  );
  const [leftTab, setLeftTab] = useState<LeftInputTab>("mail");
  const [provider, setProvider] = useState<AiProvider>("openai");
  const [outputMode, setOutputMode] = useState<OutputMode>("rehydrated");
  const [stage, setStage] = useState<PipelineStage>("idle");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [events, setEvents] = useState<PipelineEventLog[]>([]);
  const [result, setResult] = useState<ProcessEmailResponse | null>(null);
  const [sentPayloadJson, setSentPayloadJson] = useState<string>("");
  const [downstreamReceipt, setDownstreamReceipt] =
      useState<DownstreamReceipt | null>(null);
  const [loadingMocks, setLoadingMocks] = useState<boolean>(true);
  const [runningPipeline, setRunningPipeline] = useState<boolean>(false);
  const [sending, setSending] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);

  function pushEvent(stageLabel: string, detail: string) {
    setEvents((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        time: nowTime(),
        stage: stageLabel,
        detail,
      },
    ]);
  }

  useEffect(() => {
    let active = true;
    async function loadMocks() {
      try {
        setLoadingMocks(true);
        const res = await fetch("/api/mock-emails");
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const backendMocks: GraphMessageDto[] = await res.json();
        if (!active) return;

        // Keep rich dummy samples first, followed by any extra fixtures from Spring Boot
        const combined =
            Array.isArray(backendMocks) && backendMocks.length > 0
                ? [...DUMMY_MOCK_MESSAGES, ...backendMocks]
                : DUMMY_MOCK_MESSAGES;

        setMockEmails(combined);
        setSelectedIndex(0);
        setGraphJsonText(JSON.stringify(combined[0], null, 2));
      } catch {
        if (!active) return;
        setMockEmails(DUMMY_MOCK_MESSAGES);
        setSelectedIndex(0);
        setGraphJsonText(JSON.stringify(DUMMY_MOCK_MESSAGES[0], null, 2));
      } finally {
        if (active) setLoadingMocks(false);
      }
    }
    loadMocks();
    return () => {
      active = false;
    };
  }, []);

  const parsedPreviewMessage: GraphMessageDto | null = useMemo(() => {
    try {
      return JSON.parse(graphJsonText) as GraphMessageDto;
    } catch {
      return null;
    }
  }, [graphJsonText]);

  function resetWorkflow(nextJson?: string) {
    if (nextJson !== undefined) {
      setGraphJsonText(nextJson);
    }
    setStage("idle");
    setStatusMessage("");
    setEvents([]);
    setResult(null);
    setSentPayloadJson("");
    setDownstreamReceipt(null);
    setError("");
    setCopied(false);
  }

  function handleSelectMock(indexStr: string) {
    const idx = Number(indexStr);
    setSelectedIndex(idx);
    const item = mockEmails[idx];
    resetWorkflow(item ? JSON.stringify(item, null, 2) : undefined);
  }

  function handleResetCurrentMock() {
    const item = mockEmails[selectedIndex] ?? DUMMY_MOCK_MESSAGES[0];
    resetWorkflow(JSON.stringify(item, null, 2));
  }

  async function handleSimulateIncomingMail() {
    setError("");
    setDownstreamReceipt(null);
    setSentPayloadJson("");
    setCopied(false);

    let parsedMessage: GraphMessageDto;
    try {
      parsedMessage = JSON.parse(graphJsonText) as GraphMessageDto;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid JSON";
      setError(`Invalid Graph JSON: ${msg}`);
      return;
    }

    try {
      setRunningPipeline(true);
      setEvents([]);

      // Step 1: Mail Arrived
      setStage("mail_arrived");
      setStatusMessage(
          "Step 1/3: Incoming Outlook Graph email detected — queuing message for inspection..."
      );
      pushEvent(
          "1. Mail Arrived",
          `Detected Graph message "${parsedMessage.subject || parsedMessage.id}" from ${
              parsedMessage.from?.emailAddress?.address || "unknown sender"
          }.`
      );
      await sleep(450);

      // Step 2: Detecting & Stripping PII + Calling AI
      setStage("pii_stripped");
      setStatusMessage(
          `Step 2/3: Stripping PII tokens (SSN, Employee/Account IDs, emails, phones) & calling ${provider.toUpperCase()} to summarize...`
      );
      pushEvent(
          "2. Detecting & Stripping PII",
          `Scanning Graph headers and email body to mask sensitive values before sending to ${provider.toUpperCase()}.`
      );

      const res = await fetch("/api/emails/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          message: parsedMessage,
        }),
      });
      const bodyText = await res.text();
      if (!res.ok) {
        throw new Error(bodyText || `Request failed (${res.status})`);
      }
      const data: ProcessEmailResponse = JSON.parse(bodyText);
      setResult(data);

      const totalTokens = Object.values(data.redactionCounts || {}).reduce(
          (sum, n) => sum + Number(n),
          0
      );
      pushEvent(
          "2. PII Stripped & Summarized",
          `Masked ${totalTokens} PII token(s) and received structured extraction from ${data.providerUsed.toUpperCase()}.`
      );

      // Step 3: Summary & JSON Ready
      await sleep(300);
      setStage("json_prepared");
      setStatusMessage(
          "Step 3/3: Summary generated and downstream JSON payload prepared. Review below and click 'Send & Complete'."
      );
      pushEvent(
          "3. Summary & JSON Ready",
          `Rehydrated PII tokens into canonical JSON v${data.rehydratedPayload.schemaVersion}. Ready for downstream dispatch.`
      );
    } catch (err) {
      setStatusMessage("");
      setError(err instanceof Error ? err.message : "Pipeline failed");
    } finally {
      setRunningPipeline(false);
    }
  }

  const activePayload: EmailSummaryPayload | null = useMemo(() => {
    if (!result) return null;
    return outputMode === "rehydrated"
        ? result.rehydratedPayload
        : result.redactedPayload;
  }, [result, outputMode]);

  const activePayloadJson = useMemo(() => {
    if (!activePayload) return "";
    return JSON.stringify(activePayload, null, 2);
  }, [activePayload]);

  async function handleCopyJson() {
    if (!activePayloadJson) return;
    await navigator.clipboard.writeText(activePayloadJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownloadJson() {
    if (!activePayloadJson) return;
    const blob = new Blob([activePayloadJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `email-summary-${outputMode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleSendAndComplete() {
    if (!activePayload) return;
    setError("");
    try {
      setSending(true);
      setStatusMessage(
          `Dispatching ${outputMode} JSON payload to downstream system endpoint...`
      );
      const payloadString = JSON.stringify(activePayload, null, 2);
      const res = await fetch("/api/downstream/mock-send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payloadString,
      });
      if (!res.ok) {
        throw new Error(`Mock send failed (${res.status})`);
      }
      const receipt: DownstreamReceipt = await res.json();
      setSentPayloadJson(payloadString);
      setDownstreamReceipt(receipt);
      setStage("sent_complete");
      setStatusMessage(
          `Completed! JSON payload accepted by downstream system at ${receipt.acceptedAt}.`
      );
      pushEvent(
          "4. Sent & Complete",
          `Dispatched ${outputMode} JSON to downstream system (${receipt.status}). Workflow complete.`
      );
    } catch (err) {
      setStatusMessage("");
      setError(err instanceof Error ? err.message : "Downstream send failed");
    } finally {
      setSending(false);
    }
  }

  const currentRank = STAGE_ORDER[stage];
  const isBusy = runningPipeline || sending;
  const senderName =
      parsedPreviewMessage?.from?.emailAddress?.name || "Dummy Sender";
  const senderEmail = parsedPreviewMessage?.from?.emailAddress?.address || "";
  const initials =
      senderName
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0]?.toUpperCase() ?? "")
          .join("") || "DM";

  return (
      <div className="app-shell">
        <header className="top-bar">
          <div>
            <h1>Outlook Graph Email Event &amp; PII Pipeline POC</h1>
            <p className="subtitle">
              Simulate incoming mail &rarr; Detect &amp; strip PII &rarr; Summarize &amp; prepare JSON &rarr; Send &amp; complete
            </p>
          </div>

          <div className="controls-row">
            <label className="field-inline">
              <span>Mock Mail</span>
              <select
                  value={selectedIndex}
                  onChange={(e) => handleSelectMock(e.target.value)}
                  disabled={loadingMocks || isBusy}
              >
                {mockEmails.map((m, i) => (
                    <option key={m.id || i} value={i}>
                      {m.subject || `Mock Email #${i + 1}`}
                    </option>
                ))}
              </select>
            </label>

            <div className="provider-toggle" role="group" aria-label="AI Provider">
              <button
                  type="button"
                  className={provider === "openai" ? "active" : ""}
                  onClick={() => setProvider("openai")}
                  disabled={isBusy}
              >
                OpenAI
              </button>
              <button
                  type="button"
                  className={provider === "deepseek" ? "active" : ""}
                  onClick={() => setProvider("deepseek")}
                  disabled={isBusy}
              >
                DeepSeek
              </button>
            </div>

            <button
                type="button"
                className="btn-secondary"
                onClick={handleResetCurrentMock}
                disabled={isBusy}
            >
              Reset
            </button>

            <button
                type="button"
                className="btn-primary"
                onClick={handleSimulateIncomingMail}
                disabled={isBusy}
            >
              {runningPipeline ? (
                  <span className="btn-with-spinner">
                <span className="spinner" aria-hidden="true" />
                Processing...
              </span>
              ) : (
                  "Simulate Incoming Mail"
              )}
            </button>
          </div>
        </header>

        {/* 4-Stage Pipeline Stepper */}
        <section className="stepper-bar" aria-label="Pipeline Stages">
          {STEPS.map((step) => {
            const stepRank = STAGE_ORDER[step.key];
            const isDone =
                currentRank > stepRank ||
                (stage === "sent_complete" && step.key === "sent_complete");
            const isActive = currentRank === stepRank && stage !== "sent_complete";
            const statusClass = isDone
                ? "step-done"
                : isActive
                    ? "step-active"
                    : "step-pending";

            return (
                <div key={step.key} className={`step-item ${statusClass}`}>
                  <div className="step-circle">
                    {isActive && isBusy ? (
                        <span className="spinner spinner-sm" aria-hidden="true" />
                    ) : isDone ? (
                        "✓"
                    ) : (
                        step.number
                    )}
                  </div>
                  <div className="step-meta">
                    <span className="step-title">{step.label}</span>
                    <span className="step-state">
                  {isDone
                      ? "Completed"
                      : isActive
                          ? isBusy
                              ? "Working..."
                              : "Ready for Next Step"
                          : "Waiting"}
                </span>
                  </div>
                </div>
            );
          })}
        </section>

        {/* Live Loader & Progress Message Banner */}
        {statusMessage && (
            <div
                className={`status-banner ${
                    isBusy
                        ? "status-working"
                        : stage === "sent_complete"
                            ? "status-complete"
                            : "status-ready"
                }`}
                role="status"
                aria-live="polite"
            >
              {isBusy ? (
                  <span className="spinner spinner-blue" aria-hidden="true" />
              ) : (
                  <span className="status-dot" aria-hidden="true" />
              )}
              <span>{statusMessage}</span>
            </div>
        )}

        {error && <div className="banner-error">{error}</div>}

        <main className="grid-two">
          {/* Left Pane: Realistic Mail View + Editable Graph JSON */}
          <section className="panel">
            <div className="panel-header">
              <h2>1. Incoming Outlook Mail</h2>
              <div className="mode-toggle" role="group" aria-label="Input View Mode">
                <button
                    type="button"
                    className={leftTab === "mail" ? "active" : ""}
                    onClick={() => setLeftTab("mail")}
                >
                  Mail View
                </button>
                <button
                    type="button"
                    className={leftTab === "json" ? "active" : ""}
                    onClick={() => setLeftTab("json")}
                >
                  Graph JSON
                </button>
              </div>
            </div>

            {leftTab === "mail" ? (
                !parsedPreviewMessage ? (
                    <div className="banner-error">
                      Graph JSON has syntax errors. Switch to <strong>Graph JSON</strong> tab to fix it.
                    </div>
                ) : (
                    <div className="mail-client-card">
                      <div className="mail-subject-row">
                        <h3 className="mail-subject">
                          {parsedPreviewMessage.subject || "(No Subject)"}
                        </h3>
                        <span className="badge">Outlook Graph Mock</span>
                      </div>

                      <div className="mail-sender-bar">
                        <div className="mail-avatar">{initials}</div>
                        <div className="mail-sender-info">
                          <div className="mail-from-line">
                            <strong>{senderName}</strong>
                            {senderEmail && (
                                <span className="mail-addr">&lt;{senderEmail}&gt;</span>
                            )}
                          </div>
                          <div className="mail-meta-line">
                      <span>
                        <strong>To:</strong>{" "}
                        {formatRecipients(parsedPreviewMessage.toRecipients)}
                      </span>
                          </div>
                          {parsedPreviewMessage.ccRecipients &&
                              parsedPreviewMessage.ccRecipients.length > 0 && (
                                  <div className="mail-meta-line">
                          <span>
                            <strong>Cc:</strong>{" "}
                            {formatRecipients(parsedPreviewMessage.ccRecipients)}
                          </span>
                                  </div>
                              )}
                        </div>
                        <div className="mail-timestamp">
                          {parsedPreviewMessage.receivedDateTime || ""}
                        </div>
                      </div>

                      {parsedPreviewMessage.attachments &&
                          parsedPreviewMessage.attachments.length > 0 && (
                              <div className="mail-attachments-bar">
                      <span className="mail-att-label">
                        Attachments ({parsedPreviewMessage.attachments.length}):
                      </span>
                                <div className="chip-row">
                                  {parsedPreviewMessage.attachments.map((att, idx) => (
                                      <span
                                          className="chip"
                                          key={`${att.id || att.name}-${idx}`}
                                      >
                            📎 {att.name} &bull; {att.contentType}
                          </span>
                                  ))}
                                </div>
                              </div>
                          )}

                      <div className="mail-body-box">
                        {parsedPreviewMessage.body?.contentType?.toLowerCase() ===
                        "html" ? (
                            <div
                                className="mail-html-body"
                                dangerouslySetInnerHTML={{
                                  __html: parsedPreviewMessage.body?.content || "",
                                }}
                            />
                        ) : (
                            <pre className="mail-plain-body">
                      {parsedPreviewMessage.body?.content ||
                          parsedPreviewMessage.bodyPreview ||
                          ""}
                    </pre>
                        )}
                      </div>
                    </div>
                )
            ) : (
                <>
                  <p className="hint">
                    Edit the Graph JSON payload directly, then switch back to <strong>Mail View</strong> or click <strong>Simulate Incoming Mail</strong>.
                  </p>
                  <textarea
                      className="code-editor"
                      value={graphJsonText}
                      onChange={(e) => setGraphJsonText(e.target.value)}
                      spellCheck={false}
                  />
                </>
            )}

            <div className="sub-card">
              <div className="sub-card-title">
                <span>Pipeline Execution Log</span>
                <span className="muted">{events.length} event(s)</span>
              </div>
              {events.length === 0 ? (
                  <p className="muted">
                    No events yet. Click <strong>Simulate Incoming Mail</strong> to trace each step.
                  </p>
              ) : (
                  <ul className="event-list">
                    {events.map((ev) => (
                        <li key={ev.id} className="event-row">
                          <span className="event-time">{ev.time}</span>
                          <strong className="event-stage">{ev.stage}</strong>
                          <span className="event-detail">{ev.detail}</span>
                        </li>
                    ))}
                  </ul>
              )}
            </div>
          </section>

          {/* Right Pane: PII Stripped -> Prepared JSON -> Sent Output & Complete */}
          <section className="panel">
            <div className="panel-header">
              <h2>2. PII Stripping, Prepared JSON &amp; Sent Output</h2>
              {result && (
                  <span className="badge badge-ok">
                AI: {result.providerUsed}
              </span>
              )}
            </div>

            {runningPipeline ? (
                <div className="loader-card" role="status">
                  <span className="spinner spinner-lg spinner-blue" aria-hidden="true" />
                  <div className="loader-title">
                    {stage === "mail_arrived"
                        ? "Detecting Incoming Mail..."
                        : `Stripping PII & Summarizing via ${provider.toUpperCase()}...`}
                  </div>
                  <p className="muted">
                    Masking sensitive identifiers (SSN, Employee/Account IDs, emails, phone numbers) before sending sanitized text to the AI model.
                  </p>
                </div>
            ) : !result ? (
                <div className="empty-state">
                  Click <strong>Simulate Incoming Mail</strong> above to see PII stripped before AI, the JSON payload prepared, and the final sent output.
                </div>
            ) : (
                <div className="result-stack">
                  <div className="sub-card">
                    <div className="sub-card-title">
                      <span>Stage 2 — PII Stripped Before AI</span>
                    </div>
                    {Object.keys(result.redactionCounts).length > 0 ? (
                        <div className="chip-row">
                          {Object.entries(result.redactionCounts).map(([key, count]) => (
                              <span className="chip" key={key}>
                        {key}: <strong>{count}</strong>
                      </span>
                          ))}
                        </div>
                    ) : (
                        <p className="muted">No PII tokens detected.</p>
                    )}

                    <div className="sanitized-box">
                      <div className="label-small">Sanitized Subject</div>
                      <div className="mono-line">{result.sanitizedSubject}</div>
                      <div className="label-small">Sanitized Body Sent to AI</div>
                      <pre className="mono-pre">{result.sanitizedBodySentToAi}</pre>
                    </div>
                  </div>

                  {activePayload && activePayload.attachments.length > 0 && (
                      <div className="sub-card">
                        <div className="sub-card-title">
                          <span>Attachment Metadata (Name &amp; Type Only)</span>
                        </div>
                        <div className="chip-row">
                          {activePayload.attachments.map((att, idx) => (
                              <span className="chip" key={`${att.name}-${idx}`}>
                        {att.name} ({att.contentType})
                      </span>
                          ))}
                        </div>
                      </div>
                  )}

                  <div className="sub-card">
                    <div className="sub-card-title">
                      <span>Stage 3 — Prepared JSON for Downstream</span>
                      <div className="mode-toggle">
                        <button
                            type="button"
                            className={outputMode === "rehydrated" ? "active" : ""}
                            onClick={() => setOutputMode("rehydrated")}
                        >
                          Rehydrated
                        </button>
                        <button
                            type="button"
                            className={outputMode === "redacted" ? "active" : ""}
                            onClick={() => setOutputMode("redacted")}
                        >
                          Redacted
                        </button>
                      </div>
                    </div>

                    <pre className="json-output">{activePayloadJson}</pre>

                    <div className="action-bar">
                      <button
                          type="button"
                          className="btn-secondary"
                          onClick={handleCopyJson}
                      >
                        {copied ? "Copied!" : "Copy JSON"}
                      </button>
                      <button
                          type="button"
                          className="btn-secondary"
                          onClick={handleDownloadJson}
                      >
                        Download JSON
                      </button>
                      <button
                          type="button"
                          className="btn-success"
                          onClick={handleSendAndComplete}
                          disabled={isBusy}
                      >
                        {sending ? (
                            <span className="btn-with-spinner">
                        <span className="spinner" aria-hidden="true" />
                        Sending Payload...
                      </span>
                        ) : stage === "sent_complete" ? (
                            "Send Again"
                        ) : (
                            "Send & Complete"
                        )}
                      </button>
                    </div>
                  </div>

                  {stage === "sent_complete" && downstreamReceipt && (
                      <div className="sub-card complete-card">
                        <div className="sub-card-title">
                          <span>Stage 4 — Sent Output &amp; Complete</span>
                          <span className="badge badge-complete">COMPLETED</span>
                        </div>

                        <div className="receipt-box">
                          <strong>Downstream Receipt:</strong>{" "}
                          <code>{JSON.stringify(downstreamReceipt)}</code>
                        </div>

                        <div className="label-small">Dispatched Payload Snapshot</div>
                        <pre className="json-output">{sentPayloadJson}</pre>
                      </div>
                  )}
                </div>
            )}
          </section>
        </main>
      </div>
  );
}