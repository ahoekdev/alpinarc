using Alpinarc.Api.Accounts;
using Alpinarc.Api.Favorites;
using Alpinarc.Api.Lodges;
using Alpinarc.Api.Stages;
using Alpinarc.Api.Tours;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace Alpinarc.Api.Data;

/// <summary>
/// The app's database. Identity's user tables come from <see cref="IdentityUserContext{TUser, TKey}"/>
/// (no role tables: admins come from configuration), and the Data Protection keys are stored here
/// so they survive deploys.
/// </summary>
public sealed class AlpinarcDbContext(DbContextOptions<AlpinarcDbContext> options)
    : IdentityUserContext<User, Guid>(options), IDataProtectionKeyContext
{
    /// <summary>
    /// Compares text ignoring case ("Foo" equals "foo") but not accents. Non-deterministic ICU
    /// collation, so equality, unique indexes and sorting on a column that uses it ignore case.
    /// </summary>
    public const string CaseInsensitiveCollation = "case_insensitive";

    public DbSet<Lodge> Lodges => Set<Lodge>();

    public DbSet<LodgeFavorite> LodgeFavorites => Set<LodgeFavorite>();

    public DbSet<Stage> Stages => Set<Stage>();

    public DbSet<Tour> Tours => Set<Tour>();

    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    // Each entity is configured in its own IEntityTypeConfiguration<T> class next to the entity.
    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        // Plain table names instead of Identity's AspNet* ones.
        builder.Entity<IdentityUserClaim<Guid>>().ToTable("user_claims");
        builder.Entity<IdentityUserLogin<Guid>>().ToTable("user_logins");
        builder.Entity<IdentityUserToken<Guid>>().ToTable("user_tokens");

        builder.HasCollation(
            CaseInsensitiveCollation, locale: "und-u-ks-level2", provider: "icu", deterministic: false);
        builder.ApplyConfigurationsFromAssembly(typeof(AlpinarcDbContext).Assembly);
    }
}
