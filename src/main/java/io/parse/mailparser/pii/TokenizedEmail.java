package io.parse.mailparser.pii;

public record TokenizedEmail(
        String sanitizedSubject, String sanitizedBody
) {}
