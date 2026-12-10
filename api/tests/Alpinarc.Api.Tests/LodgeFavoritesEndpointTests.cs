using Alpinarc.Api.Accounts;
using Alpinarc.Api.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using System.Net;
using System.Net.Http.Json;

namespace Alpinarc.Api.Tests;

[Collection(ApiCollection.Name)]
public class LodgeFavoritesEndpointTests(ApiFactory factory)
{
    [Fact]
    public async Task WhenSignedOut_Returns401()
    {
        using var client = factory.CreateHttpsClient();
        var id = Guid.NewGuid();

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/favorites/lodges", TestRun.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PutAsync($"/favorites/lodges/{id}", null, TestRun.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.DeleteAsync($"/favorites/lodges/{id}", TestRun.Token)).StatusCode);
    }

    [Fact]
    public async Task Put_Twice_KeepsOneFavorite()
    {
        using var admin = await factory.AdminClient();
        var lodge = await TestData.CreateLodge(admin);
        var (client, _) = await factory.SignedIn();
        using var _ = client;

        Assert.Equal(HttpStatusCode.NoContent, (await client.PutAsync($"/favorites/lodges/{lodge.Id}", null, TestRun.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.PutAsync($"/favorites/lodges/{lodge.Id}", null, TestRun.Token)).StatusCode);

        Assert.Equal([lodge.Id], (await client.GetFromJsonAsync<Guid[]>("/favorites/lodges", TestRun.Token))!);
    }

    [Fact]
    public async Task Put_ConcurrentRequests_KeepOneFavorite()
    {
        using var admin = await factory.AdminClient();
        var lodge = await TestData.CreateLodge(admin);
        var (client, _) = await factory.SignedIn();
        using var _ = client;

        var responses = await Task.WhenAll(Enumerable.Range(0, 8)
            .Select(_ => client.PutAsync($"/favorites/lodges/{lodge.Id}", null, TestRun.Token)));

        Assert.All(responses, r => Assert.Equal(HttpStatusCode.NoContent, r.StatusCode));
        Assert.Equal([lodge.Id], (await client.GetFromJsonAsync<Guid[]>("/favorites/lodges", TestRun.Token))!);
    }

    [Fact]
    public async Task Delete_Twice_Returns204BothTimes()
    {
        using var admin = await factory.AdminClient();
        var lodge = await TestData.CreateLodge(admin);
        var (client, _) = await factory.SignedIn();
        using var _ = client;
        await client.PutAsync($"/favorites/lodges/{lodge.Id}", null, TestRun.Token);

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/favorites/lodges/{lodge.Id}", TestRun.Token)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/favorites/lodges/{lodge.Id}", TestRun.Token)).StatusCode);

        Assert.Empty((await client.GetFromJsonAsync<Guid[]>("/favorites/lodges", TestRun.Token))!);
    }

    [Fact]
    public async Task Put_UnknownLodge_Returns404()
    {
        var (client, _) = await factory.SignedIn();
        using var _ = client;

        var response = await client.PutAsync($"/favorites/lodges/{Guid.NewGuid()}", null, TestRun.Token);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task Put_AfterTheAccountWasDeletedElsewhere_Returns401()
    {
        using var admin = await factory.AdminClient();
        var lodge = await TestData.CreateLodge(admin);
        var (client, email) = await factory.SignedIn();
        using var _ = client;
        using (var scope = factory.Services.CreateScope())
        {
            var users = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
            await users.DeleteAsync((await users.FindByEmailAsync(email))!);
        }

        var response = await client.PutAsync($"/favorites/lodges/{lodge.Id}", null, TestRun.Token);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task DeletingTheAccount_RemovesItsFavorites()
    {
        using var admin = await factory.AdminClient();
        var lodge = await TestData.CreateLodge(admin);
        var (client, _) = await factory.SignedIn();
        using var _ = client;
        await client.PutAsync($"/favorites/lodges/{lodge.Id}", null, TestRun.Token);

        var delete = await client.PostAsJsonAsync("/account/delete", new { password = TestAccounts.Password }, TestRun.Token);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AlpinarcDbContext>();
        Assert.False(await db.LodgeFavorites.AnyAsync(f => f.LodgeId == lodge.Id, TestRun.Token));
    }

    [Fact]
    public async Task Delete_OnlyRemovesTheCallersFavorite()
    {
        using var admin = await factory.AdminClient();
        var lodge = await TestData.CreateLodge(admin);
        var (a, _) = await factory.SignedIn();
        using var _a = a;
        var (b, _) = await factory.SignedIn();
        using var _b = b;
        await a.PutAsync($"/favorites/lodges/{lodge.Id}", null, TestRun.Token);
        await b.PutAsync($"/favorites/lodges/{lodge.Id}", null, TestRun.Token);

        await b.DeleteAsync($"/favorites/lodges/{lodge.Id}", TestRun.Token);

        Assert.Equal([lodge.Id], (await a.GetFromJsonAsync<Guid[]>("/favorites/lodges", TestRun.Token))!);
        Assert.Empty((await b.GetFromJsonAsync<Guid[]>("/favorites/lodges", TestRun.Token))!);
    }

    [Fact]
    public async Task List_IsInTheOrderTheyWereAdded()
    {
        using var admin = await factory.AdminClient();
        var first = await TestData.CreateLodge(admin);
        var second = await TestData.CreateLodge(admin);
        var (client, _) = await factory.SignedIn();
        using var _ = client;

        // Added in the opposite order of the lodges' creation.
        await client.PutAsync($"/favorites/lodges/{second.Id}", null, TestRun.Token);
        await client.PutAsync($"/favorites/lodges/{first.Id}", null, TestRun.Token);

        Assert.Equal([second.Id, first.Id], (await client.GetFromJsonAsync<Guid[]>("/favorites/lodges", TestRun.Token))!);
    }
}
