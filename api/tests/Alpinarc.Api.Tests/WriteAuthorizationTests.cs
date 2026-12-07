using System.Net;
using System.Net.Http.Json;
using Alpinarc.Api.Stages;

namespace Alpinarc.Api.Tests;

// Only admins may add lodges, stages and tours. Authorization runs before model validation,
// so the 401 and 403 cases don't need a valid body.
[Collection(ApiCollection.Name)]
public class WriteAuthorizationTests(ApiFactory factory)
{
    public static TheoryData<string> WritePaths => ["/lodges", "/stages", "/tours"];

    [Theory]
    [MemberData(nameof(WritePaths))]
    public async Task Create_WhenSignedOut_Returns401(string path)
    {
        using var client = factory.CreateHttpsClient();

        var response = await client.PostAsJsonAsync(path, new { }, TestRun.Token);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Theory]
    [MemberData(nameof(WritePaths))]
    public async Task Create_AsRegularUser_Returns403(string path)
    {
        var session = await factory.SignedIn();
        using var client = session.Client;

        var response = await client.PostAsJsonAsync(path, new { }, TestRun.Token);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task Create_AsAdmin_Returns201()
    {
        using var client = await factory.AdminClient();

        var from = await TestData.CreateLodge(client);
        var to = await TestData.CreateLodge(client);
        var stage = await client.PostAsJsonAsync("/stages", new
        {
            fromLodgeId = from.Id,
            toLodgeId = to.Id,
            distanceMeters = 8200,
            ascentMeters = 650,
            descentMeters = 1320,
            durationMinutes = 210,
        }, TestRun.Token);
        Assert.Equal(HttpStatusCode.Created, stage.StatusCode);
        var stageId = (await stage.Content.ReadFromJsonAsync<StageResponse>(TestRun.Token))!.Id;

        var lodge = await client.PostAsJsonAsync("/lodges", new { name = TestNames.Unique("Hut") }, TestRun.Token);
        var tour = await client.PostAsJsonAsync(
            "/tours", new { name = TestNames.Unique("Tour"), stageIds = new[] { stageId } }, TestRun.Token);

        Assert.Equal(HttpStatusCode.Created, lodge.StatusCode);
        Assert.Equal(HttpStatusCode.Created, tour.StatusCode);
    }

    [Fact]
    public async Task Reads_AreOpenToEveryone()
    {
        using var client = factory.CreateHttpsClient();

        foreach (var path in WritePaths)
        {
            var response = await client.GetAsync(path, TestRun.Token);
            Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        }
    }
}
