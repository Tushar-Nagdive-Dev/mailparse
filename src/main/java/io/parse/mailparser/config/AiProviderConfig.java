package io.parse.mailparser.config;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.deepseek.DeepSeekChatModel;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class AiProviderConfig {

    @Bean("openAiChatClient")
    ChatClient openAiChatClient(@Qualifier("openAiChatModel") OpenAiChatModel openAiChatModel) {
        return ChatClient.builder(openAiChatModel).build();
    }

    @Bean("deepSeekChatClient")
    ChatClient deepSeekChatClient(ObjectProvider<DeepSeekChatModel> deepSeekChatModelProvider) {
        DeepSeekChatModel model = deepSeekChatModelProvider.getIfAvailable();
        if (model == null) {
            return null;
        }
        return ChatClient.builder(model).build();
    }

    @Bean("chatClientsByProvider")
    Map<String, ChatClient> chatClientsByProvider(
            @Qualifier("openAiChatClient") ChatClient openAiChatClient,
            @Qualifier("deepSeekChatClient") ObjectProvider<ChatClient> deepSeekChatClientProvider) {
        Map<String, ChatClient> map = new LinkedHashMap<>();
        if (openAiChatClient != null) {
            map.put("openai", openAiChatClient);
        }
        ChatClient deepSeekClient = deepSeekChatClientProvider.getIfAvailable();
        if (deepSeekClient != null) {
            map.put("deepseek", deepSeekClient);
        }
        return Map.copyOf(map);
    }
}