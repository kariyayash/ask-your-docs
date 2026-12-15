export function chunkText(
  text: string,
  chunkSize = 500,
  overlap = 100,
): string[] {
  if (chunkSize <= 0) {
    throw new Error('chunkSize must be greater than 0');
  }
  if (overlap < 0 || overlap >= chunkSize) {
    throw new Error('overlap must be >= 0 and less than chunkSize');
  }

  const cleaned = text.trim();
  if (!cleaned) {
    return [];
  }

  const chunks: string[] = [];
  const step = chunkSize - overlap;

  for (let start = 0; start < cleaned.length; start += step) {
    const chunk = cleaned.slice(start, start + chunkSize).trim();
    if (chunk) {
      chunks.push(chunk);
    }

    if (start + chunkSize >= cleaned.length) {
      break;
    }
  }

  return chunks;
}
