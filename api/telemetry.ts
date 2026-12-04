export default async function handler(req: any, res: any) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.THINGSBOARD_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: "API key is missing" });
  }

  const deviceId = "7e53f7f0-eaad-11f1-9a44-493a121968cd";

  const keys = [
    "voltage",
    "Current mA",
    "Power mW",
    "lux",
    "expected mW",
    "ina ok",
    "Bk ok"
  ].join(",");

  try {
    const url = new URL(
      `https://thingsboard.cloud/api/plugins/telemetry/DEVICE/${deviceId}/values/timeseries`
    );
    url.searchParams.set("keys", keys);

    const response = await fetch(url.toString(), {
      headers: {
        "X-Authorization": `ApiKey ${apiKey}`
      }
    });

    const data = await response.json();
    return res.status(response.status).json(data);

  } catch (error) {
    return res.status(502).json({
      error: "ThingsBoard connection failed"
    });
  }
}