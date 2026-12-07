package io.parse.mailparser.source;

import io.parse.mailparser.model.GraphMessageDto;
import java.io.IOException;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;

@Service
public class MockGraphEmailSource implements EmailSource {

    private final JsonMapper jsonMapper;

    public MockGraphEmailSource(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    @Override
    public List<GraphMessageDto> listMockMessages() {
        try {
            PathMatchingResourcePatternResolver resolver = new PathMatchingResourcePatternResolver();
            Resource[] resources = resolver.getResources("classpath:mocks/emails/*.json");
            return Arrays.stream(resources)
                    .sorted(Comparator.comparing(Resource::getFilename, Comparator.nullsLast(String::compareTo)))
                    .map(this::readMessage)
                    .toList();
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to load mock Graph emails", ex);
        }
    }

    private GraphMessageDto readMessage(Resource resource) {
        try {
            return jsonMapper.readValue(resource.getInputStream(), GraphMessageDto.class);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to parse mock fixture: " + resource.getFilename(), ex);
        }
    }
}