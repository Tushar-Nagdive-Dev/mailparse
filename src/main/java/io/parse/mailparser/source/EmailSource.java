package io.parse.mailparser.source;

import io.parse.mailparser.model.GraphMessageDto;

import java.util.List;

public interface EmailSource {
    List<GraphMessageDto> listMockMessages();
}
