import { Link, useOutletContext } from 'react-router-dom'
import { ErrorBox, Icon, Spinner, StatusBadge } from '../../components/ui'
import { formatTanggal, initials } from '../../utils'

// Warna batang disamakan dengan StatusBadge supaya satu status selalu tampil dengan warna yang sama.
const BATANG = [
  ['Diajukan', 'bg-brand-300'],
  ['Diproses', 'bg-sky-300'],
  ['Disetujui', 'bg-emerald-500'],
  ['Ditolak', 'bg-red-300'],
  ['Dibatalkan', 'bg-slate-300'],
]
const TINGGI_MAKS = 192 // tinggi batang terpanjang (px)

const TITIK_HEWAN = { Tersedia: 'bg-brand-600', 'Dalam Proses': 'bg-slate-500', Teradopsi: 'bg-emerald-500' }
const TITIK_PENGAJUAN = { Diajukan: 'bg-brand-400', Diproses: 'bg-sky-500' }

function Chip({ titik, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-3 py-1.5 text-label-sm text-on-surface-variant">
      {titik && <span className={`h-1.5 w-1.5 rounded-full ${titik}`} />}
      {children}
    </span>
  )
}

function Statistik({ judul, angka, ikon, children }) {
  return (
    <div className="card flex flex-col justify-between p-6 transition hover:shadow-[0_12px_28px_-4px_rgba(127,86,217,0.12),0_4px_10px_-2px_rgba(16,24,40,0.06)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="text-label-md text-on-surface-variant">{judul}</span>
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary">
          <Icon name={ikon} fill />
        </span>
      </div>
      <div>
        <div className="mb-4 text-display-hero leading-none text-on-surface">{angka}</div>
        <div className="flex flex-wrap gap-1.5">{children}</div>
      </div>
    </div>
  )
}

// Grafik batang tanpa library: tinggi tiap batang dibandingkan dengan jumlah terbanyak.
// Kelima batang selalu muat di layar 360 px (label diperkecil), jadi tidak perlu digeser.
function GrafikStatus({ data }) {
  const jumlah = (s) => data[s] ?? 0
  const maks = Math.max(...BATANG.map(([s]) => jumlah(s)))
  const ringkas = BATANG.map(([s]) => `${s} ${jumlah(s)}`).join(', ')

  return (
    // role="img" + aria-label: pembaca layar mendapat ringkasan angka, bukan batang kosong
    <div role="img" aria-label={`Jumlah pengajuan per status: ${ringkas}`} className="flex items-end justify-around gap-1 pt-2 sm:gap-8 sm:px-6">
      {BATANG.map(([status, warna]) => {
        const n = jumlah(status)
        const sorot = status === 'Disetujui' // hasil akhir yang dituju platform
        const tinggi = n === 0 ? 4 : Math.max(8, Math.round((n / maks) * TINGGI_MAKS))
        return (
          <div key={status} className="flex min-w-0 flex-1 flex-col items-center">
            <span className={`mb-2 ${sorot ? 'text-label-lg font-bold text-emerald-700' : 'text-label-md font-semibold text-on-surface-variant'}`}>{n}</span>
            <div
              style={{ height: tinggi }}
              className={`w-full max-w-[72px] rounded-t-[36px] transition-all duration-300 ${n === 0 ? 'bg-slate-200' : warna} ${sorot && n > 0 ? 'shadow-[0_4px_16px_rgba(16,185,129,0.3)]' : ''}`}
            />
            <span className={`mt-4 text-center text-label-sm sm:text-label-md ${sorot ? 'font-semibold text-on-surface' : 'text-on-surface-variant'}`}>{status}</span>
          </div>
        )
      })}
    </div>
  )
}

// Bagian kecil yang dipakai bersama oleh tabel (layar lebar) dan daftar kartu (layar kecil)
function InisialPemohon({ nama }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary-container text-label-md font-semibold text-primary">
      {initials(nama)}
    </span>
  )
}

function TombolTinjau({ id }) {
  return (
    <Link
      to={`/shelter/pengajuan/${id}`}
      className="inline-flex shrink-0 rounded-full bg-primary-container px-5 py-2 text-label-md text-white shadow-[0_2px_8px_rgba(127,86,217,0.2)] transition hover:bg-primary"
    >
      Tinjau
    </Link>
  )
}

export default function Ringkasan() {
  const { ringkasan } = useOutletContext() // diambil oleh AdminLayout
  const { data, loading, error, reload } = ringkasan

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-headline-lg-mobile tracking-tight text-on-surface md:text-headline-lg">Ringkasan Operasional</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">Pantau aktivitas adopsi, data satwa, dan pengajuan masuk secara terpadu.</p>
      </header>

      {loading && !data && <Spinner />}
      <ErrorBox error={error} onRetry={reload} />

      {data && (
        <>
          <section aria-label="Statistik utama" className="grid gap-6 md:grid-cols-3">
            <Statistik judul="Total Hewan" angka={data.hewan.total} ikon="pets">
              {['Tersedia', 'Dalam Proses', 'Teradopsi'].map((s) => (
                <Chip key={s} titik={TITIK_HEWAN[s]}>{s} {data.hewan[s]}</Chip>
              ))}
            </Statistik>

            <Statistik judul="Pengajuan Aktif" angka={data.pengajuan.Diajukan + data.pengajuan.Diproses} ikon="assignment">
              {['Diajukan', 'Diproses'].map((s) => (
                <Chip key={s} titik={TITIK_PENGAJUAN[s]}>{s} {data.pengajuan[s]}</Chip>
              ))}
            </Statistik>

            <Statistik judul="Adopsi Berhasil" angka={data.adopsi_berhasil} ikon="verified">
              <span className="inline-flex items-center gap-1.5 rounded-2xl bg-surface-container-low px-3 py-1.5 text-label-sm text-primary">
                <Icon name="favorite" fill className="!text-base" /> Sahabat telah menemukan rumah permanen
              </span>
            </Statistik>
          </section>

          <section className="card p-4 sm:p-6">
            <h2 className="text-headline-sm text-on-surface">Pengajuan per Status</h2>
            <p className="mb-6 mt-1 text-body-sm text-on-surface-variant">Distribusi seluruh berkas pengajuan adopsi masuk</p>
            <GrafikStatus data={data.pengajuan} />
          </section>

          <section className="card p-4 sm:p-6">
            <h2 className="text-headline-sm text-on-surface">Pengajuan Terbaru</h2>
            <p className="mb-6 mt-1 text-body-sm text-on-surface-variant">5 pengajuan terakhir yang masuk ke shelter Anda</p>

            {data.terbaru.length === 0 ? (
              <p className="rounded-2xl bg-surface-container-low p-8 text-center text-body-sm text-on-surface-variant">
                Belum ada pengajuan adopsi yang masuk.
              </p>
            ) : (
              <>
                {/* Di bawah 1280 px (ruang konten sempit karena menu samping): daftar kartu, supaya tombol Tinjau
                    langsung terlihat tanpa menggeser tabel */}
                <ul className="space-y-3 xl:hidden">
                  {data.terbaru.map((p) => (
                    <li key={p.id} className="rounded-2xl bg-surface-container-low/60 p-4">
                      <div className="flex items-center gap-3">
                        <InisialPemohon nama={p.nama_lengkap} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-label-lg text-on-surface">{p.nama_lengkap}</div>
                          <div className="truncate text-body-sm text-on-surface-variant">{p.pemohon?.email}</div>
                        </div>
                        <StatusBadge status={p.status} />
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-3">
                        <p className="min-w-0 text-body-sm text-on-surface-variant">
                          <b className="font-semibold text-on-surface">{p.hewan?.nama}</b> · {p.hewan?.ras || p.hewan?.jenis}
                          <span className="block">{formatTanggal(p.created_at)}</span>
                        </p>
                        <TombolTinjau id={p.id} />
                      </div>
                    </li>
                  ))}
                </ul>

                {/* 1280 px ke atas: tabel */}
                <div className="hidden overflow-x-auto xl:block">
                  <table className="w-full min-w-[600px] text-left">
                    <thead>
                      <tr className="bg-surface-container-low text-on-surface-variant">
                        {['Pemohon', 'Hewan', 'Tanggal', 'Status', 'Aksi'].map((t, i, a) => (
                          <th
                            key={t}
                            className={`px-4 py-3 text-label-md ${i === 0 ? 'rounded-l-full' : ''} ${i === a.length - 1 ? 'rounded-r-full text-right' : ''}`}
                          >
                            {t}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.terbaru.map((p) => (
                        <tr key={p.id} className="transition-colors hover:bg-surface-container-low/60">
                          <td className="max-w-[280px] px-4 py-4">
                            <div className="flex items-center gap-3">
                              <InisialPemohon nama={p.nama_lengkap} />
                              <div className="min-w-0">
                                <div className="truncate text-label-lg text-on-surface">{p.nama_lengkap}</div>
                                <div className="truncate text-body-sm text-on-surface-variant">{p.pemohon?.email}</div>
                              </div>
                            </div>
                          </td>
                          <td className="max-w-[200px] px-4 py-4">
                            <div className="truncate text-label-md text-on-surface">{p.hewan?.nama}</div>
                            <div className="truncate text-body-sm text-on-surface-variant">{p.hewan?.ras || p.hewan?.jenis}</div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-4 text-body-sm text-on-surface-variant">{formatTanggal(p.created_at)}</td>
                          <td className="whitespace-nowrap px-4 py-4"><StatusBadge status={p.status} /></td>
                          <td className="whitespace-nowrap px-4 py-4 text-right"><TombolTinjau id={p.id} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  )
}