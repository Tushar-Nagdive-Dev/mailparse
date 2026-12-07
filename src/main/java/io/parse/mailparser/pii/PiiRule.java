package io.parse.mailparser.pii;

import java.util.regex.Pattern;

public record PiiRule(String category, String tokenPrefix, Pattern pattern) {}
