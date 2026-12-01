// Supabase Edge Function: ingest-readings
// Receives readings from the ESP32 boards, saves history to sensor_readings
// and refreshes the live values on the drains table (what the website shows).
//
// The board sends:  Authorization: Bearer <DEVICE_TOKEN>
// Body: {"readings":[
//   {"drain_code":"A-01","water_level":12.3},          // water height in cm
//   {"drain_code":"M-01","flow_rate":2.35},            // flow in L/min
//   {"drain_code":"A-01","debris_status":"detected"}, // or "clear"
//   {"drain_code":"A-01","debris_status":"detected","pile_cm":11.2} // rake disposed trash; pile height in cm
// ]}
//
// The website stores water level and flow as PERCENT (0 to 100), so this
// function converts. pile_cm is saved as-is in cm (not converted). Set these two numbers to match the real hardware
// (optional secrets; defaults below are used if they are not set):
//   PIPE_HEIGHT_CM = water height in cm that counts as 100% full
//   MAX_FLOW_LPM   = flow in L/min that counts as 100% flow
import { createClient } from 'npm:@supabase/supabase-js@2';

const PIPE_HEIGHT_CM = Number(Deno.env.get('PIPE_HEIGHT_CM') ?? '7.5');
const MAX_FLOW_LPM = Number(Deno.env.get('MAX_FLOW_LPM') ?? '3');
const MAX_READINGS = 50;

type Reading = {
  drain_code?: string;
  water_level?: number;
  flow_rate?: number;
  debris_status?: string;
  pile_cm?: number;
};

const pct = (value: number, full: number) =>
  Math.round(Math.min(100, Math.max(0, (value / full) * 100)) * 100) / 100;

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

// Compares two strings without leaking where they differ.
function safeEqual(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });

  const expected = Deno.env.get('DEVICE_TOKEN');
  const sent = req.headers.get('authorization') ?? '';
  if (!expected || !safeEqual(sent, `Bearer ${expected}`)) {
    return new Response('unauthorized', { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.readings) || body.readings.length === 0) {
    return new Response('bad payload', { status: 400 });
  }
  if (body.readings.length > MAX_READINGS) {
    return new Response(`too many readings (max ${MAX_READINGS})`, { status: 413 });
  }

  const readings: Reading[] = body.readings.filter(
    (r: Reading) => r && typeof r.drain_code === 'string',
  );

  const sb = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const codes = [...new Set(readings.map((r) => r.drain_code as string))];
  const { data: drains, error } = await sb
    .from('drains')
    .select('id,drain_code')
    .in('drain_code', codes);
  if (error) return new Response(error.message, { status: 500 });

  const idOf: Record<string, string> = Object.fromEntries(
    (drains ?? []).map((d) => [d.drain_code, d.id]),
  );

  const now = new Date().toISOString();
  const rows: Record<string, unknown>[] = [];
  // Latest value per drain, used to refresh the live drain row.
  const latest: Record<string, Record<string, unknown>> = {};

  for (const r of readings) {
    const id = idOf[r.drain_code as string];
    if (!id) continue;

    const water = isNum(r.water_level) ? pct(r.water_level, PIPE_HEIGHT_CM) : null;
    const flow = isNum(r.flow_rate) ? pct(r.flow_rate, MAX_FLOW_LPM) : null;
    const debris = ['clear', 'detected', 'unknown'].includes(r.debris_status ?? '')
      ? (r.debris_status as string)
      : null;

    const pile = isNum(r.pile_cm) ? r.pile_cm : null;

    if (water === null && flow === null && debris === null && pile === null) continue;

    rows.push({
      drain_id: id,
      water_level: water,
      flow_rate: flow,
      debris_status: debris,
      pile_cm: pile,
      recorded_at: now,
    });

    const live = (latest[id] ??= { last_reading: now });
    if (water !== null) live.water_level = water;
    if (flow !== null) live.flow_rate = flow;
    if (debris !== null) live.debris_status = debris;
    if (pile !== null) {
      live.last_pile_cm = pile;
      live.last_disposed_at = now;
    }
  }

  if (rows.length === 0) {
    return new Response('no known drains or no values (add A-01, B-01, M-01 first)', { status: 404 });
  }

  const { error: insertError } = await sb.from('sensor_readings').insert(rows);
  if (insertError) return new Response(insertError.message, { status: 500 });

  for (const [id, values] of Object.entries(latest)) {
    const { error: updateError } = await sb.from('drains').update(values).eq('id', id);
    if (updateError) return new Response(updateError.message, { status: 500 });
  }

  return new Response(JSON.stringify({ saved: rows.length }), {
    headers: { 'content-type': 'application/json' },
  });
});
