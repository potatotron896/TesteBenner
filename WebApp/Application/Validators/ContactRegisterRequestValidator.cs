using FluentValidation;
using WebApp.Application;

namespace WebApp.Application.Validators;

public class ContactRegisterRequestValidator : AbstractValidator<ContactRegisterRequest>
{
    public ContactRegisterRequestValidator()
    {
        RuleFor(contact => contact.Name)
            .NotEmpty()
            .MaximumLength(50);

        RuleFor(contact => contact.Email)
            .NotEmpty()
            .EmailAddress()
            .MaximumLength(120);

        RuleFor(contact => contact.Phone)
            .NotEmpty()
            .Matches(@"^\d{2}-\d{5}-\d{4}$")
            .WithMessage("O telefone deve estar no formato XX-XXXXX-XXXX.");
    }
}
