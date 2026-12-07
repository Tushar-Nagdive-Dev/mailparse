package io.parse.mailparser.pii.impl;

import io.parse.mailparser.model.GraphMessageDto;
import io.parse.mailparser.pii.PiiRule;
import io.parse.mailparser.pii.PiiTokenizerService;
import io.parse.mailparser.pii.PiiVaultSession;
import io.parse.mailparser.pii.TokenizedEmail;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.jsoup.Jsoup;
import org.springframework.stereotype.Service;

@Service
public class PiiTokenizerServiceImpl implements PiiTokenizerService {

    private static final List<PiiRule> RULES = List.of(
            // Custom Rule 1: SSN / Security No. (e.g., 123-45-6789)
            new PiiRule("SSN_SEC_NO", "SSN", Pattern.compile("\\b\\d{3}-\\d{2}-\\d{4}\\b")),
            // Custom Rule 2: Employee / Case ID (e.g., EMP-10492 or ACC_8821)
            new PiiRule("CUSTOM_ID", "EMP_ID", Pattern.compile("\\b(?:EMP|ACC|SEC)[-_]?\\d{4,8}\\b", Pattern.CASE_INSENSITIVE)),
            // Standard Email
            new PiiRule("EMAIL", "EMAIL", Pattern.compile("\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b")),
            // Standard Phone (US/international formats)
            new PiiRule("PHONE", "PHONE", Pattern.compile("(?:\\+?\\d{1,3}[\\s.-]?)?(?:\\(?\\d{3}\\)?[\\s.-]?)\\d{3}[\\s.-]?\\d{4}\\b"))
    );

    @Override
    public String toPlainText(GraphMessageDto message) {
        if (message == null) {
            return "";
        }
        if (message.body() == null || message.body().content() == null) {
            return message.bodyPreview() != null ? message.bodyPreview() : "";
        }
        if ("html".equalsIgnoreCase(message.body().contentType())) {
            return Jsoup.parse(message.body().content()).wholeText().trim();
        }
        return message.body().content().trim();
    }

    @Override
    public TokenizedEmail tokenizeMessage(GraphMessageDto message, PiiVaultSession session) {
        if (message == null || session == null) {
            return new TokenizedEmail("", "");
        }

        // 1. Seed known Graph header names & emails first
        if (message.from() != null && message.from().emailAddress() != null) {
            session.tokenize("PERSON", "PERSON", message.from().emailAddress().name());
            session.tokenize("EMAIL", "EMAIL", message.from().emailAddress().address());
        }
        if (message.toRecipients() != null) {
            for (GraphMessageDto.Recipient r : message.toRecipients()) {
                if (r != null && r.emailAddress() != null) {
                    session.tokenize("PERSON", "PERSON", r.emailAddress().name());
                    session.tokenize("EMAIL", "EMAIL", r.emailAddress().address());
                }
            }
        }
        if (message.ccRecipients() != null) {
            for (GraphMessageDto.Recipient r : message.ccRecipients()) {
                if (r != null && r.emailAddress() != null) {
                    session.tokenize("PERSON", "PERSON", r.emailAddress().name());
                    session.tokenize("EMAIL", "EMAIL", r.emailAddress().address());
                }
            }
        }

        // 2. Tokenize subject and plain body text
        String rawSubject = message.subject() != null ? message.subject() : "";
        String sanitizedSubject = applyRules(session.rehydrateText(rawSubject), session);
        String sanitizedBody = applyRules(toPlainText(message), session);

        return new TokenizedEmail(
                sanitizedSubject != null ? sanitizedSubject : "",
                sanitizedBody != null ? sanitizedBody : ""
        );
    }

    private String applyRules(String input, PiiVaultSession session) {
        if (input == null || input.isBlank()) {
            return input != null ? input : "";
        }
        String current = input;
        for (PiiRule rule : RULES) {
            Matcher matcher = rule.pattern().matcher(current);
            StringBuilder sb = new StringBuilder();
            while (matcher.find()) {
                String match = matcher.group();
                String token = session.tokenize(rule.category(), rule.tokenPrefix(), match);
                matcher.appendReplacement(sb, Matcher.quoteReplacement(token));
            }
            matcher.appendTail(sb);
            current = sb.toString();
        }
        return current;
    }
}