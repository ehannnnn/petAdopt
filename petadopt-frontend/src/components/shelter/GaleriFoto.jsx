import { useState } from 'react'
import { Icon } from '../ui'

const TIPE = ['image/jpeg', 'image/png', 'image/webp']
const MAKS_BYTE = 2 * 1024 * 1024 // sama dengan aturan backend: max 2 MB per foto

const ukuran = (b) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

/**
 * Galeri foto hewan.
 * items: gabungan foto yang sudah tersimpan ({ jenis: 'lama' }) dan foto yang baru dipilih ({ jenis: 'baru' }).
 * Foto pertama = foto utama di katalog (backend mengurutkan berdasarkan `urutan`, foto baru ditambahkan di akhir).
 */
export default function GaleriFoto({ items, maks, alt, onTambah, onHapus, galat }) {
  const [ditolak, setDitolak] = useState([])
  const [seret, setSeret] = useState(false)
  const penuh = items.length >= maks

  const terima = (daftar) => {
    let sisa = maks - items.length
    const ok = []
    const gagal = []
    for (const f of Array.from(daftar)) {
      if (!TIPE.includes(f.type)) gagal.push(`${f.name}: format harus JPG, PNG, atau WEBP`)
      else if (f.size > MAKS_BYTE) gagal.push(`${f.name}: ukuran ${ukuran(f.size)} melebihi 2 MB`)
      else if (sisa <= 0) gagal.push(`${f.name}: maksimal ${maks} foto per hewan`)
      else {
        ok.push(f)
        sisa--
      }
    }
    setDitolak(gagal)
    if (ok.length) onTambah(ok)
  }

  return (
    <div className="space-y-4">
      <label
        onDragOver={(e) => { e.preventDefault(); if (!penuh) setSeret(true) }}
        onDragLeave={() => setSeret(false)}
        onDrop={(e) => { e.preventDefault(); setSeret(false); if (!penuh) terima(e.dataTransfer.files) }}
        className={`flex flex-col items-center gap-2 rounded-3xl border-2 border-dashed px-4 py-8 text-center transition focus-within:ring-2 focus-within:ring-brand-500 ${
          penuh ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60' : seret ? 'cursor-pointer border-brand-600 bg-brand-100' : 'cursor-pointer border-brand-300 bg-brand-50 hover:bg-brand-100'
        }`}
      >
        <input
          type="file"
          multiple
          disabled={penuh}
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => { terima(e.target.files); e.target.value = '' }}
        />
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm">
          <Icon name="cloud_upload" />
        </span>
        <span className="text-label-lg text-on-surface">{penuh ? `Batas ${maks} foto tercapai` : 'Seret & lepas foto di sini, atau klik untuk memilih berkas'}</span>
        <span className="text-body-sm text-on-surface-variant">JPG, PNG, atau WEBP, maksimal 2 MB per foto, hingga {maks} foto</span>
        {!penuh && <span className="mt-1 rounded-full bg-brand-100 px-5 py-2 text-label-md text-brand-700">Pilih Berkas</span>}
      </label>

      {(ditolak.length > 0 || galat.length > 0) && (
        <div role="alert" className="rounded-2xl bg-error-container p-3 text-body-sm text-on-error-container">
          <p className="font-semibold">{ditolak.length ? 'Sebagian foto tidak ditambahkan:' : 'Foto belum dapat disimpan:'}</p>
          <ul className="mt-1 list-inside list-disc">
            {[...ditolak, ...galat].map((m) => <li key={m}>{m}</li>)}
          </ul>
        </div>
      )}

      {items.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm text-on-surface-variant">
            <span>Foto pertama menjadi foto utama di katalog. Foto baru ditambahkan di urutan terakhir.</span>
            <span className="font-semibold text-on-surface">{items.length} / {maks} foto</span>
          </div>
          <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {items.map((f, i) => (
              <li key={f.key} className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
                <div className="relative">
                  <img src={f.url} alt={`${alt} ${i + 1}`} className="aspect-[4/3] w-full object-cover" referrerPolicy="no-referrer" />
                  {i === 0 && (
                    <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-brand-600 px-2.5 py-1 text-[11px] font-semibold text-white shadow">
                      <Icon name="star" fill className="!text-sm" /> Foto Utama
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onHapus(f)}
                    aria-label={`Hapus foto ${i + 1}${f.nama ? ` (${f.nama})` : ''}`}
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-red-600 shadow transition hover:bg-red-50"
                  >
                    <Icon name="delete" className="!text-lg" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 px-3 py-2 text-[11px] text-on-surface-variant">
                  <span className="flex min-w-0 items-center gap-1">
                    <Icon name={f.jenis === 'baru' ? 'schedule' : 'check_circle'} className="!text-sm" />
                    <span className="truncate">{f.jenis === 'baru' ? f.nama : 'Tersimpan'}</span>
                  </span>
                  <span className="shrink-0">{f.jenis === 'baru' ? ukuran(f.ukuran) : ''}</span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}