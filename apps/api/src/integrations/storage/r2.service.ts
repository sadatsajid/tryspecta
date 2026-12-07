import {
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { createHmac, createHash, randomUUID } from 'node:crypto';
import { readR2Config, TryOnConfigError } from '../../config/try-on-env';

const R2_REGION = 'auto';
const SIGNED_HEADERS = 'host';
const UNSIGNED_PAYLOAD = 'UNSIGNED-PAYLOAD';

function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

function hmac(key: Buffer | string, value: string): Buffer {
  return createHmac('sha256', key).update(value).digest();
}

function toAmzDate(date: Date): string {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, '');
}

function encodeRfc3986(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function encodeObjectKey(key: string): string {
  return key
    .split('/')
    .map((segment) => encodeRfc3986(segment))
    .join('/');
}

function extensionForMimeType(mimeType: string): string {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    default:
      return 'bin';
  }
}

@Injectable()
export class R2Service {
  private get config(): ReturnType<typeof readR2Config> {
    try {
      return readR2Config();
    } catch (error) {
      if (error instanceof TryOnConfigError) {
        throw new ServiceUnavailableException(
          'Try-on storage is not configured yet. Set the R2_* environment variables.',
        );
      }

      throw error;
    }
  }

  private get host(): string {
    return `${this.config.accountId}.r2.cloudflarestorage.com`;
  }

  createRawUploadTarget(
    userId: string,
    mimeType: string,
  ): {
    objectKey: string;
    uploadMethod: 'PUT';
    uploadUrl: string;
    headers: Record<string, string>;
  } {
    const extension = extensionForMimeType(mimeType);
    const datePrefix = new Date().toISOString().slice(0, 10);
    const objectKey = `try-on/raw/${userId}/${datePrefix}/${randomUUID()}.${extension}`;

    return {
      objectKey,
      uploadMethod: 'PUT',
      uploadUrl: this.createPresignedUrl('PUT', objectKey, 300),
      headers: {
        'content-type': mimeType,
      },
    };
  }

  buildSourceImageObjectKey(userId: string, sourceImageId: string): string {
    return `try-on/source/${userId}/${sourceImageId}.webp`;
  }

  buildSourceImageThumbnailObjectKey(
    userId: string,
    sourceImageId: string,
  ): string {
    return `try-on/source-thumbs/${userId}/${sourceImageId}.webp`;
  }

  buildResultObjectKey(
    userId: string,
    resultId: string,
    mimeType: string,
  ): string {
    return `try-on/results/${userId}/${resultId}.${extensionForMimeType(mimeType)}`;
  }

  isAllowedRawObjectKeyForUser(objectKey: string, userId: string): boolean {
    return objectKey.startsWith(`try-on/raw/${userId}/`);
  }

  createSignedReadUrl(objectKey: string, expiresInSeconds = 300): string {
    return this.createPresignedUrl('GET', objectKey, expiresInSeconds);
  }

  async getObject(
    objectKey: string,
  ): Promise<{ buffer: Buffer; contentType: string | null }> {
    const response = await fetch(
      this.createPresignedUrl('GET', objectKey, 300),
      {
        method: 'GET',
        cache: 'no-store',
      },
    );

    if (!response.ok) {
      throw new InternalServerErrorException(
        `Failed to read object "${objectKey}" from storage`,
      );
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    return {
      buffer,
      contentType: response.headers.get('content-type'),
    };
  }

  async putObject(
    objectKey: string,
    buffer: Buffer,
    contentType: string,
  ): Promise<void> {
    const response = await fetch(
      this.createPresignedUrl('PUT', objectKey, 300),
      {
        method: 'PUT',
        headers: {
          'content-type': contentType,
        },
        body: new Uint8Array(buffer),
        cache: 'no-store',
      },
    );

    if (!response.ok) {
      throw new InternalServerErrorException(
        `Failed to write object "${objectKey}" to storage`,
      );
    }
  }

  async deleteObject(objectKey: string): Promise<void> {
    const response = await fetch(
      this.createPresignedUrl('DELETE', objectKey, 300),
      {
        method: 'DELETE',
        cache: 'no-store',
      },
    );

    if (!response.ok && response.status !== 404 && response.status !== 204) {
      throw new InternalServerErrorException(
        `Failed to delete object "${objectKey}" from storage`,
      );
    }
  }

  private createPresignedUrl(
    method: 'GET' | 'PUT' | 'DELETE',
    objectKey: string,
    expiresInSeconds: number,
  ): string {
    const now = new Date();
    const amzDate = toAmzDate(now);
    const dateStamp = amzDate.slice(0, 8);
    const credentialScope = `${dateStamp}/${R2_REGION}/s3/aws4_request`;
    const canonicalUri = `/${this.config.bucketName}/${encodeObjectKey(objectKey)}`;

    const queryEntries = [
      ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
      ['X-Amz-Credential', `${this.config.accessKeyId}/${credentialScope}`],
      ['X-Amz-Date', amzDate],
      ['X-Amz-Expires', String(expiresInSeconds)],
      ['X-Amz-SignedHeaders', SIGNED_HEADERS],
    ] as const;

    const canonicalQueryString = queryEntries
      .map(([key, value]) => `${encodeRfc3986(key)}=${encodeRfc3986(value)}`)
      .sort()
      .join('&');

    const canonicalRequest = [
      method,
      canonicalUri,
      canonicalQueryString,
      `host:${this.host}\n`,
      SIGNED_HEADERS,
      UNSIGNED_PAYLOAD,
    ].join('\n');

    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      sha256Hex(canonicalRequest),
    ].join('\n');

    const signingKey = hmac(
      hmac(
        hmac(hmac(`AWS4${this.config.secretAccessKey}`, dateStamp), R2_REGION),
        's3',
      ),
      'aws4_request',
    );
    const signature = createHmac('sha256', signingKey)
      .update(stringToSign)
      .digest('hex');

    return `https://${this.host}${canonicalUri}?${canonicalQueryString}&X-Amz-Signature=${signature}`;
  }
}
