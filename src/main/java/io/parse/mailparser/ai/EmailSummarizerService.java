package io.parse.mailparser.ai;

import io.parse.mailparser.model.EmailSummaryPayload;
import io.parse.mailparser.model.GraphMessageDto;

public interface EmailSummarizerService {
    EmailSummaryPayload summarize(String provider, GraphMessageDto originalMessage, String sanitizedSubject, String sanitizedBody);

}
