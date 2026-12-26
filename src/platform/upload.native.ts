import { File } from 'expo-file-system';
import type { Video } from './upload';
export type { Video } from './upload';

export async function uploadVideo(url: string, v: Video, headers: Record<string, string>): Promise<{ status: number; body: string }> {
  const r = await new File(v.uri).upload(url, { httpMethod: 'POST', headers: { ...headers, 'Content-Type': v.mime } });
  return { status: r.status, body: r.body };
}
