import crypto from 'node:crypto';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import { ENV } from '../config/env.js';

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024; // 3MB strict limit

type AllowedImageFormat = 'jpeg' | 'png' | 'webp';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
    fields: 5,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
      cb(new Error('DISALLOWED_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

export function detectImageMagicBytes(
  buf: Buffer
): AllowedImageFormat | null {
  if (!buf || buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: "RIFF" + 4 bytes + "WEBP"
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

/**
 * Strips EXIF, XMP, and comment metadata segments cleanly from JPEG buffers.
 */
function stripJpegMetadata(buf: Buffer): Buffer {
  const out: Buffer[] = [buf.subarray(0, 2)]; // Keep SOI (FF D8)
  let offset = 2;

  while (offset + 1 < buf.length) {
    if (buf[offset] !== 0xff) {
      return Buffer.concat(out);
    }

    // Skip padding 0xFF bytes
    while (offset < buf.length && buf[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= buf.length) break;

    const marker = buf[offset];
    offset += 1;

    // EOI (0xD9) -> done
    if (marker === 0xd9) {
      out.push(Buffer.from([0xff, 0xd9]));
      break;
    }

    // Standalone markers (RST0..RST7 or TEM)
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      out.push(Buffer.from([0xff, marker]));
      continue;
    }

    // SOS (0xDA): remainder up to EOI is compressed entropy-coded image stream
    if (marker === 0xda) {
      out.push(Buffer.from([0xff, marker]));
      out.push(buf.subarray(offset));
      break;
    }

    if (offset + 2 > buf.length) break;
    const segLen = buf.readUInt16BE(offset);
    if (segLen < 2 || offset + segLen > buf.length) {
      break;
    }

    // Strip APP1..APP15 (EXIF=E1, XMP, ICC, etc.) and COM (FE) segments
    const shouldStrip =
      (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;

    if (!shouldStrip) {
      out.push(Buffer.from([0xff, marker]));
      out.push(buf.subarray(offset, offset + segLen));
    }

    offset += segLen;
  }

  return Buffer.concat(out);
}

/**
 * Strips EXIF/text metadata chunks (eXIf, tEXt, zTXt, iTXt, tIME) from PNG buffers.
 */
function stripPngMetadata(buf: Buffer): Buffer {
  const sig = buf.subarray(0, 8);
  const out: Buffer[] = [sig];
  const STRIP_TYPES = new Set(['eXIf', 'tEXt', 'zTXt', 'iTXt', 'tIME']);
  let offset = 8;

  while (offset + 12 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const totalChunkLen = 12 + length;
    if (offset + totalChunkLen > buf.length) break;

    if (!STRIP_TYPES.has(type)) {
      out.push(buf.subarray(offset, offset + totalChunkLen));
    }

    offset += totalChunkLen;
    if (type === 'IEND') break;
  }

  return Buffer.concat(out);
}

/**
 * Strips EXIF and XMP metadata chunks from WebP RIFF containers cleanly.
 */
function stripWebpMetadata(buf: Buffer): Buffer {
  const chunks: Buffer[] = [];
  let offset = 12; // Skip "RIFF" <4b size> "WEBP"
  const STRIP_FOURCC = new Set(['EXIF', 'XMP ']);

  while (offset + 8 <= buf.length) {
    const fourcc = buf.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = buf.readUInt32LE(offset + 4);
    const paddedSize = chunkSize + (chunkSize % 2);
    const totalLen = 8 + paddedSize;
    if (offset + totalLen > buf.length) {
      chunks.push(buf.subarray(offset));
      break;
    }

    if (!STRIP_FOURCC.has(fourcc)) {
      chunks.push(buf.subarray(offset, offset + totalLen));
    }
    offset += totalLen;
  }

  const body = Buffer.concat(chunks);
  const header = Buffer.alloc(12);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(4 + body.length, 4);
  header.write('WEBP', 8, 'ascii');
  return Buffer.concat([header, body]);
}

export function stripImageMetadata(
  buf: Buffer,
  format: AllowedImageFormat
): Buffer {
  if (format === 'jpeg') return stripJpegMetadata(buf);
  if (format === 'png') return stripPngMetadata(buf);
  return stripWebpMetadata(buf);
}

type CloudinaryUploadHook = (
  buffer: Buffer,
  mimeType: string,
  publicId: string
) => Promise<string> | string;

let cloudinaryUploadHook: CloudinaryUploadHook | null = null;

export function setCloudinaryUploadHookForTest(
  hook: CloudinaryUploadHook | null
): void {
  cloudinaryUploadHook = hook;
}

async function uploadBufferToCloudinary(
  stripped: Buffer,
  format: AllowedImageFormat,
  mimeType: string,
  publicId: string
): Promise<string> {
  if (cloudinaryUploadHook) {
    return await cloudinaryUploadHook(stripped, mimeType, publicId);
  }

  cloudinary.config({
    cloud_name: ENV.CLOUDINARY_CLOUD_NAME,
    api_key: ENV.CLOUDINARY_API_KEY,
    api_secret: ENV.CLOUDINARY_API_SECRET,
    secure: true,
  });

  return new Promise<string>((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'la-suisse-showroom/vehicles',
        public_id: publicId,
        resource_type: 'image',
        format,
        use_filename: false,
        unique_filename: false,
        overwrite: false,
        discard_original_filename: true,
      },
      (err, result) => {
        if (err || !result?.secure_url) {
          reject(err || new Error('CLOUDINARY_EMPTY_RESPONSE'));
          return;
        }
        resolve(result.secure_url);
      }
    );
    uploadStream.end(stripped);
  });
}

export async function storeSanitizedImageUpload(
  rawBuffer: Buffer,
  declaredMime: string
): Promise<
  | { ok: true; filename: string; secureUrl: string }
  | { ok: false; reason: string }
> {
  const detected = detectImageMagicBytes(rawBuffer);
  if (!detected) {
    return { ok: false, reason: 'INVALID_MAGIC_BYTES' };
  }

  const expectedMimeMap: Record<AllowedImageFormat, string> = {
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };
  const expectedMime = expectedMimeMap[detected];
  if (declaredMime !== expectedMime) {
    return { ok: false, reason: 'MIME_MAGIC_MISMATCH' };
  }

  const stripped = stripImageMetadata(rawBuffer, detected);
  const ext = detected === 'jpeg' ? '.jpg' : `.${detected}`;
  const baseId = crypto.randomUUID();
  const filename = `${baseId}${ext}`;

  try {
    const secureUrl = await uploadBufferToCloudinary(
      stripped,
      detected,
      expectedMime,
      baseId
    );
    return {
      ok: true,
      filename,
      secureUrl,
    };
  } catch {
    return { ok: false, reason: 'CLOUDINARY_UPLOAD_FAILED' };
  }
}
