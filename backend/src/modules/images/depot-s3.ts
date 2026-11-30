import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import type { DepotFichiers } from './images.service';

export interface ReglagesStockage {
  endpoint: string;
  accessKey: string;
  secretKey: string;
  bucket: string;
  region: string;
  publicUrl: string;
}

/**
 * Le compartiment, s'il est entièrement configuré (clés, nom, adresse
 * publique) ; sinon `null` et le dépôt reste éteint. Cloudflare R2 parle S3 :
 * même client, avec son adresse (`endpoint`) et la région « auto ».
 */
export function creerDepotS3(r: ReglagesStockage | undefined): DepotFichiers | null {
  if (!r?.accessKey || !r.secretKey || !r.bucket || !r.publicUrl) return null;
  const client = new S3Client({
    region: r.region || 'auto',
    ...(r.endpoint ? { endpoint: r.endpoint } : {}),
    credentials: { accessKeyId: r.accessKey, secretAccessKey: r.secretKey },
  });
  return {
    async envoyer(cle, contenu, type) {
      await client.send(
        new PutObjectCommand({
          Bucket: r.bucket,
          Key: cle,
          Body: contenu,
          ContentType: type,
          // Le nom est l'empreinte du contenu : il ne changera jamais.
          CacheControl: 'public, max-age=31536000, immutable',
        }),
      );
    },
  };
}

/** L'adresse publique, sans « / » final. */
export function adressePublique(r: ReglagesStockage | undefined): string {
  return (r?.publicUrl ?? '').trim().replace(/\/+$/, '');
}
