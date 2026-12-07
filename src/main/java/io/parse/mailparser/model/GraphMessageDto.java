package io.parse.mailparser.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

@JsonIgnoreProperties(ignoreUnknown = true)
public record GraphMessageDto(
        String id,
        String conversationId,
        String subject,
        String receivedDateTime,
        Recipient from,
        List<Recipient> toRecipients,
        List<Recipient> ccRecipients,
        String bodyPreview,
        MessageBody body,
        Boolean hasAttachments,
        List<AttachmentMeta> attachments
) {
    public record Recipient(EmailAddress emailAddress) {}
    public record EmailAddress(String name, String address) {}
    public record MessageBody(String contentType, String content) {}
    public record AttachmentMeta(String id, String name, String contentType, Long size) {}
}
