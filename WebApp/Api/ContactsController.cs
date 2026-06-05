
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using WebApp.Infrastructure;
using WebApp.Application;
using WebApp.Domain.Entities;


[ApiController]
[Route("contacts")]
public class ContactController : ControllerBase
{
    private readonly AppDbContext _dbContext;

    public ContactController(AppDbContext dbContext)
    {
        _dbContext = dbContext;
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

        return Ok(contact);
    }
    
    [HttpPost]
    public async Task<ActionResult<ContactResponse>> AddContact(ContactRegisterRequest request)
    {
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