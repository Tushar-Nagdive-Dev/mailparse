package io.parse.mailparser.pii.impl;

import io.parse.mailparser.model.EmailSummaryPayload;
import io.parse.mailparser.pii.PiiRehydratorService;
import io.parse.mailparser.pii.PiiVaultSession;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PiiRehydratorServiceImpl implements PiiRehydratorService {

    @Override
    public EmailSummaryPayload rehydrate(EmailSummaryPayload raw, PiiVaultSession session) {
        List<EmailSummaryPayload.ActionItem> actions = raw.actionItems() == null
                ? List.of()
                : raw.actionItems().stream()
                .map(a -> new EmailSummaryPayload.ActionItem(
                        session.rehydrateText(a.task()),
                        session.rehydrateText(a.owner()),
                        session.rehydrateText(a.dueDate())
                ))
                .toList();

        List<String> keyPoints = raw.keyPoints() == null
                ? List.of()
                : raw.keyPoints().stream().map(session::rehydrateText).toList();

        List<String> recipients = raw.recipientEmails() == null
                ? List.of()
                : raw.recipientEmails().stream().map(session::rehydrateText).toList();

        EmailSummaryPayload.ExtractedEntities entities = raw.entities() == null
                ? new EmailSummaryPayload.ExtractedEntities(List.of(), List.of(), List.of(), List.of(), List.of())
                : new EmailSummaryPayload.ExtractedEntities(
                raw.entities().people().stream().map(session::rehydrateText).toList(),
                raw.entities().emails().stream().map(session::rehydrateText).toList(),
                raw.entities().phones().stream().map(session::rehydrateText).toList(),
                raw.entities().dates().stream().map(session::rehydrateText).toList(),
                raw.entities().customIdentifiers().stream().map(session::rehydrateText).toList()
        );

        return new EmailSummaryPayload(
                raw.schemaVersion(),
                raw.emailId(),
                raw.conversationId(),
                raw.receivedAt(),
                session.rehydrateText(raw.senderName()),
                session.rehydrateText(raw.senderEmail()),
                recipients,
                session.rehydrateText(raw.summary()),
                session.rehydrateText(raw.intent()),
                raw.priority(),
                keyPoints,
                actions,
                raw.attachments(),
                entities
        );
    }
}
