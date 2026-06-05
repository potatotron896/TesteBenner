using WebApp.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace WebApp.Infrastructure;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {   
    }
    public DbSet<Contact> Contacts => Set<Contact>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Contact>(entity =>
        {
            entity.ToTable("contacts");

            entity.HasKey(contact => contact.Id);

            entity.Property(contact => contact.Name).
                HasMaxLength(50).IsRequired();


            entity.Property(contact => contact.Email)
                .IsRequired()
                .HasMaxLength(120);
                

            entity.Property(contact => contact.Phone)
                .IsRequired()
                .HasMaxLength(120);

        });
    }


}
