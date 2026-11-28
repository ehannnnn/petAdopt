import { useState } from 'react'
import { formatTanggal } from '../../utils'
import { Field, Icon, Modal } from '../ui'
import { kolom } from './gaya'

const MAKS = 50 // sama dengan aturan backend
const KOSONG = { judul: '', tanggal: '', keterangan: '' }
const terbaruDulu = (daftar) => [...daftar].sort((a, b) => b.tanggal.localeCompare(a.tanggal)) // tanggal ISO bisa diurutkan sebagai teks

/**
 * Daftar riwayat medis hewan. Perubahan hanya disimpan di form dan baru dikirim saat "Simpan Hewan"
 * (backend mengganti seluruh riwayat dengan daftar terbaru).
 * Letakkan di LUAR elemen <form> utama, karena dialognya punya form sendiri.
 */
export default function RiwayatMedisEditor({ items, onChange, galat }) {
  const [dialog, setDialog] = useState(null) // { index: number | null (baru), data }
  const penuh = items.length >= MAKS

  const simpan = (e) => {
    e.preventDefault()
    const d = { judul: dialog.data.judul.trim(), tanggal: dialog.data.tanggal, keterangan: dialog.data.keterangan.trim() }
    const daftar = dialog.index === null ? [...items, d] : items.map((m, i) => (i === dialog.index ? d : m))
    onChange(terbaruDulu(daftar))
    setDialog(null)
  }
  const set = (k) => ({ value: dialog?.data[k] ?? '', onChange: (e) => setDialog({ ...dialog, data: { ...dialog.data, [k]: e.target.value } }) })

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          disabled={penuh}
          onClick={() => setDialog({ index: null, data: KOSONG })}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-5 py-2.5 text-label-md text-brand-700 transition hover:bg-brand-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon name="add_circle" className="!text-xl" /> Tambah Riwayat
        </button>
      </div>

      {galat.length > 0 && (
        <div role="alert" className="rounded-2xl bg-error-container p-3 text-body-sm text-on-error-container">
          <ul className="list-inside list-disc">{galat.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      )}

      {items.length === 0 ? (
        <p className="rounded-2xl bg-brand-50 p-6 text-center text-body-sm text-on-surface-variant">
          Belum ada catatan. Tambahkan vaksinasi atau pemeriksaan kesehatan agar calon adopter lebih yakin.
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200">
          <div className="hidden grid-cols-[150px_220px_1fr_88px] gap-3 bg-brand-50 px-4 py-3 text-label-md text-on-surface-variant sm:grid">
            <span>Tanggal</span><span>Jenis Tindakan</span><span>Keterangan</span><span className="text-right">Aksi</span>
          </div>
          <ul className="divide-y divide-slate-100">
            {items.map((m, i) => (
              <li key={`${m.tanggal}-${m.judul}-${i}`} className="flex flex-col gap-2 px-4 py-3 sm:grid sm:grid-cols-[150px_220px_1fr_88px] sm:items-center sm:gap-3">
                <span className="flex items-center gap-2 text-body-sm text-on-surface">
                  <Icon name="calendar_today" className="!text-base text-brand-600" /> {formatTanggal(m.tanggal)}
                </span>
                <span>
                  <span className="inline-flex max-w-full items-center rounded-full bg-brand-100 px-3 py-1 text-label-sm text-brand-700">
                    <span className="truncate">{m.judul}</span>
                  </span>
                </span>
                <span className="text-body-sm text-on-surface-variant">{m.keterangan || '-'}</span>
                <span className="flex items-center gap-1 sm:justify-end">
                  <button type="button" onClick={() => setDialog({ index: i, data: m })} aria-label={`Ubah riwayat ${m.judul}`} className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-brand-50">
                    <Icon name="edit" className="!text-xl" />
                  </button>
                  <button type="button" onClick={() => onChange(items.filter((_, n) => n !== i))} aria-label={`Hapus riwayat ${m.judul}`} className="flex h-9 w-9 items-center justify-center rounded-full text-red-600 hover:bg-red-50">
                    <Icon name="delete" className="!text-xl" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal open={!!dialog} onClose={() => setDialog(null)}>
        {dialog && (
          <form onSubmit={simpan} className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-headline-sm text-on-surface">{dialog.index === null ? 'Tambah Riwayat Medis' : 'Ubah Riwayat Medis'}</h2>
              <button type="button" onClick={() => setDialog(null)} aria-label="Tutup" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
                <Icon name="close" className="!text-xl" />
              </button>
            </div>
            <Field label="Jenis Tindakan" required>
              <input required maxLength={100} className={`${kolom} h-12`} placeholder="Contoh: Vaksinasi Rabies" {...set('judul')} />
            </Field>
            <Field label="Tanggal" required>
              <input required type="date" className={`${kolom} h-12`} {...set('tanggal')} />
            </Field>
            <Field label="Keterangan" hint="Opsional, maksimal 1000 karakter">
              <textarea rows={3} maxLength={1000} className={`${kolom} py-3`} placeholder="Catatan dokter, dosis, atau kondisi setelah tindakan" {...set('keterangan')} />
            </Field>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setDialog(null)} className="rounded-full bg-brand-50 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-brand-100">Batal</button>
              <button className="rounded-full bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand-500/20 hover:bg-brand-700">Simpan Catatan</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}