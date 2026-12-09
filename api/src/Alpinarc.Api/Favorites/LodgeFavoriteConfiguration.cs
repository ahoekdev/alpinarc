using Alpinarc.Api.Accounts;
using Alpinarc.Api.Lodges;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Alpinarc.Api.Favorites;

public class LodgeFavoriteConfiguration : IEntityTypeConfiguration<LodgeFavorite>
{
    public void Configure(EntityTypeBuilder<LodgeFavorite> builder)
    {
        builder.HasKey(f => new { f.UserId, f.LodgeId });
        builder.HasOne<User>().WithMany().HasForeignKey(f => f.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasOne<Lodge>().WithMany().HasForeignKey(f => f.LodgeId).OnDelete(DeleteBehavior.Cascade);
        builder.Property(f => f.CreatedAt).HasDefaultValueSql("now()");
    }
}
