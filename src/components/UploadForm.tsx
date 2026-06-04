'use client';

import { useState } from 'react';
import {
  useCurrentAccount,
  useSignAndExecuteTransaction,
} from '@mysten/dapp-kit';
import { uploadAudioBlob } from '@/lib/walrus';
import { buildMintAndListTx } from '@/lib/marketplace';
import { SUI_CHAIN } from '@/lib/sui';

const GENRES = ['Trap', 'Drill', 'Afrobeats', 'Amapiano', 'RnB', 'Other'] as const;
const LICENSES = [
  { value: 0, label: 'Personal' },
  { value: 1, label: 'Commercial' },
  { value: 2, label: 'Exclusive' },
] as const;

const MAX_FILE_SIZE = 50 * 1024 * 1024;

const inputClass =
  'w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-accent/60 focus:ring-1 focus:ring-accent/40 disabled:cursor-not-allowed disabled:opacity-50';
const labelClass = 'text-sm font-medium text-white/70';

type Status = 'idle' | 'uploading' | 'minting' | 'done' | 'error';

export function UploadForm() {
  const account = useCurrentAccount();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  const [title, setTitle] = useState('');
  const [bpm, setBpm] = useState('');
  const [genre, setGenre] = useState<(typeof GENRES)[number]>('Trap');
  const [licenseType, setLicenseType] = useState<0 | 1 | 2>(0);
  const [price, setPrice] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [blobId, setBlobId] = useState<string | null>(null);
  const [txDigest, setTxDigest] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const network = process.env.NEXT_PUBLIC_WALRUS_NETWORK || 'testnet';
  const disabled = status !== 'idle';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!account) {
      setErrorMessage('Connect your wallet before listing.');
      setStatus('error');
      return;
    }
    if (!file) {
      setErrorMessage('Pick an audio file.');
      setStatus('error');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage('File exceeds 50 MB limit.');
      setStatus('error');
      return;
    }

    try {
      setErrorMessage(null);
      setStatus('uploading');

      const bytes = new Uint8Array(await file.arrayBuffer());

      // 53 epochs = Walrus testnet's max retention. The old default of 3 was
      // far too short and beats' audio expired off Walrus within days.
      const uploadedBlobId = await uploadAudioBlob(bytes, 53);
      setBlobId(uploadedBlobId);

      setStatus('minting');

      const tx = buildMintAndListTx({
        title,
        bpm: parseInt(bpm, 10),
        genre,
        walrusBlobId: uploadedBlobId,
        licenseType,
        priceMist: BigInt(Math.round(parseFloat(price) * 1_000_000_000)),
      });
      tx.setSender(account.address);

      const result = await signAndExecute({
        transaction: tx,
        chain: SUI_CHAIN,
      });
      setTxDigest(result.digest);
      setStatus('done');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unknown error');
      setStatus('error');
    }
  }

  function resetForm() {
    setTitle('');
    setBpm('');
    setGenre('Trap');
    setLicenseType(0);
    setPrice('');
    setFile(null);
    setStatus('idle');
    setBlobId(null);
    setTxDigest(null);
    setErrorMessage(null);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-strong flex flex-col gap-5 rounded-2xl p-6 shadow-card md:p-7"
    >
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-white">
          List a Beat
        </h2>
        <p className="text-sm text-white/50">
          Upload to Walrus, mint as an NFT on Sui.
        </p>
      </div>

      <fieldset disabled={disabled} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="title" className={labelClass}>
            Title
          </label>
          <input
            id="title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Late Night Drive"
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="bpm" className={labelClass}>
              BPM
            </label>
            <input
              id="bpm"
              type="number"
              required
              min={40}
              max={300}
              value={bpm}
              onChange={(e) => setBpm(e.target.value)}
              placeholder="140"
              className={`${inputClass} font-mono tabular`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="genre" className={labelClass}>
              Genre
            </label>
            <select
              id="genre"
              value={genre}
              onChange={(e) =>
                setGenre(e.target.value as (typeof GENRES)[number])
              }
              className={inputClass}
            >
              {GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="license" className={labelClass}>
              License
            </label>
            <select
              id="license"
              value={licenseType}
              onChange={(e) =>
                setLicenseType(Number(e.target.value) as 0 | 1 | 2)
              }
              className={inputClass}
            >
              {LICENSES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="price" className={labelClass}>
              Price (SUI)
            </label>
            <input
              id="price"
              type="number"
              required
              min={0}
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.50"
              className={`${inputClass} font-mono tabular`}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="file" className={labelClass}>
            Audio file (MP3 or WAV, max 50 MB)
          </label>
          <input
            id="file"
            type="file"
            required
            accept="audio/mpeg,audio/wav,.mp3,.wav"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-sm text-gray-400 file:mr-4 file:rounded-md file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
          />
          {file && (
            <span className="text-xs text-gray-500">
              {file.name} — {(file.size / 1024 / 1024).toFixed(2)} MB
            </span>
          )}
        </div>
      </fieldset>

      {status === 'uploading' && (
        <div className="glass flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-white">
          <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
          Uploading to Walrus…
        </div>
      )}

      {status === 'minting' && (
        <div className="glass rounded-lg px-3 py-2.5 text-sm text-white">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
            Minting NFT…
          </div>
          {blobId && (
            <div className="mt-1.5 break-all font-mono text-xs text-white/40">
              Blob ID: {blobId}
            </div>
          )}
        </div>
      )}

      {status === 'done' && txDigest && (
        <div className="rounded-xl border border-accent/30 bg-accent/[0.08] px-3.5 py-3 text-sm text-fg">
          <div className="font-display font-semibold">Beat listed.</div>
          <a
            href={`https://suiscan.xyz/${network}/tx/${txDigest}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block break-all font-mono text-xs text-accent underline"
          >
            View on Suiscan: {txDigest}
          </a>
          {blobId && (
            <div className="mt-1 break-all font-mono text-xs text-white/40">
              Blob ID: {blobId}
            </div>
          )}
          <button
            type="button"
            onClick={resetForm}
            className="mt-2 block text-xs text-white/70 underline hover:text-white"
          >
            List another
          </button>
        </div>
      )}

      {status === 'error' && errorMessage && (
        <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          {errorMessage}
          <button
            type="button"
            onClick={() => setStatus('idle')}
            className="ml-2 text-xs text-red-200 underline hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}

      <button type="submit" disabled={disabled} className="btn-accent w-full">
        {status === 'uploading'
          ? 'Uploading…'
          : status === 'minting'
            ? 'Minting…'
            : 'Upload & List Beat'}
      </button>
    </form>
  );
}
