package io.parse.mailparser.model;

import java.util.Map;

public record ProcessEmailResponse(
        String providerUsed,
        String sanitizedSubject,
        String sanitizedBodySentToAi,
        Map<String, Integer> redactionCounts,
        EmailSummaryPayload rehydratedPayload,
        EmailSummaryPayload redactedPayload
) {}
