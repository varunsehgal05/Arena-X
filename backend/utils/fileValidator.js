/**
 * Validates a buffer's magic bytes against a set of allowed extensions.
 * @param {Buffer} buffer - The file buffer.
 * @param {string[]} allowedExtensions - Array of allowed extensions, e.g., ['png', 'jpg', 'jpeg', 'mp4', 'pdf'].
 * @returns {boolean} - True if valid, false otherwise.
 */
function validateMagicBytes(buffer, allowedExtensions) {
  if (!buffer || buffer.length < 4) return false;

  const hex = buffer.toString('hex', 0, 12).toUpperCase();

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (allowedExtensions.includes('png') && hex.startsWith('89504E470D0A1A0A')) {
    return true;
  }

  // JPEG / JPG: FF D8 FF
  if ((allowedExtensions.includes('jpg') || allowedExtensions.includes('jpeg')) && hex.startsWith('FFD8FF')) {
    return true;
  }

  // PDF: 25 50 44 46
  if (allowedExtensions.includes('pdf') && hex.startsWith('25504446')) {
    return true;
  }

  // MP4: 'ftyp' at bytes 4-7
  if (allowedExtensions.includes('mp4')) {
    const ftyp = buffer.toString('utf8', 4, 8);
    if (ftyp === 'ftyp') {
      return true;
    }
  }

  return false;
}

/**
 * Helper to extract buffer from data URI.
 * @param {string} dataUri 
 * @returns {{ buffer: Buffer, mimeType: string } | null}
 */
function getBufferFromDataUri(dataUri) {
  if (typeof dataUri !== 'string' || !dataUri.startsWith('data:')) {
    return null;
  }

  const matches = dataUri.match(/^data:([^;]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    return null;
  }

  const mimeType = matches[1];
  const base64Data = matches[2];
  const buffer = Buffer.from(base64Data, 'base64');
  return { buffer, mimeType };
}

module.exports = {
  validateMagicBytes,
  getBufferFromDataUri
};
