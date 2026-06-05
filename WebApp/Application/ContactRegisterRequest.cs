namespace WebApp.Application;

public record ContactRegisterRequest(
    string Name,
    string Email,
    string Phone);