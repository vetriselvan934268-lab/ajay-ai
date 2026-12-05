package com.nexora.hub.api;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public final class ApiModels {
    private ApiModels() {
    }

    public record LoginRequest(@NotBlank @Email String email,
                               @NotBlank @Size(max = 100) String password) {
    }

    public record StudentCreateRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 190) String email,
            @NotBlank @Size(min = 10, max = 72) String password,
            @NotBlank @Size(max = 40) String studentId,
            @NotBlank @Size(max = 100) String department,
            @NotNull @Min(1) @Max(8) Integer studyYear,
            @Size(max = 30) String phone) {
    }

    public record AiRequest(@NotBlank @Size(max = 1200) String message) {
    }

    public record MessageResponse(String message) {
    }
}
