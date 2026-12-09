using System.Security.Claims;
using Alpinarc.Api.Accounts;
using Alpinarc.Api.Data;
using Alpinarc.Api.Setup;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Alpinarc.Api.Lodges;

// [EndpointName] sets the OpenAPI operation id, which Orval turns into the
// web client's function names (listLodges, getLodge, createLodge).
// [Produces]/[Consumes] limit the OpenAPI document to JSON; without them it also
// lists text/plain and text/json, and Orval generates a duplicate type for each.
[ApiController]
[Route("lodges")]
[Produces("application/json")]
public class LodgesController(AlpinarcDbContext db) : ControllerBase
{
    [HttpGet]
    [EndpointName("ListLodges")]
    [ProducesResponseType<IReadOnlyList<LodgeResponse>>(StatusCodes.Status200OK)]
    public async Task<IReadOnlyList<LodgeResponse>> List(CancellationToken cancellationToken)
    {
        return await db.Lodges
            .OrderBy(l => l.Name)
            .ThenBy(l => l.Id)
            .Select(LodgeResponse.Projection)
            .ToListAsync(cancellationToken);
    }

    [HttpGet("{id:guid}")]
    [EndpointName("GetLodge")]
    [ProducesResponseType<LodgeResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<ActionResult<LodgeResponse>> Get(Guid id, CancellationToken cancellationToken)
    {
        var lodge = await db.Lodges
            .Where(l => l.Id == id)
            .Select(LodgeResponse.Projection)
            .SingleOrDefaultAsync(cancellationToken);

        if (lodge is null)
        {
            return NotFound();
        }

        return lodge;
    }

    [Authorize(Roles = Roles.Admin)]
    [HttpPost]
    [EndpointName("CreateLodge")]
    [EnableRateLimiting(RateLimitPolicies.Writes)]
    [Consumes("application/json")]
    [ProducesResponseType<LodgeResponse>(StatusCodes.Status201Created)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ValidationProblemDetails>(StatusCodes.Status409Conflict)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status403Forbidden)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult<LodgeResponse>> Create(
        CreateLodgeRequest request, CancellationToken cancellationToken)
    {
        // Postgres generates the id and creation time; EF reads them back on save.
        var lodge = new Lodge { Name = request.Name };

        db.Lodges.Add(lodge);

        try
        {
            await db.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException exception) when (exception.InnerException is PostgresException
        {
            SqlState: PostgresErrorCodes.UniqueViolation,
            ConstraintName: LodgeConfiguration.NameIndex,
        })
        {
            // Keyed by "name" like a validation error, so a form can show it on the field.
            ModelState.AddModelError("name", "A lodge with this name already exists.");
            return ValidationProblem(statusCode: StatusCodes.Status409Conflict, modelStateDictionary: ModelState);
        }

        return CreatedAtAction(nameof(Get), new { id = lodge.Id }, LodgeResponse.From(lodge));
    }

    // PUT and DELETE take no body: a browser can't send a cross-site one without a CORS preflight.
    [Authorize]
    [HttpPut("{id:guid}/favorite")]
    [EndpointName("AddFavoriteLodge")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddFavorite(Guid id, CancellationToken cancellationToken)
    {
        if (!await db.Lodges.AnyAsync(l => l.Id == id, cancellationToken))
        {
            return NotFound();
        }

        db.LodgeFavorites.Add(new LodgeFavorite
        {
            UserId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!),
            LodgeId = id,
        });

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

        return NoContent();
    }

    [Authorize]
    [HttpDelete("{id:guid}/favorite")]
    [EndpointName("RemoveFavoriteLodge")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType<ProblemDetails>(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> RemoveFavorite(Guid id, CancellationToken cancellationToken)
    {
        var userId = Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await db.LodgeFavorites
            .Where(f => f.UserId == userId && f.LodgeId == id)
            .ExecuteDeleteAsync(cancellationToken);
        return NoContent();
    }
}
