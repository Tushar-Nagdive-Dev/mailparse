package io.parse.mailparser.pii;

import io.parse.mailparser.model.EmailSummaryPayload;

public interface PiiRehydratorService {
    EmailSummaryPayload rehydrate(EmailSummaryPayload raw, PiiVaultSession session);
}
