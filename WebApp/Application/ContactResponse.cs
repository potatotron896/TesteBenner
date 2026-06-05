namespace WebApp.Application;

public record ContactResponse(
    int Id,
    string Name,
    string Email,
    string Phone);