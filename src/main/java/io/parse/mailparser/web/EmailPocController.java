package io.parse.mailparser.web;

import io.parse.mailparser.ai.EmailSummarizerService;
import io.parse.mailparser.model.EmailSummaryPayload;
import io.parse.mailparser.model.GraphMessageDto;
import io.parse.mailparser.model.ProcessEmailRequest;
import io.parse.mailparser.model.ProcessEmailResponse;
import io.parse.mailparser.pii.PiiRehydratorService;
import io.parse.mailparser.pii.PiiTokenizerService;
import io.parse.mailparser.pii.PiiVaultSession;
import io.parse.mailparser.pii.TokenizedEmail;
import io.parse.mailparser.source.EmailSource;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("api")
@RequiredArgsConstructor
public class EmailPocController {

    private final EmailSource emailSource;
    private final PiiTokenizerService tokenizerService;
    private final EmailSummarizerService summarizerService;
    private final PiiRehydratorService rehydratorService;

    @GetMapping("mock-emails")
    public List<GraphMessageDto> getMockEmails() {
        return emailSource.listMockMessages();
    }

    @PostMapping("emails/process")
    public ProcessEmailResponse processEmail(@Valid @RequestBody ProcessEmailRequest request) {
        PiiVaultSession vault = new PiiVaultSession();
        GraphMessageDto msg = request.message();

        TokenizedEmail tokenized = tokenizerService.tokenizeMessage(msg, vault);
        EmailSummaryPayload redactedPayload = summarizerService.summarize(
                request.provider(),
                msg,
                tokenized.sanitizedSubject(),
                tokenized.sanitizedBody()
        );
        EmailSummaryPayload rehydratedPayload = rehydratorService.rehydrate(redactedPayload, vault);

        String usedProvider = (request.provider() == null || request.provider().isBlank())
                ? "openai"
                : request.provider().trim().toLowerCase();

        return new ProcessEmailResponse(
                usedProvider,
                tokenized.sanitizedSubject(),
                tokenized.sanitizedBody(),
                vault.redactionCounts(),
                rehydratedPayload,
                redactedPayload
        );
    }

    @PostMapping("downstream/mock-send")
    public ResponseEntity<Map<String, Object>> mockSend(@RequestBody Map<String, Object> payload) {
        return ResponseEntity.ok(Map.of(
                "status", "ACCEPTED_MOCK",
                "acceptedAt", Instant.now().toString(),
                "topLevelKeys", payload.keySet()
        ));
    }
}
