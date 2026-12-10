using Alpinarc.Api.Lodges;

namespace Alpinarc.Api.Stages;

public sealed class Stage
{
    public Guid Id { get; init; }

    public Guid FromLodgeId { get; set; }

    public Lodge FromLodge { get; set; } = null!;

    public Guid ToLodgeId { get; set; }

    public Lodge ToLodge { get; set; } = null!;

    public int DistanceMeters { get; set; }

    public int AscentMeters { get; set; }

    public int DescentMeters { get; set; }

    public int DurationMinutes { get; set; }

    public DateTimeOffset CreatedAt { get; init; }
}
