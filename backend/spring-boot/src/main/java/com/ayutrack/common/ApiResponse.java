package com.ayutrack.common;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiResponse<T>(
        boolean success,
        String message,
        T data,
        String requestId,
        Instant timestamp
) {
    public static <T> ApiResponse<T> ok(T data, String message, String requestId) {
        return new ApiResponse<>(true, message, data, requestId, Instant.now());
    }

    public static <T> ApiResponse<T> ok(T data, String requestId) {
        return ok(data, "Success", requestId);
    }

    public static <T> ApiResponse<T> error(String message, String requestId) {
        return new ApiResponse<>(false, message, null, requestId, Instant.now());
    }
}
