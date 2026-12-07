package io.parse.mailparser.model;

import java.util.List;

public record EmailSummaryPayload(
        String schemaVersion,
        String emailId,
        String conversationId,
        String receivedAt,
        String senderName,
        String senderEmail,
        List<String> recipientEmails,
        String summary,
        String intent,
        String priority,
        List<String> keyPoints,
        List<ActionItem> actionItems,
        List<AttachmentRef> attachments,
        ExtractedEntities entities
) {
    public record ActionItem(String task, String owner, String dueDate) {}
    public record AttachmentRef(String name, String contentType) {}
    public record ExtractedEntities(
            List<String> people,
            List<String> emails,
            List<String> phones,
            List<String> dates,
            List<String> customIdentifiers
    ) {}
}
