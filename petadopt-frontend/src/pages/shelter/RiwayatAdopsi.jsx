import { useEffect, useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router-dom'
import { PetPhoto } from '../../components/PetCard'
import { tanggalWib } from '../../components/shelter/waktu'
import { ErrorBox, Icon, Pagination, Spinner, StatusBadge } from '../../components/ui'
import { useApi, useTunda } from '../../hooks'
import { initials } from '../../utils'

// Angka ringkasan di bagian atas. Diambil dari data ringkasan milik AdminLayout, bukan dari hasil
// pencarian, jadi angkanya tidak berubah saat shelter mengetik kata kunci.
function KartuTotal({ total }) {
  return (
    <div className="card flex items-center gap-5 p-6">
      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-3xl bg-secondary-container text-primary">
        <Icon name="task_alt" className="!text-4xl" />
      </span>
      <div className="min-w-0">
        <p className="text-label-md text-on-surface-variant">Total Adopsi Berhasil</p>
        <p className="flex items-baseline gap-2">
          <span className="text-display-hero-mobile leading-none text-on-surface md:text-display-hero">{total}</span>
          <span className="text-headline-sm text-primary">Satwa</span>
        </p>
        <p className="mt-1 text-body-sm text-on-surface-variant">Semua pengajuan sudah melalui verifikasi dan serah terima.</p>
      </div>
    </div>
  )
}

// Tingkat penempatan = hewan Teradopsi dibanding seluruh hewan yang dikelola shelter
function KartuPenempatan({ teradopsi, total, catatan }) {
  const persen = total === 0 ? 0 : Math.round((teradopsi / total) * 100)
  const K = 2 * Math.PI * 28 // keliling lingkaran (jari-jari 28)
  return (
    <div className="card p-6">
      <p className="mb-4 flex items-center justify-between text-label-md text-on-surface-variant">
        Tingkat Penempatan <Icon name="trending_up" className="!text-xl text-primary" />
      </p>
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 64 64" className="h-16 w-16 shrink-0 -rotate-90" role="img" aria-label={`${persen} persen hewan sudah teradopsi`}>
          <circle cx="32" cy="32" r="28" fill="none" strokeWidth="6" className="stroke-brand-100" />
          <circle cx="32" cy="32" r="28" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-primary-container" strokeDasharray={K} strokeDashoffset={K * (1 - persen / 100)} />
        </svg>
        <div>
          <p className="text-headline-lg leading-none text-on-surface">{persen}%</p>
          <p className="mt-1 text-body-sm text-on-surface-variant">{teradopsi} dari {total} hewan teradopsi</p>
        </div>
      </div>
      <p className="mt-4 text-body-sm text-on-surface-variant">{catatan}</p>
    </div>
  )
}

function Pemohon({ p }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary-container text-label-md font-semibold text-primary">{initials(p.nama_lengkap)}</span>
      <div className="min-w-0">
        <div className="truncate text-label-lg text-on-surface">{p.nama_lengkap}</div>
        <div className="truncate text-body-sm text-on-surface-variant">{p.telepon}</div>
      </div>
    </div>
  )
}

function Hewan({ h }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <PetPhoto src={h.foto_utama} alt={`Foto ${h.nama}`} className="h-12 w-12 shrink-0 rounded-full" />
      <div className="min-w-0">
        <div className="truncate text-label-lg text-on-surface">{h.nama}</div>
        <div className="truncate text-body-sm text-on-surface-variant">{h.kode}</div>
      </div>
    </div>
  )
}

const Tanggal = ({ iso }) => (
  <span className="inline-flex items-center gap-2 whitespace-nowrap text-label-md text-on-surface">
    <Icon name="calendar_today" className="!text-lg text-on-surface-variant" /> {tanggalWib(iso)}
  </span>
)

const jenisHewan = (h) => (h.ras ? `${h.jenis} ${h.ras}` : h.jenis)

export default function RiwayatAdopsi() {
  const { ringkasan } = useOutletContext()
  const [params, setParams] = useSearchParams()
  const page = params.get('page') || '1'
  const q = params.get('q') || ''

  // Isian pencarian punya state sendiri; yang masuk ke URL dan API hanya nilai yang sudah ditunda
  const [kata, setKata] = useState(q)
  const kataTunda = useTunda(kata)
  useEffect(() => {
    if (kataTunda === q) return
    setParams(kataTunda ? { q: kataTunda } : {}, { replace: true }) // kata kunci baru kembali ke halaman 1
  }, [kataTunda, q, setParams])

  const hasil = useApi('shelter/riwayat', { q, page })
  const d = hasil.data
  const r = ringkasan.data

  const keHalaman = (n) => {
    const sp = new URLSearchParams(params)
    sp.set('page', n)
    setParams(sp)
  }

  return (
    <div className="space-y-6">
      <header className="max-w-2xl">
        <p className="mb-1 flex items-center gap-2 text-label-sm uppercase tracking-wide text-primary">
          <Icon name="history" className="!text-base" /> Arsip Resmi Shelter
        </p>
        <h1 className="text-headline-lg-mobile tracking-tight text-on-surface md:text-headline-lg">Riwayat Adopsi</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">Arsip seluruh satwa yang sudah menemukan rumah baru bersama adopter resmi.</p>
      </header>

      {r && (
        <section aria-label="Ringkasan riwayat" className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <KartuTotal total={r.adopsi_berhasil} />
          <KartuPenempatan teradopsi={r.hewan.Teradopsi} total={r.hewan.total} catatan={`${r.hewan.Tersedia} hewan masih menunggu adopter`} />
        </section>
      )}

      <section className="card space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="relative block w-full max-w-md">
            <span className="sr-only">Cari riwayat adopsi</span>
            <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 !text-xl text-on-surface-variant" />
            <input
              type="search"
              value={kata}
              maxLength={100}
              onChange={(e) => setKata(e.target.value)}
              placeholder="Cari nama pemohon atau nama hewan..."
              className="h-11 w-full rounded-full border-0 bg-surface-container-low pl-11 pr-4 text-body-sm text-on-surface outline-none placeholder:text-on-surface-variant focus:ring-2 focus:ring-brand-500"
            />
          </label>
          {d && d.meta.total > 0 && (
            <p className="text-body-sm text-on-surface-variant">
              Menampilkan <b className="text-on-surface">{d.data.length}</b> dari <b className="text-on-surface">{d.meta.total}</b> data riwayat
            </p>
          )}
        </div>

        {hasil.loading && !d && <Spinner />}
        <ErrorBox error={hasil.error} onRetry={hasil.reload} />

        {d && (
          <div className={hasil.loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            {d.data.length === 0 ? (
              <div className="rounded-2xl bg-brand-50 p-10 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-brand-600"><Icon name={q ? 'search_off' : 'history'} /></span>
                <h2 className="mt-3 text-headline-sm text-on-surface">{q ? `Tidak ada riwayat untuk “${q}”` : 'Belum ada adopsi yang selesai'}</h2>
                <p className="mt-1 text-body-sm text-on-surface-variant">
                  {q ? 'Periksa ejaan nama pemohon atau hewan, atau tampilkan semua riwayat.' : 'Pengajuan yang Anda setujui akan tercatat di sini sebagai arsip adopsi.'}
                </p>
                {q ? (
                  <button type="button" onClick={() => setKata('')} className="btn-secondary mt-5">Tampilkan Semua</button>
                ) : (
                  <Link to="/shelter/pengajuan" className="btn-secondary mt-5">Lihat Pengajuan Masuk</Link>
                )}
              </div>
            ) : (
              <>
                {/* Di bawah 1280 px (ruang konten sempit karena menu samping): kartu */}
                <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:hidden">
                  {d.data.map((p) => (
                    <li key={p.id} className="min-w-0 space-y-3 rounded-2xl bg-surface-container-low/60 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <Tanggal iso={p.diputuskan_at} />
                        <StatusBadge status={p.status} />
                      </div>
                      <Pemohon p={p} />
                      <Hewan h={p.hewan} />
                      <p className="text-body-sm text-on-surface-variant">{jenisHewan(p.hewan)}</p>
                    </li>
                  ))}
                </ul>

                {/* 1280 px ke atas: tabel */}
                <div className="hidden overflow-x-auto xl:block">
                  <table className="w-full text-left">
                    <caption className="sr-only">Daftar adopsi yang sudah disetujui</caption>
                    <thead>
                      <tr className="bg-surface-container-low text-on-surface-variant">
                        {['Tanggal Keputusan', 'Pemohon', 'Hewan', 'Jenis', 'Status'].map((t, i, a) => (
                          <th key={t} className={`px-4 py-3 text-label-md ${i === 0 ? 'rounded-l-full' : ''} ${i === a.length - 1 ? 'rounded-r-full text-right' : ''}`}>{t}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {d.data.map((p) => (
                        <tr key={p.id} className="transition-colors hover:bg-surface-container-low/60">
                          <td className="px-4 py-3"><Tanggal iso={p.diputuskan_at} /></td>
                          <td className="max-w-[260px] px-4 py-3"><Pemohon p={p} /></td>
                          <td className="max-w-[220px] px-4 py-3"><Hewan h={p.hewan} /></td>
                          <td className="px-4 py-3 text-body-md text-on-surface">{jenisHewan(p.hewan)}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-right"><StatusBadge status={p.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {d && <Pagination meta={d.meta} onPage={keHalaman} satuan="riwayat" />}
      </section>
    </div>
  )
}