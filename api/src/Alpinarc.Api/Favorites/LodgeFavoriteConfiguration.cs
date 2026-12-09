using Alpinarc.Api.Accounts;
using Alpinarc.Api.Lodges;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Alpinarc.Api.Favorites;

public sealed class LodgeFavoriteConfiguration : IEntityTypeConfiguration<LodgeFavorite>
{
    public const string UserForeignKey = "fk_lodge_favorites_users_user_id";

    public const string LodgeForeignKey = "fk_lodge_favorites_lodges_lodge_id";

    public void Configure(EntityTypeBuilder<LodgeFavorite> builder)
    {
        builder.HasKey(f => new { f.UserId, f.LodgeId });
        builder.HasOne<User>().WithMany().HasForeignKey(f => f.UserId)
            .HasConstraintName(UserForeignKey).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Lodge>().WithMany().HasForeignKey(f => f.LodgeId)
            .HasConstraintName(LodgeForeignKey).OnDelete(DeleteBehavior.Cascade);
        builder.Property(f => f.CreatedAt).HasDefaultValueSql("now()");
    }
}
