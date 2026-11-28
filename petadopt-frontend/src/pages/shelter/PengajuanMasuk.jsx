import { Link, useSearchParams } from 'react-router-dom'
import { PetPhoto } from '../../components/PetCard'
import { jamWib, tanggalWib } from '../../components/shelter/waktu'
import { ErrorBox, Icon, Pagination, Spinner, StatusBadge } from '../../components/ui'
import { useApi } from '../../hooks'
import { formatUmur, initials } from '../../utils'

const STATUS = ['Diajukan', 'Diproses', 'Disetujui', 'Ditolak', 'Dibatalkan']
// [nilai filter, label, kunci jumlah dari API]
const TAB = [['', 'Semua', 'semua'], ...STATUS.map((s) => [s, s, s])]
const TITIK = { Diajukan: 'bg-brand-400', Diproses: 'bg-sky-500' }

function InisialPemohon({ nama }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-container text-label-md font-semibold text-primary">
      {initials(nama)}
    </span>
  )
}

function Hewan({ h }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <PetPhoto src={h.foto_utama} alt={`Foto ${h.nama}`} className="h-12 w-12 shrink-0 rounded-xl" />
      <div className="min-w-0">
        <div className="truncate text-label-lg text-on-surface">{h.nama}</div>
        <div className="truncate text-body-sm text-on-surface-variant">{h.ras || h.jenis} • {formatUmur(h.umur_bulan)}</div>
      </div>
    </div>
  )
}

// Pengajuan yang masih menunggu tindakan shelter dibuat lebih menonjol
function Tinjau({ p }) {
  const perluTindakan = p.status === 'Diajukan' || p.status === 'Diproses'
  return (
    <Link
      to={`/shelter/pengajuan/${p.id}`}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-5 py-2 text-label-md transition ${
        perluTindakan ? 'bg-primary-container text-white shadow-[0_2px_8px_rgba(127,86,217,0.2)] hover:bg-primary' : 'bg-secondary-container text-primary hover:bg-brand-200'
      }`}
    >
      Tinjau <Icon name="chevron_right" className="!text-lg" />
    </Link>
  )
}

export default function PengajuanMasuk() {
  const [params, setParams] = useSearchParams()
  // Filter disimpan di URL (?status=Diajukan&page=2), sama seperti halaman Data Hewan
  const status = params.get('status') || ''
  const page = params.get('page') || '1'
  const hasil = useApi('shelter/pengajuan', { status, page })

  const pilihStatus = (nilai) => setParams(nilai ? { status: nilai } : {}) // filter baru kembali ke halaman 1
  const keHalaman = (p) => {
    const sp = new URLSearchParams(params)
    sp.set('page', p)
    setParams(sp)
  }

  const d = hasil.data

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="mb-1 flex items-center gap-2 text-label-sm uppercase tracking-wide text-primary">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Manajemen Verifikasi Adopsi
          </p>
          <h1 className="text-headline-lg-mobile tracking-tight text-on-surface md:text-headline-lg">Pengajuan Masuk</h1>
          <p className="mt-1 text-body-md text-on-surface-variant">Tinjau dan proses berkas formulir permohonan adopsi dari calon orang tua asuh secara terstruktur dan amanah.</p>
        </div>
        {d && (
          <div className="card flex items-center gap-3 px-5 py-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary"><Icon name="assignment_late" fill /></span>
            <div>
              <div className="flex items-baseline gap-2"><span className="text-headline-md text-on-surface">{d.counts.perlu_tindakan}</span> <span className="text-label-md text-primary">Perlu Tindakan</span></div>
              <div className="text-body-sm text-on-surface-variant">{d.counts.baru_hari_ini} berkas baru hari ini</div>
            </div>
          </div>
        )}
      </header>

      {hasil.loading && !d && <Spinner />}
      <ErrorBox error={hasil.error} onRetry={hasil.reload} />

      {d && (
        <section className="card space-y-4 p-4 md:p-6">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter status">
            {TAB.map(([nilai, label, kunci]) => (
              <button key={label} type="button" aria-pressed={status === nilai} onClick={() => pilihStatus(nilai)} className={`chip ${status === nilai ? 'chip-active' : ''}`}>
                {status === nilai ? <Icon name="check" className="!text-lg" /> : TITIK[nilai] && <span className={`h-1.5 w-1.5 rounded-full ${TITIK[nilai]}`} />}
                {label} ({d.counts[kunci]})
              </button>
            ))}
          </div>

          <div className={hasil.loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            {d.data.length === 0 ? (
              <div className="rounded-2xl bg-brand-50 p-10 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-brand-600"><Icon name="inbox" /></span>
                <h2 className="mt-3 text-headline-sm text-on-surface">{status ? `Belum ada pengajuan berstatus ${status}` : 'Belum ada pengajuan masuk'}</h2>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  {status ? 'Pilih status lain atau tampilkan semua pengajuan.' : 'Pengajuan akan muncul di sini saat calon adopter mengajukan adopsi untuk hewan Anda.'}
                </p>
                {status && <button type="button" onClick={() => pilihStatus('')} className="btn-secondary mt-5">Tampilkan Semua</button>}
              </div>
            ) : (
              <>
                {/* Di bawah 1280 px (ruang konten sempit karena menu samping): kartu, supaya tombol Tinjau tidak terpotong */}
                <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
                  {d.data.map((p) => (
                    <li key={p.id} className="min-w-0 space-y-3 rounded-2xl bg-surface-container-low/60 p-4">
                      <div className="flex items-center gap-3">
                        <InisialPemohon nama={p.nama_lengkap} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-label-lg text-on-surface">{p.nama_lengkap}</div>
                          <div className="truncate text-body-sm text-on-surface-variant">{p.telepon}</div>
                        </div>
                        <StatusBadge status={p.status} />
                      </div>
                      <Hewan h={p.hewan} />
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-body-sm text-on-surface-variant">{tanggalWib(p.created_at)} • {jamWib(p.created_at)}</p>
                        <Tinjau p={p} />
                      </div>
                    </li>
                  ))}
                </ul>

                {/* 1280 px ke atas: tabel */}
                <div className="hidden overflow-x-auto xl:block">
                  <table className="w-full text-left">
                    <caption className="sr-only">Daftar pengajuan adopsi yang masuk</caption>
                    <thead>
                      <tr className="bg-surface-container-low text-on-surface-variant">
                        {['Pemohon', 'Hewan', 'Tanggal Pengajuan', 'Status', 'Aksi'].map((t, i, a) => (
                          <th key={t} className={`px-4 py-3 text-label-md ${i === 0 ? 'rounded-l-full' : ''} ${i === a.length - 1 ? 'rounded-r-full text-right' : ''}`}>{t}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {d.data.map((p) => (
                        <tr key={p.id} className="transition-colors hover:bg-surface-container-low/60">
                          <td className="max-w-[260px] px-4 py-3">
                            <div className="flex items-center gap-3">
                              <InisialPemohon nama={p.nama_lengkap} />
                              <div className="min-w-0">
                                <div className="truncate text-label-lg text-on-surface">{p.nama_lengkap}</div>
                                <div className="truncate text-body-sm text-on-surface-variant">{p.telepon}</div>
                              </div>
                            </div>
                          </td>
                          <td className="max-w-[240px] px-4 py-3"><Hewan h={p.hewan} /></td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <div className="text-label-md text-on-surface">{tanggalWib(p.created_at)}</div>
                            <div className="text-body-sm text-on-surface-variant">{jamWib(p.created_at)}</div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3"><StatusBadge status={p.status} /></td>
                          <td className="whitespace-nowrap px-4 py-3 text-right"><Tinjau p={p} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <Pagination meta={d.meta} onPage={keHalaman} satuan="pengajuan" />
        </section>
      )}
    </div>
  )
}