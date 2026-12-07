// src/types.ts
export interface EmailAddress {
    name: string;
    address: string;
}

export interface Recipient {
    emailAddress: EmailAddress;
}

export interface MessageBody {
    contentType: "html" | "text" | string;
    content: string;
}

export interface AttachmentMeta {
    id: string;
    name: string;
    contentType: string;
    size: number;
}

export interface GraphMessageDto {
    id: string;
    conversationId: string;
    subject: string;
    receivedDateTime: string;
    from: Recipient;
    toRecipients: Recipient[];
    ccRecipients: Recipient[];
    bodyPreview?: string;
    body: MessageBody;
    hasAttachments?: boolean;
    attachments?: AttachmentMeta[];
}

export interface ActionItem {
    task: string;
    owner: string;
    dueDate: string;
}

export interface AttachmentRef {
    name: string;
    contentType: string;
}

export interface ExtractedEntities {
    people: string[];
    emails: string[];
    phones: string[];
    dates: string[];
    customIdentifiers: string[];
}

export interface EmailSummaryPayload {
    schemaVersion: string;
    emailId: string;
    conversationId: string;
    receivedAt: string;
    senderName: string;
    senderEmail: string;
    recipientEmails: string[];
    summary: string;
    intent: string;
    priority: string;
    keyPoints: string[];
    actionItems: ActionItem[];
    attachments: AttachmentRef[];
    entities: ExtractedEntities;
}

export interface ProcessEmailResponse {
    providerUsed: string;
    sanitizedSubject: string;
    sanitizedBodySentToAi: string;
    redactionCounts: Record<string, number>;
    rehydratedPayload: EmailSummaryPayload;
    redactedPayload: EmailSummaryPayload;
}

export interface DownstreamReceipt {
    status: string;
    acceptedAt: string;
    topLevelKeys: string[];
}

export interface PipelineEventLog {
    id: string;
    time: string;
    stage: string;
    detail: string;
}

export type AiProvider = "openai" | "deepseek";
export type OutputMode = "rehydrated" | "redacted";
export type PipelineStage =
    | "idle"
    | "mail_arrived"
    | "pii_stripped"
    | "json_prepared"
    | "sent_complete";