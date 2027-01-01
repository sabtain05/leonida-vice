using System.Net.Http.Json;

var apiBase = Environment.GetEnvironmentVariable("LEONIDA_API") ?? "http://localhost:4000";
var telemetryBase = Environment.GetEnvironmentVariable("LEONIDA_TELEMETRY") ?? "http://localhost:8080";
var command = args.Length > 0 ? args[0].ToLowerInvariant() : "summary";

using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(5) };

Console.WriteLine("================================================");
Console.WriteLine("   LEONIDA VICE — FLORIDA 3D OPERATIONS CLI v4");
Console.WriteLine("================================================");

switch (command)
{
    case "leaderboard":
        await ShowLeaderboardAsync();
        break;
    case "hypercars":
        await ShowHypercarsAsync();
        break;
    case "contracts":
        await ShowContractsAsync();
        break;
    case "fleet":
        await ShowFleetAsync();
        break;
    case "records":
        await ShowRecordsAsync();
        break;
    case "pursuits":
        await ShowPursuitsAsync();
        break;
    default:
        await ShowLeaderboardAsync();
        Console.WriteLine();
        await ShowContractsAsync();
        Console.WriteLine();
        await ShowFleetAsync();
        Console.WriteLine();
        await ShowRecordsAsync();
        break;
}

async Task ShowLeaderboardAsync()
{
    try
    {
        var data = await http.GetFromJsonAsync<LeaderboardResponse>($"{apiBase}/api/leaderboard");
        Console.WriteLine("--- TOP FLORIDA DRIVERS ---");
        if (data?.Leaderboard == null || data.Leaderboard.Count == 0)
        {
            Console.WriteLine("No scores recorded yet.");
            return;
        }
        int rank = 1;
        foreach (var e in data.Leaderboard)
        {
            var car = string.IsNullOrWhiteSpace(e.Vehicle) ? "ON FOOT" : e.Vehicle;
            var dist = string.IsNullOrWhiteSpace(e.District) ? "OCEAN DRIVE" : e.District;
            var nitroTag = e.NitroUsed ? " [NITRO]" : "";
            Console.WriteLine($"{rank,2}. {e.Player,-16} ${e.Cash,9:N0} | {e.TopSpeedKmh,3} KM/H{nitroTag} | Crashes: {e.Crashes,2} | {car,-24} | {dist}");
            rank++;
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Unable to reach Node API at {apiBase}: {ex.Message}");
    }
}

async Task ShowHypercarsAsync()
{
    try
    {
        var data = await http.GetFromJsonAsync<HypercarCatalogResponse>($"{apiBase}/api/hypercars");
        Console.WriteLine($"--- FLORIDA GTA V & VI EXOTIC CATALOG ({data?.Count ?? 0}) ---");
        if (data?.Hypercars == null) return;
        foreach (var c in data.Hypercars)
        {
            Console.WriteLine($"  • {c.Name,-26} [{c.Category,-22}] Top: {c.TopSpeedKmh} KM/H | Nitro: {c.NitroTopKmh} KM/H");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Unable to fetch hypercars from {apiBase}: {ex.Message}");
    }
}

async Task ShowContractsAsync()
{
    try
    {
        var data = await http.GetFromJsonAsync<ContractsResponse>($"{apiBase}/api/contracts");
        Console.WriteLine($"--- ROTATING FLORIDA CONTRACTS ({data?.Count ?? 0}) ---");
        if (data?.Contracts == null) return;
        foreach (var ct in data.Contracts)
        {
            Console.WriteLine($"  • {ct.Title,-24} [{ct.Kind.ToUpperInvariant(),-10}] ${ct.Reward,5:N0} — {ct.Target}");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Unable to fetch contracts from {apiBase}: {ex.Message}");
    }
}

async Task ShowFleetAsync()
{
    try
    {
        var fleet = await http.GetFromJsonAsync<FleetResponse>($"{telemetryBase}/api/fleet");
        Console.WriteLine($"--- LIVE FLORIDA TELEMETRY ({fleet?.ActiveCount ?? 0} Active | Neon: {fleet?.NeonCars ?? 0} | Wrecks: {fleet?.WreckedCars ?? 0} | Vice FM: {fleet?.ViceFmOnline ?? 0}) ---");
        if (fleet?.TopSpeed != null && fleet.TopSpeed.Kmh > 0)
        {
            Console.WriteLine($"  Speed Record: {fleet.TopSpeed.Kmh} KM/H by {fleet.TopSpeed.Driver} ({fleet.TopSpeed.Vehicle})");
        }
        if (fleet?.Drivers == null || fleet.Drivers.Count == 0)
        {
            Console.WriteLine("  No active drivers connected right now.");
            return;
        }
        foreach (var d in fleet.Drivers)
        {
            var flags = $"{(d.VehicleWrecked ? "WRECKED " : "")}{(d.NitroActive ? "NITRO " : "")}{(d.UnderglowOn ? "NEON " : "")}{(d.RadioOn ? "FM" : "")}".Trim();
            Console.WriteLine($"  • {d.Player,-14} {d.SpeedKmh,3} KM/H | HP {d.VehicleHpPct,3}% | N2O {d.NitroPct,3}% | {d.Vehicle,-24} | {d.District} | {flags}");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Unable to reach Go Telemetry at {telemetryBase}: {ex.Message}");
    }
}

async Task ShowRecordsAsync()
{
    try
    {
        var rec = await http.GetFromJsonAsync<RecordsResponse>($"{telemetryBase}/api/records");
        Console.WriteLine("--- FLORIDA LIVE RECORDS ---");
        if (rec == null) return;
        Console.WriteLine($"  Top Speed:     {rec.TopSpeedKmh} KM/H ({rec.TopDriver} — {rec.TopVehicle})");
        Console.WriteLine($"  Longest Drift: {rec.LongestDriftSec:F1}s ({rec.DriftChampion})");
        Console.WriteLine($"  Nitro Boosts:  {rec.NitroActivations}");
        Console.WriteLine($"  Total Crashes: {rec.TotalCrashes} (Wrecks: {rec.TotalWrecks})");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Unable to fetch records from {telemetryBase}: {ex.Message}");
    }
}

async Task ShowPursuitsAsync()
{
    try
    {
        var data = await http.GetFromJsonAsync<PursuitsResponse>($"{telemetryBase}/api/pursuits");
        Console.WriteLine($"--- {data?.Dispatch ?? "VCPD PURSUIT DISPATCH"} ---");
        if (data?.Pursuits == null || data.Pursuits.Count == 0)
        {
            Console.WriteLine("  All Florida districts clear. No active pursuits.");
            return;
        }
        foreach (var p in data.Pursuits)
        {
            Console.WriteLine($"  [ALERT {p.Wanted}★] {p.Player} in {p.Vehicle} ({p.SpeedKmh} KM/H, HP {p.VehicleHpPct}%) @ {p.District}");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Unable to reach VCPD Dispatch at {telemetryBase}: {ex.Message}");
    }
}

record ScoreEntry(long Id, string Player, int Cash, int Missions, int TopSpeedKmh, int Wanted, int Crashes, string? Vehicle, string? District, bool NitroUsed, bool UnderglowOn, string Timestamp);
record LeaderboardResponse(List<ScoreEntry> Leaderboard);
record HypercarSpec(string Id, string Name, string Category, int TopSpeedKmh, int NitroTopKmh, int Accel, string Style, string Color, string NeonColor);
record HypercarCatalogResponse(int Count, List<HypercarSpec> Hypercars);
record ContractSpec(string Id, string Kind, string Title, string Target, int Reward);
record ContractsResponse(int Count, List<ContractSpec> Contracts);
record TopSpeedRecord(int Kmh, string Driver, string Vehicle);
record LiveDriver(string Player, int SpeedKmh, int NitroPct, bool NitroActive, bool UnderglowOn, bool RadioOn, int VehicleHpPct, bool VehicleWrecked, int Crashes, string Vehicle, string District, int Wanted);
record FleetResponse(int ActiveCount, int NeonCars, int ViceFmOnline, int WreckedCars, TopSpeedRecord? TopSpeed, List<LiveDriver> Drivers);
record RecordsResponse(int TopSpeedKmh, string TopDriver, string TopVehicle, double LongestDriftSec, string DriftChampion, int NitroActivations, int TotalCrashes, int TotalWrecks);
record PursuitsResponse(string Dispatch, List<LiveDriver> Pursuits);