package io.parse.mailparser.ai.impl;

import io.parse.mailparser.ai.EmailSummarizerService;
import io.parse.mailparser.model.EmailSummaryPayload;
import io.parse.mailparser.model.GraphMessageDto;
import java.util.List;
import java.util.Map;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Service;

@Service
public class EmailSummarizerServiceImpl implements EmailSummarizerService {

    private static final String SYSTEM_PROMPT = """
            You summarize sanitized corporate emails and extract structured JSON data.
            CRITICAL RULES:
            1. Placeholder tokens such as [PERSON_1], [EMAIL_1], [PHONE_1], [SSN_1], and [EMP_ID_1] represent redacted PII.
            2. Preserve placeholder tokens verbatim wherever they appear in names, emails, tasks, owners, or identifiers.
            3. Do not invent facts or parse attachment binaries; only reflect attachment metadata provided.
            4. Keep schemaVersion as "1.0" and pass through emailId, conversationId, and receivedAt as given.
            """;

    private final Map<String, ChatClient> chatClientsByProvider;

    public EmailSummarizerServiceImpl(
            @Qualifier("chatClientsByProvider") Map<String, ChatClient> chatClientsByProvider) {
        this.chatClientsByProvider = chatClientsByProvider;
    }

    @Override
    public EmailSummaryPayload summarize(
            String provider,
            GraphMessageDto originalMessage,
            String sanitizedSubject,
            String sanitizedBody) {

        String normalizedProvider = (provider == null || provider.isBlank())
                ? "openai"
                : provider.trim().toLowerCase();

        if (!"openai".equals(normalizedProvider) && !"deepseek".equals(normalizedProvider)) {
            throw new IllegalArgumentException("Unsupported AI provider: " + provider + " (use 'openai' or 'deepseek')");
        }

        ChatClient client = chatClientsByProvider.get(normalizedProvider);
        if (client == null) {
            throw new IllegalStateException(
                    "AI provider '" + normalizedProvider + "' is not configured. Check that its API key environment variable is set.");
        }

        List<EmailSummaryPayload.AttachmentRef> attachmentRefs = originalMessage.attachments() == null
                ? List.of()
                : originalMessage.attachments().stream()
                .map(a -> new EmailSummaryPayload.AttachmentRef(a.name(), a.contentType()))
                .toList();

        String senderName = originalMessage.from() != null && originalMessage.from().emailAddress() != null
                ? originalMessage.from().emailAddress().name()
                : "";
        String senderEmail = originalMessage.from() != null && originalMessage.from().emailAddress() != null
                ? originalMessage.from().emailAddress().address()
                : "";
        List<String> toList = originalMessage.toRecipients() == null
                ? List.of()
                : originalMessage.toRecipients().stream()
                .filter(r -> r.emailAddress() != null)
                .map(r -> r.emailAddress().address())
                .toList();

        String userPrompt = """
                Metadata:
                - emailId: %s
                - conversationId: %s
                - receivedAt: %s
                - senderName: %s
                - senderEmail: %s
                - recipientEmails: %s
                - attachments: %s

                Sanitized Subject: %s

                Sanitized Body:
                %s
                """.formatted(
                originalMessage.id(),
                originalMessage.conversationId(),
                originalMessage.receivedDateTime(),
                senderName,
                senderEmail,
                toList,
                attachmentRefs,
                sanitizedSubject,
                sanitizedBody
        );

        EmailSummaryPayload draft = client.prompt()
                .system(SYSTEM_PROMPT)
                .user(userPrompt)
                .call()
                .entity(EmailSummaryPayload.class);

        return new EmailSummaryPayload(
                "1.0",
                originalMessage.id(),
                originalMessage.conversationId(),
                originalMessage.receivedDateTime(),
                draft.senderName(),
                draft.senderEmail(),
                draft.recipientEmails(),
                draft.summary(),
                draft.intent(),
                draft.priority(),
                draft.keyPoints(),
                draft.actionItems(),
                attachmentRefs,
                draft.entities()
        );
    }
}