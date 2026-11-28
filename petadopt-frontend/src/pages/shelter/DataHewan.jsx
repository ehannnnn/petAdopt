import { useState } from 'react'
import { Link, useLocation, useOutletContext, useSearchParams } from 'react-router-dom'
import { api } from '../../api'
import { PetPhoto } from '../../components/PetCard'
import StatusHewan from '../../components/shelter/StatusHewan'
import { ErrorBox, Icon, Modal, Notice, Pagination, Spinner } from '../../components/ui'
import { useApi, useTunda } from '../../hooks'
import { formatUmur, STATUS_HEWAN } from '../../utils'

// [label, kunci jumlah dari API, ikon]
const KARTU = [
  ['Total Hewan', 'semua', 'pets'],
  ['Tersedia', 'Tersedia', 'favorite'],
  ['Dalam Proses', 'Dalam Proses', 'hourglass_top'],
  ['Teradopsi', 'Teradopsi', 'home'],
]
// [nilai filter, label, kunci jumlah]
const TAB = [['', 'Semua', 'semua'], ...STATUS_HEWAN.map((s) => [s, s, s])]

function Aksi({ h, onHapus }) {
  const tombol = 'flex h-9 w-9 items-center justify-center rounded-full transition'
  const terkunci = h.status === 'Teradopsi' // BR-06: hewan yang sudah diadopsi tidak boleh dihapus
  return (
    <div className="flex items-center justify-end gap-1.5">
      <Link to={`/hewan/${h.id}`} target="_blank" rel="noreferrer" title="Lihat di katalog" aria-label={`Lihat ${h.nama} di katalog`} className={`${tombol} bg-brand-50 text-brand-700 hover:bg-brand-100`}>
        <Icon name="visibility" className="!text-xl" />
      </Link>
      <Link to={`/shelter/hewan/${h.id}/ubah`} title="Ubah data" aria-label={`Ubah data ${h.nama}`} className={`${tombol} bg-brand-50 text-brand-700 hover:bg-brand-100`}>
        <Icon name="edit" className="!text-xl" />
      </Link>
      <span title={terkunci ? 'Hewan yang sudah diadopsi tidak dapat dihapus' : 'Hapus data'}>
        <button
          type="button"
          disabled={terkunci}
          onClick={() => onHapus(h)}
          aria-label={`Hapus data ${h.nama}`}
          className={`${tombol} bg-red-50 text-red-600 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-red-50`}
        >
          <Icon name="delete" className="!text-xl" />
        </button>
      </span>
    </div>
  )
}

function Nama({ h }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <PetPhoto src={h.foto_utama} alt={`Foto ${h.nama}`} className="h-14 w-14 shrink-0 rounded-2xl" />
      <div className="min-w-0">
        <div className="line-clamp-2 break-words text-label-lg text-on-surface">{h.nama}</div>
        <div className="text-body-sm text-on-surface-variant">{h.kode}</div>
      </div>
    </div>
  )
}

function ModalHapus({ hewan, busy, error, onClose, onHapus }) {
  return (
    <Modal open={!!hewan} onClose={onClose}>
      {hewan && (
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600"><Icon name="delete_forever" /></span>
              <div>
                <p className="text-label-sm uppercase tracking-wide text-red-600">Konfirmasi Penghapusan</p>
                <h2 className="text-headline-sm text-on-surface">Hapus data {hewan.nama}?</h2>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Tutup" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
              <Icon name="close" className="!text-xl" />
            </button>
          </div>

          <p className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-1.5 text-body-sm text-on-surface-variant">
            <Icon name="pets" fill className="!text-base text-brand-600" /> {hewan.nama} • {hewan.ras || hewan.jenis} ({formatUmur(hewan.umur_bulan)})
          </p>

          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-body-sm text-red-800">
            <Icon name="warning" className="!text-xl" />
            <div className="space-y-1">
              <p>Data profil, foto, dan seluruh riwayat medis {hewan.nama} akan dihapus permanen dari sistem.</p>
              {hewan.status === 'Dalam Proses' && (
                <p className="font-semibold">Pengajuan adopsi yang sedang berjalan untuk {hewan.nama} juga akan ikut terhapus.</p>
              )}
            </div>
          </div>

          <ErrorBox error={error} />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="rounded-full bg-brand-50 px-6 py-2.5 text-sm font-semibold text-slate-700 hover:bg-brand-100">Batal</button>
            <button type="button" disabled={busy} onClick={onHapus} className="inline-flex items-center gap-2 rounded-full bg-red-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
              {busy ? 'Menghapus...' : <>Hapus <Icon name="delete" className="!text-lg" /></>}
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default function DataHewan() {
  const { ringkasan } = useOutletContext() // dari AdminLayout
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  // Filter disimpan di URL (?q=luna&status=Tersedia&page=2), sama seperti Katalog
  const q = params.get('q') || ''
  const status = params.get('status') || ''
  const page = params.get('page') || '1'
  const qTunda = useTunda(q)
  const hasil = useApi('shelter/hewan', { q: qTunda, status, page })

  const [pesan, setPesan] = useState(location.state?.pesan ?? null) // pesan sukses dari halaman form
  const [hapus, setHapus] = useState(null) // hewan yang akan dihapus
  const [busy, setBusy] = useState(false)
  const [galatHapus, setGalatHapus] = useState(null)

  const ubahFilter = (baru, opsi) => {
    const sp = new URLSearchParams()
    Object.entries({ q, status, ...baru }).forEach(([k, v]) => v && sp.set(k, v)) // filter baru kembali ke halaman 1
    setParams(sp, opsi)
    setPesan(null)
  }
  const keHalaman = (p) => {
    const sp = new URLSearchParams(params)
    sp.set('page', p)
    setParams(sp)
    setPesan(null)
  }
  const tutupHapus = () => { setHapus(null); setGalatHapus(null) }

  const konfirmasiHapus = async () => {
    setBusy(true)
    setGalatHapus(null)
    try {
      await api(`shelter/hewan/${hapus.id}`, { method: 'DELETE' })
      const nama = hapus.nama
      setHapus(null)
      setPesan(`Data ${nama} berhasil dihapus.`)
      ringkasan.reload() // jumlah hewan di Ringkasan ikut berubah
      // Kalau yang dihapus adalah satu-satunya hewan di halaman ini, mundur satu halaman
      if (hasil.data.data.length === 1 && Number(page) > 1) keHalaman(Number(page) - 1)
      else hasil.reload()
    } catch (e) {
      setGalatHapus(e) // mis. 422: sudah ada adopsi yang disetujui (BR-06)
    }
    setBusy(false)
  }

  const d = hasil.data
  const terfilter = !!(q || status)

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile tracking-tight text-on-surface md:text-headline-lg">Data Hewan</h1>
          <p className="mt-1 text-body-md text-on-surface-variant">Kelola inventaris satwa, status adopsi, dan catatan kondisi kesehatan.</p>
        </div>
        <Link to="/shelter/hewan/tambah" className="btn-primary shadow-[0_4px_20px_-2px_rgba(127,86,217,0.3)]">
          <Icon name="add" className="!text-xl" /> Tambah Hewan
        </Link>
      </header>

      {pesan && <Notice type="success">{pesan}</Notice>}
      {hasil.loading && !d && <Spinner />}
      <ErrorBox error={hasil.error} onRetry={hasil.reload} />

      {d && (
        <>
          <section aria-label="Jumlah hewan" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {KARTU.map(([label, kunci, ikon]) => (
              <div key={kunci} className="card flex items-center justify-between gap-3 p-4 md:p-5">
                <div>
                  <div className="text-label-md text-on-surface-variant">{label}</div>
                  <div className="text-headline-md text-on-surface">{d.counts[kunci]}</div>
                </div>
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary"><Icon name={ikon} fill /></span>
              </div>
            ))}
          </section>

          <section className="card space-y-4 p-4 md:p-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="relative block w-full lg:w-80">
                <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 !text-xl -translate-y-1/2 text-slate-500" />
                <input
                  aria-label="Cari hewan"
                  value={q}
                  onChange={(e) => ubahFilter({ q: e.target.value }, { replace: true })}
                  placeholder="Cari nama hewan atau ras..."
                  className="h-12 w-full rounded-full bg-brand-50 pl-11 pr-4 text-sm outline-none placeholder:text-slate-500 focus:ring-2 focus:ring-brand-500"
                />
              </span>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status">
                {TAB.map(([nilai, label, kunci]) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={status === nilai}
                    onClick={() => ubahFilter({ status: nilai })}
                    className={`chip ${status === nilai ? 'chip-active' : ''}`}
                  >
                    {status === nilai && <Icon name="check" className="!text-lg" />} {label} ({d.counts[kunci]})
                  </button>
                ))}
              </div>
            </div>

            <div className={hasil.loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              {d.data.length === 0 ? (
                <div className="rounded-2xl bg-brand-50 p-10 text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-brand-600"><Icon name="pets" fill /></span>
                  <h2 className="mt-3 text-headline-sm text-on-surface">{terfilter ? 'Tidak ada hewan yang cocok' : 'Belum ada data hewan'}</h2>
                  <p className="mt-1 text-body-sm text-on-surface-variant">
                    {terfilter ? 'Coba kata kunci atau filter status yang lain.' : 'Tambahkan hewan pertama agar tampil di katalog adopsi.'}
                  </p>
                  {terfilter ? (
                    <button type="button" onClick={() => ubahFilter({ q: '', status: '' })} className="btn-secondary mt-5">Reset Filter</button>
                  ) : (
                    <Link to="/shelter/hewan/tambah" className="btn-primary mt-5"><Icon name="add" className="!text-xl" /> Tambah Hewan</Link>
                  )}
                </div>
              ) : (
                <>
                  {/* Di bawah 1280 px (ruang konten sempit karena menu samping): kartu, supaya tombol aksi tidak terpotong */}
                  <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
                    {d.data.map((h) => (
                      <li key={h.id} className="min-w-0 space-y-3 rounded-2xl bg-surface-container-low/60 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <Nama h={h} />
                          <StatusHewan status={h.status} />
                        </div>
                        <p className="text-body-sm text-on-surface-variant">
                          <b className="font-semibold text-on-surface">{h.jenis}</b>{h.ras ? ` ${h.ras}` : ''} • {formatUmur(h.umur_bulan)} • {h.jenis_kelamin}
                        </p>
                        <p className="line-clamp-2 text-body-sm text-on-surface-variant">{h.kondisi_kesehatan}</p>
                        <Aksi h={h} onHapus={setHapus} />
                      </li>
                    ))}
                  </ul>

                  {/* 1280 px ke atas: tabel */}
                  <div className="hidden overflow-x-auto xl:block">
                    <table className="w-full text-left">
                      <caption className="sr-only">Daftar hewan milik shelter</caption>
                      <thead>
                        <tr className="bg-surface-container-low text-on-surface-variant">
                          {['Foto & Nama', 'Jenis', 'Umur', 'Kondisi Kesehatan', 'Status', 'Aksi'].map((t, i, a) => (
                            <th key={t} className={`px-4 py-3 text-label-md ${i === 0 ? 'rounded-l-full' : ''} ${i === a.length - 1 ? 'rounded-r-full text-right' : ''}`}>{t}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {d.data.map((h) => (
                          <tr key={h.id} className="transition-colors hover:bg-surface-container-low/60">
                            <td className="max-w-[240px] px-4 py-3"><Nama h={h} /></td>
                            <td className="max-w-[200px] px-4 py-3">
                              <div className="text-label-md text-on-surface">{h.jenis}</div>
                              <div className="text-body-sm text-on-surface-variant">{h.ras || '-'}</div>
                            </td>
                            <td className="whitespace-nowrap px-4 py-3">
                              <div className="text-label-md text-on-surface">{formatUmur(h.umur_bulan)}</div>
                              <div className="text-body-sm text-on-surface-variant">{h.jenis_kelamin}</div>
                            </td>
                            <td className="max-w-[260px] px-4 py-3 text-body-sm text-on-surface-variant"><span className="line-clamp-2">{h.kondisi_kesehatan}</span></td>
                            <td className="px-4 py-3"><StatusHewan status={h.status} /></td>
                            <td className="px-4 py-3"><Aksi h={h} onHapus={setHapus} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>

            <Pagination meta={d.meta} onPage={keHalaman} satuan="hewan" />
          </section>
        </>
      )}

      <ModalHapus hewan={hapus} busy={busy} error={galatHapus} onClose={tutupHapus} onHapus={konfirmasiHapus} />
    </div>
  )
}