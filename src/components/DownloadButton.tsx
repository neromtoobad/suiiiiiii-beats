'use client';

import { useState } from 'react';
import { walrusBlobUrl } from '@/lib/walrus';
import { Download } from './icons';

interface DownloadButtonProps {
  blobId: string;
  title: string;
  className?: string;
  label?: string;
}

// Downloads the blob client-side: the Walrus aggregator allows CORS (`*`), so
// the browser fetches the full file, we sniff the format for a sensible name,
// and trigger a real save via an object URL. No server proxy → no Vercel
// serverless response-size cap, and a cross-origin <a download> (which browsers
// ignore) is avoided.
export function DownloadButton({
  blobId,
  title,
  className = 'btn-accent w-fit',
  label = 'Download audio',
}: DownloadButtonProps) {
  const [state, setState] = useState<'idle' | 'downloading' | 'error'>('idle');

  async function handleDownload() {
    if (state === 'downloading') return;
    try {
      setState('downloading');
      const res = await fetch(walrusBlobUrl(blobId));
      if (!res.ok) throw new Error(`Walrus ${res.status}`);
      const blob = await res.blob();

      const head = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
      const isWav =
        head[0] === 0x52 &&
        head[1] === 0x49 &&
        head[2] === 0x46 &&
        head[3] === 0x46; // "RIFF"
      const ext = isWav ? 'wav' : 'mp3';
      const safe = (title || 'beat').replace(/[^\w-]+/g, '_').slice(0, 60);

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safe}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setState('idle');
    } catch {
      setState('error');
    }
  }

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={state === 'downloading'}
      className={className}
    >
      <Download className="h-4 w-4" />
      {state === 'downloading'
        ? 'Downloading…'
        : state === 'error'
          ? 'Retry download'
          : label}
    </button>
  );
}
