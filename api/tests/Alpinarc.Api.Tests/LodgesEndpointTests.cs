using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using System.Text;
using Alpinarc.Api.Lodges;
using Microsoft.AspNetCore.Mvc;

namespace Alpinarc.Api.Tests;

// The database is shared by every test in the run, so no test may assume the lodges table is empty.
[Collection(ApiCollection.Name)]
public class LodgesEndpointTests(ApiFactory factory)
{
    [Fact]
    public async Task Create_ThenGetById_ReturnsSameLodge()
    {
        using var client = await factory.AdminClient();

        var name = TestNames.Unique("Refuge du Goûter");

        var createResponse = await client.PostAsJsonAsync("/lodges", new { name }, TestRun.Token);

        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<LodgeResponse>(TestRun.Token);
        Assert.NotNull(created);
        Assert.NotEqual(Guid.Empty, created.Id);
        Assert.Equal(name, created.Name);
        Assert.Equal($"/lodges/{created.Id}", createResponse.Headers.Location?.AbsolutePath);

        var fetched = await client.GetFromJsonAsync<LodgeResponse>(createResponse.Headers.Location, TestRun.Token);

        Assert.Equal(created, fetched);
    }

    [Theory]
    [InlineData("""{ "name": "" }""")]
    [InlineData("""{ "name": "   " }""")]
    [InlineData("""{ "name": null }""")]
    public async Task Create_WithoutName_Returns400KeyedByJsonPropertyName(string json)
    {
        using var client = await factory.AdminClient();

        using var content = new StringContent(json, Encoding.UTF8, "application/json");
        var response = await client.PostAsync("/lodges", content, TestRun.Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>(TestRun.Token);
        Assert.NotNull(problem);
        Assert.Contains("name", problem.Errors.Keys);
    }

    [Fact]
    public async Task Create_WithEmptyObject_Returns400()
    {
        using var client = await factory.AdminClient();

        using var content = new StringContent("{ }", Encoding.UTF8, "application/json");
        var response = await client.PostAsync("/lodges", content, TestRun.Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData(200, HttpStatusCode.Created)]
    [InlineData(201, HttpStatusCode.BadRequest)]
    public async Task Create_NameLength_IsLimitedTo200(int length, HttpStatusCode expected)
    {
        using var client = await factory.AdminClient();

        var response = await client.PostAsJsonAsync("/lodges", new { name = TestNames.Unique(length) }, TestRun.Token);

        Assert.Equal(expected, response.StatusCode);
    }

    [Fact]
    public async Task Create_TrimsName()
    {
        using var client = await factory.AdminClient();

        var name = TestNames.Unique("Cabane de Moiry");

        var createResponse = await client.PostAsJsonAsync("/lodges", new { name = $"  {name} \t\n" }, TestRun.Token);
        createResponse.EnsureSuccessStatusCode();
        var created = (await createResponse.Content.ReadFromJsonAsync<LodgeResponse>(TestRun.Token))!;
        var fetched = await client.GetFromJsonAsync<LodgeResponse>($"/lodges/{created.Id}", TestRun.Token);

        Assert.Equal(name, created.Name);
        Assert.Equal(name, fetched?.Name);
    }

    [Fact]
    public async Task Create_NameLength_IsCheckedAfterTrimming()
    {
        using var client = await factory.AdminClient();

        var response = await client.PostAsJsonAsync(
            "/lodges", new { name = $"  {TestNames.Unique(200)}  " }, TestRun.Token);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Theory]
    [InlineData("{0}")]
    [InlineData("  {0}  ")]
    public async Task Create_DuplicateName_Returns409KeyedByName(string duplicateFormat)
    {
        using var client = await factory.AdminClient();
        var name = (await TestData.CreateLodge(client, "Monte Rosa Hut")).Name;

        var duplicate = string.Format(CultureInfo.InvariantCulture, duplicateFormat, name);

        var response = await client.PostAsJsonAsync("/lodges", new { name = duplicate }, TestRun.Token);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ValidationProblemDetails>(TestRun.Token);
        Assert.NotNull(problem);
        Assert.Equal((int)HttpStatusCode.Conflict, problem.Status);
        Assert.Contains("name", problem.Errors.Keys);
    }

    [Fact]
    public async Task Create_NameDifferingOnlyInCase_Returns409()
    {
        using var client = await factory.AdminClient();
        var name = (await TestData.CreateLodge(client, "Monte Rosa Hut")).Name;

        var response = await client.PostAsJsonAsync("/lodges", new { name = name.ToUpperInvariant() }, TestRun.Token);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Fact]
    public async Task Create_NameDifferingOnlyInAccents_IsAllowed()
    {
        using var client = await factory.AdminClient();
        var suffix = Guid.NewGuid().ToString("N");
        (await client.PostAsJsonAsync("/lodges", new { name = $"Refuge du Gouter {suffix}" }, TestRun.Token))
            .EnsureSuccessStatusCode();

        var response = await client.PostAsJsonAsync(
            "/lodges", new { name = $"Refuge du Goûter {suffix}" }, TestRun.Token);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task GetById_UnknownId_Returns404()
    {
        using var client = await factory.AdminClient();

        var response = await client.GetAsync($"/lodges/{Guid.NewGuid()}", TestRun.Token);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task GetById_NonGuidId_Returns404()
    {
        using var client = await factory.AdminClient();

        var response = await client.GetAsync("/lodges/not-a-guid", TestRun.Token);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task List_IsSortedByName()
    {
        using var client = await factory.AdminClient();
        // Created in alphabetical order, so sorting newest first would put them the other way round.
        var aiguille = await TestData.CreateLodge(client, "Aiguille Hut");
        var zermatt = await TestData.CreateLodge(client, "Zermatt Hut");

        var lodges = await client.GetFromJsonAsync<List<LodgeResponse>>("/lodges", TestRun.Token);

        Assert.NotNull(lodges);
        var zermattIndex = lodges.FindIndex(l => l.Id == zermatt.Id);
        var aiguilleIndex = lodges.FindIndex(l => l.Id == aiguille.Id);
        Assert.True(zermattIndex >= 0 && aiguilleIndex >= 0, "Both created lodges should be listed");
        Assert.True(aiguilleIndex < zermattIndex, "Lodges should be sorted by name");
    }

    [Fact]
    public async Task Delete_UnusedLodge_Returns204ThenGetReturns404()
    {
        using var client = await factory.AdminClient();
        var lodge = await TestData.CreateLodge(client);

        var response = await client.DeleteAsync($"/lodges/{lodge.Id}", TestRun.Token);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/lodges/{lodge.Id}", TestRun.Token)).StatusCode);
    }

    [Fact]
    public async Task Delete_UnknownId_Returns404()
    {
        using var client = await factory.AdminClient();

        var response = await client.DeleteAsync($"/lodges/{Guid.NewGuid()}", TestRun.Token);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Delete_LodgeUsedByAStage_Returns409AndKeepsTheLodge(bool lodgeIsStart)
    {
        using var client = await factory.AdminClient();
        var stage = await TestData.CreateStage(client);
        var lodge = lodgeIsStart ? stage.FromLodge : stage.ToLodge;

        var response = await client.DeleteAsync($"/lodges/{lodge.Id}", TestRun.Token);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<ProblemDetails>(TestRun.Token);
        Assert.Equal("Used by 1 stages", problem?.Detail);
        Assert.Equal(HttpStatusCode.OK, (await client.GetAsync($"/lodges/{lodge.Id}", TestRun.Token)).StatusCode);
    }

    [Fact]
    public async Task Delete_FavoritedLodge_Returns204()
    {
        using var admin = await factory.AdminClient();
        var lodge = await TestData.CreateLodge(admin);
        var (client, _) = await factory.SignedIn();
        using var _ = client;
        await client.PutAsync($"/favorites/lodges/{lodge.Id}", null, TestRun.Token);

        var response = await admin.DeleteAsync($"/lodges/{lodge.Id}", TestRun.Token);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }
}
