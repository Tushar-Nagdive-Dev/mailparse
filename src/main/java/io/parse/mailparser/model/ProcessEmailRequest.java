package io.parse.mailparser.model;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;

public record ProcessEmailRequest(
        String provider,
        @NotNull @Valid GraphMessageDto message
) {}
