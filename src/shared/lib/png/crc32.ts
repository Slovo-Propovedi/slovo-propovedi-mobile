// CRC-32 (IEEE 802.3) for PNG chunks. Kept dependency-free: the encoder runs in
// the JS bundle on every platform, including Hermes where Node's `zlib` is absent.

const TABLE = (() => {
  const table = new Uint32Array(256)

  for (let index = 0; index < 256; index += 1) {
    let value = index
    for (let bit = 0; bit < 8; bit += 1)
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1

    table[index] = value >>> 0
  }

  return table
})()

/**
 * Computes the CRC-32 of a byte range.
 * @param bytes - Bytes to checksum.
 * @returns Unsigned 32-bit CRC.
 */
export const crc32 = (bytes: Uint8Array): number => {
  let crc = 0xffffffff

  for (const byte of bytes) crc = TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)

  return (crc ^ 0xffffffff) >>> 0
}

/**
 * Computes the Adler-32 checksum of a byte range (zlib stream trailer).
 * @param bytes - Bytes to checksum.
 * @returns Unsigned 32-bit Adler sum.
 */
export const adler32 = (bytes: Uint8Array): number => {
  let a = 1
  let b = 0

  for (const byte of bytes) {
    a = (a + byte) % 65521
    b = (b + a) % 65521
  }

  return ((b << 16) | a) >>> 0
}
