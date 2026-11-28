import { useState } from 'react'
import { ErrorBox, Icon, Modal } from '../ui'
import { kolom } from './gaya'

const MAKS_ALASAN = 500 // sama dengan aturan backend

function Pemohon({ p }) {
  return (
    <p className="flex flex-wrap items-center gap-2 rounded-2xl bg-brand-50 px-4 py-2.5 text-body-sm text-on-surface-variant">
      <Icon name="person" className="!text-lg text-brand-600" /> Pemohon: <b className="font-semibold text-on-surface">{p.nama_lengkap}</b>
      <span className="rounded-full bg-brand-100 px-2.5 py-0.5 font-mono text-[11px] text-brand-700">{p.kode}</span>
    </p>
  )
}

function Kepala({ ikon, warna, judul, sub, onClose }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${warna}`}><Icon name={ikon} /></span>
        <div>
          <h2 className="text-headline-sm text-on-surface">{judul}</h2>
          <p className="text-body-sm text-on-surface-variant">{sub}</p>
        </div>
      </div>
      <button type="button" onClick={onClose} aria-label="Tutup" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
        <Icon name="close" className="!text-xl" />
      </button>
    </div>
  )
}

// Konfirmasi menyetujui pengajuan (status hewan menjadi Teradopsi, BR-03)
export function ModalSetujui({ open, p, busy, error, onClose, onKonfirmasi }) {
  return (
    <Modal open={open} onClose={onClose}>
      {p && (
        <div className="space-y-4">
          <Kepala ikon="check_circle" warna="bg-emerald-100 text-emerald-600" judul={`Setujui pengajuan ${p.nama_lengkap} untuk ${p.hewan.nama}?`} sub="Konfirmasi penerimaan permohonan adopsi" onClose={onClose} />
          <Pemohon p={p} />
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-body-sm text-emerald-900">
            <Icon name="info" className="!text-xl" />
            <p>Status {p.hewan.nama} akan menjadi <b>Teradopsi</b> dan pengajuan masuk ke riwayat adopsi. Serah terima dilakukan langsung antara adopter dan shelter.</p>
          </div>
          <ErrorBox error={error} />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-full bg-brand-50 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-brand-100">Batal</button>
            <button type="button" disabled={busy} onClick={onKonfirmasi} className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand-500/20 hover:bg-brand-700 disabled:opacity-60">
              {busy ? 'Memproses...' : <><Icon name="check_circle" className="!text-lg" /> Ya, Setujui</>}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

// Isi formulir dipisah agar isiannya kosong lagi setiap dialog dibuka (Modal tidak merender isi saat tertutup)
function IsiTolak({ p, busy, error, onClose, onKonfirmasi }) {
  const [alasan, setAlasan] = useState('')
  const [dicoba, setDicoba] = useState(false)
  const kosong = alasan.trim() === ''

  const kirim = (e) => {
    e.preventDefault()
    setDicoba(true)
    if (!kosong) onKonfirmasi(alasan.trim()) // BR-05: alasan wajib
  }
  // Pesan untuk kolom alasan: dari validasi di sini, atau dari server (422) bila aturannya berbeda
  const galatKolom = error?.errors?.alasan_penolakan?.[0]
  const pesanGalat = dicoba && kosong ? 'Alasan penolakan wajib diisi' : galatKolom
  const salah = !!pesanGalat

  return (
    <form onSubmit={kirim} className="space-y-4" noValidate>
      <Kepala ikon="cancel" warna="bg-red-100 text-red-600" judul={`Tolak Pengajuan — ${p.hewan.nama}`} sub="Batalkan proses adopsi untuk pengajuan ini" onClose={onClose} />
      <Pemohon p={p} />
      <div>
        <div className="mb-1.5 flex items-center justify-between text-label-md">
          <label htmlFor="alasan-tolak" className="text-on-surface">Alasan Penolakan <span className="text-error">(wajib)</span></label>
          <span className="text-label-sm text-on-surface-variant">{alasan.length} / {MAKS_ALASAN} karakter</span>
        </div>
        <textarea
          id="alasan-tolak"
          rows={4}
          maxLength={MAKS_ALASAN}
          value={alasan}
          onChange={(e) => setAlasan(e.target.value)}
          aria-invalid={salah}
          aria-describedby={salah ? 'alasan-galat' : undefined}
          placeholder="Tuliskan alasan penolakan pengajuan secara jelas dan sopan..."
          className={`${kolom} py-3 ${salah ? 'ring-2 ring-red-500' : ''}`}
        />
        {salah && <p id="alasan-galat" role="alert" className="mt-1 text-label-sm text-error">{pesanGalat}</p>}
      </div>
      <div className="flex items-start gap-3 rounded-2xl bg-brand-50 p-4 text-body-sm text-on-surface-variant">
        <Icon name="info" className="!text-xl text-brand-600" />
        <p>Alasan akan ditampilkan kepada calon adopter dan status {p.hewan.nama} kembali <b className="text-on-surface">Tersedia</b>.</p>
      </div>
      {!galatKolom && <ErrorBox error={error} />}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="rounded-full bg-brand-50 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-brand-100">Batal</button>
        <button disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
          {busy ? 'Memproses...' : <><Icon name="block" className="!text-lg" /> Konfirmasi Penolakan</>}
        </button>
      </div>
    </form>
  )
}

export function ModalTolak({ open, p, busy, error, onClose, onKonfirmasi }) {
  return (
    <Modal open={open} onClose={onClose}>
      {p && <IsiTolak p={p} busy={busy} error={error} onClose={onClose} onKonfirmasi={onKonfirmasi} />}
    </Modal>
  )
}