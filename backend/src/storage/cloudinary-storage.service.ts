import {
  Injectable,
  InternalServerErrorException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomUUID } from 'node:crypto';

export type CloudinaryResourceType = 'image' | 'raw';

export interface CloudinaryUploadResult {
  publicId: string;
  secureUrl: string;
  resourceType: CloudinaryResourceType;
  bytes: number;
}

@Injectable()
export class CloudinaryStorageService {
  constructor(private readonly config: ConfigService) {}

  async upload(
    file: { buffer: Buffer; mimetype: string; originalname: string },
    requestId: string,
  ): Promise<CloudinaryUploadResult> {
    const { cloudName, apiKey, apiSecret } = this.credentials();
    const resourceType: CloudinaryResourceType =
      file.mimetype === 'application/pdf' ? 'raw' : 'image';
    const folder = `church-communications/diffusion-requests/${requestId}`;
    const publicId = resourceType === 'raw'
      ? `${randomUUID()}.pdf`
      : randomUUID();
    const timestamp = Math.floor(Date.now() / 1000);
    const params = { folder, public_id: publicId, timestamp: String(timestamp) };
    const signature = this.sign(params, apiSecret);
    const form = new FormData();
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('folder', folder);
    form.append('public_id', publicId);
    form.append('signature', signature);
    form.append(
      'file',
      new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
      file.originalname,
    );

    let response: Response;
    try {
      response = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`,
        { method: 'POST', body: form },
      );
    } catch {
      throw new ServiceUnavailableException('No se pudo conectar con el servicio de archivos.');
    }

    const payload = (await response.json().catch(() => ({}))) as {
      public_id?: string;
      secure_url?: string;
      resource_type?: string;
      bytes?: number;
      error?: { message?: string };
    };
    if (
      !response.ok ||
      !payload.public_id ||
      !payload.secure_url ||
      (payload.resource_type !== 'image' && payload.resource_type !== 'raw')
    ) {
      throw new ServiceUnavailableException(
        payload.error?.message ?? 'Cloudinary no pudo almacenar el archivo.',
      );
    }

    return {
      publicId: payload.public_id,
      secureUrl: payload.secure_url,
      resourceType: payload.resource_type,
      bytes: payload.bytes ?? file.buffer.byteLength,
    };
  }

  async delete(publicId: string, resourceType: CloudinaryResourceType): Promise<void> {
    const { cloudName, apiKey, apiSecret } = this.credentials();
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = this.sign(
      { public_id: publicId, timestamp: String(timestamp) },
      apiSecret,
    );
    const form = new FormData();
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('public_id', publicId);
    form.append('signature', signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`,
      { method: 'POST', body: form },
    );
    if (!response.ok) {
      throw new InternalServerErrorException('No se pudo eliminar el archivo de Cloudinary.');
    }
  }

  private credentials() {
    const cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.config.get<string>('CLOUDINARY_API_SECRET');
    if (!cloudName || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException(
        'Cloudinary no está configurado. Completá CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY y CLOUDINARY_API_SECRET en el .env del backend.',
      );
    }
    return { cloudName, apiKey, apiSecret };
  }

  private sign(params: Record<string, string>, apiSecret: string): string {
    const serialized = Object.keys(params)
      .sort()
      .map((key) => `${key}=${params[key]}`)
      .join('&');
    return createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');
  }
}
