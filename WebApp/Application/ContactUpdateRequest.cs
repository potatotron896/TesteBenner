namespace WebApp.Application;

public record ContactUpdateRequest(
    string? Name,
    string? Email,
    string? Phone);
