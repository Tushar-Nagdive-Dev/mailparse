package io.parse.mailparser.pii;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;

public class PiiVaultSession {

    private final Map<String, String> originalToToken = new LinkedHashMap<>();
    private final Map<String, String> tokenToOriginal = new LinkedHashMap<>();
    private final Map<String, Integer> categoryCounters = new LinkedHashMap<>();
    private final Map<String, Integer> categoryRedactionHits = new TreeMap<>();

    public String tokenize(String category, String tokenPrefix, String rawValue) {
        if (rawValue == null || rawValue.isBlank()) {
            return rawValue;
        }
        String existing = originalToToken.get(rawValue);
        if (existing != null) {
            categoryRedactionHits.merge(category, 1, Integer::sum);
            return existing;
        }
        int nextIndex = categoryCounters.merge(category, 1, Integer::sum);
        String token = "[" + tokenPrefix + "_" + nextIndex + "]";
        originalToToken.put(rawValue, token);
        tokenToOriginal.put(token, rawValue);
        categoryRedactionHits.merge(category, 1, Integer::sum);
        return token;
    }

    public String rehydrateText(String text) {
        if (text == null || text.isBlank() || tokenToOriginal.isEmpty()) {
            return text;
        }
        String result = text;
        for (Map.Entry<String, String> entry : tokenToOriginal.entrySet()) {
            result = result.replace(entry.getKey(), entry.getValue());
        }
        return result;
    }

    public Map<String, Integer> redactionCounts() {
        return Map.copyOf(categoryRedactionHits);
    }
}
