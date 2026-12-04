export async function getTelemetry() {
  const response = await fetch("/api/telemetry");

  if (!response.ok) {
    throw new Error("Failed to fetch ThingsBoard telemetry");
  }

  return response.json();
}