export async function decodeObstacles(b64: string, count: number): Promise<Uint32Array> {
  // 1. base64 -> bytes
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  // 2. gunzip
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buf = await new Response(stream).arrayBuffer();

  // 3. u32 + delta
  const deltas = new Uint32Array(buf);
  if (deltas.length !== count) throw new Error(`count mismatch: ${deltas.length} vs ${count}`);

  const out = new Uint32Array(count);
  let acc = 0;
  for (let i = 0; i < count; i++) {
    acc = (acc + deltas[i]) >>> 0;
    out[i] = acc;
  }
  return out;
}
