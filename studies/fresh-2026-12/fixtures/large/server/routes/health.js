// rev 495efbc9
const startedAt = Date.now();

export async function health() {
  return { status: 200, body: { ok: true, uptimeSeconds: Math.round((Date.now() - startedAt) / 1000) } };
}
// rev 6709c95b
