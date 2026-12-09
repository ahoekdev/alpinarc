using Alpinarc.Api.Accounts;
using Alpinarc.Api.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Alpinarc.Api.Favorites;

/// <summary>
/// The signed-in user's favorites. PUT and DELETE take no body: a browser can't send a
/// cross-site one without a CORS preflight.
/// </summary>
[ApiController]
[Authorize]
[Route("favorites")]
[Produces("application/json")]
public class FavoritesController(AlpinarcDbContext db, UserManager<User> userManager) : ControllerBase
{
    private Guid UserId => Guid.Parse(userManager.GetUserId(User)!);

    /// <summary>The IDs of the signed-in user's favorite lodges.</summary>
    [HttpGet("lodges")]
    [EndpointName("ListFavoriteLodges")]
    [ProducesResponseType<Guid[]>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    public async Task<Guid[]> ListLodges(CancellationToken cancellationToken)
    {
        return await db.LodgeFavorites
            .Where(f => f.UserId == UserId)
            .OrderBy(f => f.CreatedAt)
            .Select(f => f.LodgeId)
            .ToArrayAsync(cancellationToken);
    }

    [HttpPut("lodges/{id:guid}")]
    [EndpointName("AddFavoriteLodge")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddLodge(Guid id, CancellationToken cancellationToken)
    {
        db.LodgeFavorites.Add(new LodgeFavorite { UserId = UserId, LodgeId = id });

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        // Already a favorite, also when two requests race: PUT is idempotent.
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
        })
        {
        }
        // The account was deleted, but this session's cookie lives until Identity rechecks it.
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.ForeignKeyViolation,
            ConstraintName: "fk_lodge_favorites_users_user_id",
        })
        {
            return Unauthorized();
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.ForeignKeyViolation,
            ConstraintName: "fk_lodge_favorites_lodges_lodge_id",
        })
        {
            return NotFound();
        }

        return NoContent();
    }

    [HttpDelete("lodges/{id:guid}")]
    [EndpointName("RemoveFavoriteLodge")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> RemoveLodge(Guid id, CancellationToken cancellationToken)
    {
        await db.LodgeFavorites
            .Where(f => f.UserId == UserId && f.LodgeId == id)
            .ExecuteDeleteAsync(cancellationToken);
        return NoContent();
    }
}
