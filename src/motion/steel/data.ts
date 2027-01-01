/** Binary data of the renderer, made by scripts/prepare-assets.mjs. */
export interface SteelData {
  /** 16 bytes for each corner: position and normal, each as 3 signed 16 bit values and 2 unused bytes. */
  vertices: Uint8Array<ArrayBuffer>;
  indices: Uint8Array<ArrayBuffer>;
  /** Two tables of 64 x 64 half float RGBA for the reflection of rectangular lamps. */
  lampTables: [Uint16Array<ArrayBuffer>, Uint16Array<ArrayBuffer>];
  /** 64 x 64 values that spread the grain evenly. */
  noise: Uint8Array<ArrayBuffer>;
}

const SIZES = { vertices: 61824, indices: 32088, table: 32768, noise: 4096 };
const url = new URL('../../assets/steel/steel.bin', import.meta.url).href;

const unpack = async (packed: ArrayBuffer): Promise<ArrayBuffer> => {
  const head = new Uint8Array(packed, 0, 2);
  const compressed = head[0] === 0x1f && head[1] === 0x8b; // some servers already unpack a compressed file
  if (!compressed) return packed;
  const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
};

export const loadSteelData = async (signal: AbortSignal): Promise<SteelData> => {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`The data of the object could not be loaded (${response.status})`);
  const buffer = await unpack(await response.arrayBuffer());
  let offset = 0;
  const take = (length: number): number => {
    const start = offset;
    offset += length;
    return start;
  };
  const vertices = new Uint8Array(buffer, take(SIZES.vertices), SIZES.vertices);
  const indices = new Uint8Array(buffer, take(SIZES.indices), SIZES.indices);
  const first = new Uint16Array(buffer, take(SIZES.table), SIZES.table / 2);
  const second = new Uint16Array(buffer, take(SIZES.table), SIZES.table / 2);
  const noise = new Uint8Array(buffer, take(SIZES.noise), SIZES.noise);
  return { vertices, indices, lampTables: [first, second], noise };
};
