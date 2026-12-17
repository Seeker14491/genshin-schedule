using GenshinSchedule.SyncServer.Database;
using Newtonsoft.Json.Linq;

namespace GenshinSchedule.SyncServer.Models;

public class WebData
{
    public Guid Token { get; set; }
    // Stable start time for counters that have never been edited, in Unix milliseconds.
    public long AccountCreatedAt { get; set; }
    public JObject Data { get; set; } = new();

    public static WebData FromDbModel(DbWebData data, DateTimeOffset accountCreatedAt) => new()
    {
        Token            = data.Token,
        AccountCreatedAt = accountCreatedAt.ToUnixTimeMilliseconds(),
        Data             = JObject.Parse(data.Data ?? "{}")
    };
}
