using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Alpinarc.Api.Accounts;

public sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("users");
        builder.Property(u => u.Id).HasDefaultValueSql("uuidv7()");

        // Plain table names instead of Identity's AspNet* ones.
        builder.Metadata.Model.FindEntityType(typeof(IdentityUserClaim<Guid>))!.SetTableName("user_claims");
        builder.Metadata.Model.FindEntityType(typeof(IdentityUserLogin<Guid>))!.SetTableName("user_logins");
        builder.Metadata.Model.FindEntityType(typeof(IdentityUserToken<Guid>))!.SetTableName("user_tokens");

        // Identity names these itself ("EmailIndex", "fk_..._asp_net_users_..."), so rename them
        // to match the snake_case convention of the other tables.
        builder.HasIndex(u => u.NormalizedEmail).HasDatabaseName("ix_users_normalized_email");
        builder.HasIndex(u => u.NormalizedUserName).HasDatabaseName("ix_users_normalized_user_name");
        builder.HasMany<IdentityUserClaim<Guid>>().WithOne().HasForeignKey(c => c.UserId)
            .HasConstraintName("fk_user_claims_users_user_id");
        builder.HasMany<IdentityUserLogin<Guid>>().WithOne().HasForeignKey(l => l.UserId)
            .HasConstraintName("fk_user_logins_users_user_id");
        builder.HasMany<IdentityUserToken<Guid>>().WithOne().HasForeignKey(t => t.UserId)
            .HasConstraintName("fk_user_tokens_users_user_id");
    }
}
