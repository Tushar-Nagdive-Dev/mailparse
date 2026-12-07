package io.parse.mailparser.pii;

import io.parse.mailparser.model.GraphMessageDto;

public interface PiiTokenizerService {

    String toPlainText(GraphMessageDto message);

    TokenizedEmail tokenizeMessage(GraphMessageDto message, PiiVaultSession session);
}
