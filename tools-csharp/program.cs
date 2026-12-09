using System.Net.Http.Json;

var apiBase = Environment.GetEnvironmentVariable("LEONIDA_API") ?? "http://localhost:4000";
using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(5) };

try
{
    var data = await http.GetFromJsonAsync<LeaderboardResponse>($"{apiBase}/api/leaderboard");
    Console.WriteLine("=== LEONIDA VICE LEADERBOARD ===");
    if (data?.Leaderboard == null || data.Leaderboard.Count == 0)
    {
        Console.WriteLine("No scores recorded yet.");
        return;
    }
    int rank = 1;
    foreach (var entry in data.Leaderboard)
    {
        Console.WriteLine($"{rank,2}. {entry.Player,-18} ${entry.Cash,8:N0}   Contracts: {entry.Missions}");
        rank++;
    }
}
catch (Exception ex)
{
    Console.WriteLine($"Unable to reach API at {apiBase}: {ex.Message}");
}

record ScoreEntry(long Id, string Player, int Cash, int Missions, string Timestamp);
record LeaderboardResponse(List<ScoreEntry> Leaderboard);