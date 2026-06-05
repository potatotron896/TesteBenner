using FluentValidation;
using WebApp.Application;

namespace WebApp.Application.Validators;

public class ContactUpdateRequestValidator : AbstractValidator<ContactUpdateRequest>
{
    public ContactUpdateRequestValidator()
    {
        RuleFor(contact => contact)
            .Must(contact => contact.Name != null || contact.Email != null || contact.Phone != null)
            .WithMessage("Informe pelo menos um campo para atualizar.");

        RuleFor(contact => contact.Name)
            .NotEmpty()
            .MaximumLength(50)
            .When(contact => contact.Name != null);

        RuleFor(contact => contact.Email)
            .NotEmpty()
            .EmailAddress()
            .MaximumLength(120)
            .When(contact => contact.Email != null);

        RuleFor(contact => contact.Phone)
            .NotEmpty()
            .Matches(@"^\d{2}-\d{5}-\d{4}$")
            .WithMessage("O telefone deve estar no formato XX-XXXXX-XXXX.")
            .When(contact => contact.Phone != null);
    }
}
