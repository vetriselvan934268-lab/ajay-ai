package com.nexora.hub.api;

import com.nexora.hub.account.PortalAccount;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;

@RestController
@RequestMapping("/api/ai")
public class AiController {
    private final RestClient.Builder restClientBuilder;
    private final String baseUrl;
    private final String apiKey;
    private final String model;

    public AiController(RestClient.Builder restClientBuilder,
                        @Value("${nexora.ai.base-url:}") String baseUrl,
                        @Value("${nexora.ai.api-key:}") String apiKey,
                        @Value("${nexora.ai.model:}") String model) {
        this.restClientBuilder = restClientBuilder;
        this.baseUrl = baseUrl;
        this.apiKey = apiKey;
        this.model = model;
    }

    @PostMapping("/chat")
    public ApiModels.MessageResponse chat(@Valid @RequestBody ApiModels.AiRequest request,
                                         Authentication authentication) {
        PortalAccount account = (PortalAccount) authentication.getPrincipal();
        if (!StringUtils.hasText(baseUrl) || !StringUtils.hasText(model)) {
            return new ApiModels.MessageResponse(localReply(request.message(), account));
        }
        String profileContext = account.getRole().equals("STUDENT")
                ? "The signed-in student is " + account.getFullName() + ", student ID " + account.getStudentId()
                    + ", department " + account.getDepartment() + ", year " + account.getStudyYear()
                    + ", email " + account.getEmail() + "."
                : "The signed-in account is an administrator. Do not disclose student information. ";
        Map<String, Object> payload = Map.of(
                "model", model,
                "messages", List.of(
                        Map.of("role", "system", "content", "You are Nexora Hub's concise student portal assistant. "
                                + "Answer general study and portal questions. Never invent university policies or disclose "
                                + "data about other students. Use only this authenticated user's profile context when relevant. "
                                + "Profile context: " + profileContext),
                        Map.of("role", "user", "content", request.message().trim())),
                "temperature", 0.3);
        RestClient.RequestBodySpec call = restClientBuilder.baseUrl(baseUrl).build()
                .post().uri("/chat/completions").contentType(MediaType.APPLICATION_JSON).body(payload);
        if (StringUtils.hasText(apiKey)) {
            call.header(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey);
        }
        Map<?, ?> result = call.retrieve().body(Map.class);
        if (result == null || !(result.get("choices") instanceof List<?> choices) || choices.isEmpty()
                || !(choices.get(0) instanceof Map<?, ?> choice)
                || !(choice.get("message") instanceof Map<?, ?> message)
                || !(message.get("content") instanceof String content)) {
            return new ApiModels.MessageResponse("The assistant did not return a response. Please try again.");
        }
        return new ApiModels.MessageResponse(content);
    }

    private String localReply(String message, PortalAccount account) {
        String question = message.toLowerCase();
        if (account.getRole().equals("STUDENT") && (question.contains("my detail") || question.contains("my profile")
                || question.contains("my information") || question.contains("my email") || question.contains("student id"))) {
            return "Your portal record: " + account.getFullName() + " (" + account.getStudentId() + "), "
                    + account.getDepartment() + ", year " + account.getStudyYear() + ", email " + account.getEmail() + ".";
        }
        return "I can help with your portal profile. For broader AI answers, configure an OpenAI-compatible provider "
                + "using AI_BASE_URL and AI_MODEL on the server. Your account data stays private to your session.";
    }
}
