function getByteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header);
  if (!match) return null;

  const [, first, last] = match;
  if (!first && !last) return null;
  if (!first) {
    const length = Number(last);
    return length > 0 && size > 0 ? [Math.max(size - length, 0), size - 1] : [];
  }

  const start = Number(first);
  const end = last ? Math.min(Number(last), size - 1) : size - 1;
  return start <= end ? [start, end] : [];
}

export default {
  async fetch(request, { ASSETS }) {
    const range = request.headers.get('Range');
    if (request.method !== 'GET' || !range) {
      const asset = await ASSETS.fetch(request);
      if (!asset.ok) return asset;
      const headers = new Headers(asset.headers);
      headers.set('Accept-Ranges', 'bytes');
      return new Response(asset.body, { status: asset.status, headers });
    }

    const assetRequest = new Request(request);
    assetRequest.headers.delete('Range');
    assetRequest.headers.delete('If-Range');
    assetRequest.headers.set('Accept-Encoding', 'identity');
    const asset = await ASSETS.fetch(assetRequest);
    if (asset.status !== 200) return asset;

    const headers = new Headers(asset.headers);
    headers.set('Accept-Ranges', 'bytes');
    const ifRange = request.headers.get('If-Range');
    if (ifRange && ifRange !== headers.get('ETag') && ifRange !== headers.get('Last-Modified')) {
      return new Response(asset.body, { headers });
    }

    const bytes = await asset.arrayBuffer();
    const bounds = getByteRange(range, bytes.byteLength);
    headers.delete('Content-Encoding');
    if (!bounds) return new Response(bytes, { headers });

    if (!bounds.length) {
      headers.set('Content-Range', `bytes */${bytes.byteLength}`);
      headers.set('Content-Length', '0');
      return new Response(null, { status: 416, headers });
    }

    const [start, end] = bounds;
    headers.set('Content-Range', `bytes ${start}-${end}/${bytes.byteLength}`);
    headers.set('Content-Length', String(end - start + 1));
    return new Response(new Uint8Array(bytes, start, end - start + 1), { status: 206, headers });
  },
};
