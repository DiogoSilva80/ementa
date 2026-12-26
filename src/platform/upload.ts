export interface Video { uri: string; mime: string; file?: Blob }

/** Envia o vídeo tal como está, no corpo do pedido (browser). */
export async function uploadVideo(url: string, v: Video, headers: Record<string, string>): Promise<{ status: number; body: string }> {
  const body = v.file ?? (await (await fetch(v.uri)).blob());
  const r = await fetch(url, { method: 'POST', headers: { ...headers, 'Content-Type': v.mime }, body });
  return { status: r.status, body: await r.text() };
}
