
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using FluentValidation;

using WebApp.Infrastructure;
using WebApp.Application;
using WebApp.Domain.Entities;


[ApiController]
[Route("contacts")]
public class ContactController : ControllerBase
{
    private readonly AppDbContext _dbContext;
    private readonly IValidator<ContactRegisterRequest> _contactRegisterValidator;
    private readonly IValidator<ContactUpdateRequest> _contactUpdateValidator;

    public ContactController(
        AppDbContext dbContext,
        IValidator<ContactRegisterRequest> contactRegisterValidator,
        IValidator<ContactUpdateRequest> contactUpdateValidator)
    {
        _dbContext = dbContext;
        _contactRegisterValidator = contactRegisterValidator;
        _contactUpdateValidator = contactUpdateValidator;
    }

    [HttpGet()]
    public async Task<ActionResult<IEnumerable<ContactResponse>>> GetContacts()
    {
        var contacts = await _dbContext.Contacts.Select(contact => new ContactResponse(contact.Id, contact.Name, contact.Email, contact.Phone)).ToListAsync();
    
        return Ok(contacts);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ContactResponse>> GetContact(int id)
    {
        var contact = await _dbContext.Contacts.FirstOrDefaultAsync(contact => contact.Id == id);
    
        if (contact == null)
        {
            return NotFound();
        }

        var contactResponse = new ContactResponse(contact.Id, contact.Name, contact.Email, contact.Phone);

        return Ok(contactResponse);
    }
    
    [HttpPost]
    public async Task<ActionResult<ContactResponse>> AddContact(ContactRegisterRequest request)
    {
        var validationResult = await _contactRegisterValidator.ValidateAsync(request);

        if (!validationResult.IsValid)
        {
            var errors = validationResult.Errors
                .GroupBy(error => error.PropertyName)
                .ToDictionary(
                    group => group.Key,
                    group => group.Select(error => error.ErrorMessage).ToArray());

            return BadRequest(new ValidationProblemDetails(errors));
        }

        var emailAlreadyExists = await _dbContext.Contacts.FirstOrDefaultAsync(contact => contact.Email == request.Email);
        var phoneAlreadyExists = await _dbContext.Contacts.FirstOrDefaultAsync(contact => contact.Phone == request.Phone);
    
        if (emailAlreadyExists != null || phoneAlreadyExists != null)
        {
            return Conflict("Telefone ou e-mail ja cadastrados para outro contato");
        }
    
        var newContact = new Contact(request.Name, request.Email, request.Phone);
    
        await _dbContext.Contacts.AddAsync(newContact);
        await _dbContext.SaveChangesAsync();


        var contactResponse = new ContactResponse(newContact.Id, newContact.Name, newContact.Email, newContact.Phone);
    
        return Created($"{newContact.Id}",contactResponse);
    
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<ContactResponse>> UpdateContact(int id, ContactUpdateRequest request)
    {
        var validationResult = await _contactUpdateValidator.ValidateAsync(request);

        if (!validationResult.IsValid)
        {
            var errors = validationResult.Errors
                .GroupBy(error => error.PropertyName)
                .ToDictionary(
                    group => group.Key,
                    group => group.Select(error => error.ErrorMessage).ToArray());

            return BadRequest(new ValidationProblemDetails(errors));
        }

        var contact = await _dbContext.Contacts.FirstOrDefaultAsync(contact => contact.Id == id);

        if (contact == null)
        {
            return NotFound("Contato nao encontrado");
        }

        var emailAlreadyExists = request.Email != null
            && await _dbContext.Contacts.AnyAsync(contact => contact.Id != id && contact.Email == request.Email);
        var phoneAlreadyExists = request.Phone != null
            && await _dbContext.Contacts.AnyAsync(contact => contact.Id != id && contact.Phone == request.Phone);

        if (emailAlreadyExists || phoneAlreadyExists)
        {
            return Conflict("Telefone ou e-mail ja cadastrados para outro contato");
        }

        if (request.Name != null)
        {
            contact.Name = request.Name;
        }

        if (request.Email != null)
        {
            contact.Email = request.Email;
        }

        if (request.Phone != null)
        {
            contact.Phone = request.Phone;
        }

        await _dbContext.SaveChangesAsync();

        var contactResponse = new ContactResponse(contact.Id, contact.Name, contact.Email, contact.Phone);

        return Ok(contactResponse);
    }

    [HttpDelete("{id:int}")]
    public async Task<ActionResult>DeleteContact(int id)
    {
        var contact = await _dbContext.Contacts.FirstOrDefaultAsync(contact => contact.Id == id);
    
        if (contact == null)
        {
            return NotFound("Contato não encontrato");
        }

        _dbContext.Contacts.Remove(contact);
        await _dbContext.SaveChangesAsync();

        return Ok("Contato deletado com sucesso");
    }

}

// GET /contacts: listar todos os contatos

// GET /contacts/{id}: buscar contato por ID

// POST /contacts: adicionar novo contato

// PUT /contacts/{id}: editar contato

// DELETE /contacts/{id}: remover contato