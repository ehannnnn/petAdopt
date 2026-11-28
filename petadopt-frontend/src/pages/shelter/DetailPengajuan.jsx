import { useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import { api } from '../../api'
import { PetPhoto } from '../../components/PetCard'
import { ModalSetujui, ModalTolak } from '../../components/shelter/ModalKeputusan'
import StatusHewan from '../../components/shelter/StatusHewan'
import { jamWib, tanggalWib } from '../../components/shelter/waktu'
import { ErrorBox, Icon, Notice, Spinner, StatusBadge } from '../../components/ui'
import { useApi } from '../../hooks'
import { formatUmur, initials, waLink } from '../../utils'

function Bagian({ ikon, judul, keterangan, children }) {
  return (
    <section className="card space-y-5 p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary"><Icon name={ikon} /></span>
        <div className="min-w-0">
          <h2 className="text-headline-sm text-on-surface">{judul}</h2>
          <p className="text-body-sm text-on-surface-variant">{keterangan}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

function Data({ label, children, className = '' }) {
  return (
    <div className={`min-w-0 rounded-2xl bg-brand-50 px-4 py-3 ${className}`}>
      <div className="text-label-sm uppercase tracking-wide text-on-surface-variant">{label}</div>
      <div className="mt-0.5 break-words text-label-lg text-on-surface">{children}</div>
    </div>
  )
}

export default function DetailPengajuan() {
  const { id } = useParams()
  const { ringkasan } = useOutletContext() // dari AdminLayout: lencana menu & statistik ikut diperbarui
  const { data, loading, error, reload, setData } = useApi(`shelter/pengajuan/${id}`)
  const [dialog, setDialog] = useState(null) // 'setujui' | 'tolak'
  const [busy, setBusy] = useState(false)
  const [galat, setGalat] = useState(null) // galat dari aksi (di kartu status atau di dalam dialog)
  const [pesan, setPesan] = useState(null)

  if (loading && !data) return <Spinner />
  if (error && !data) {
    const teks = error.status === 404 ? 'Pengajuan tidak ditemukan.' : error.status === 403 ? 'Pengajuan ini ditujukan ke shelter lain, sehingga tidak dapat Anda buka.' : error.message
    return (
      <div className="card mx-auto max-w-xl p-10 text-center">
        <h1 className="text-headline-md text-on-surface">Tidak dapat membuka pengajuan</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">{teks}</p>
        <Link to="/shelter/pengajuan" className="btn-secondary mt-6">Kembali ke Pengajuan Masuk</Link>
      </div>
    )
  }

  const p = data.data
  const h = p.hewan

  // Jalankan aksi ke server. Hasilnya (pengajuan yang sudah diperbarui) langsung dipakai, tanpa memuat ulang.
  const jalankan = async (aksi, body, pesanSukses, tutup) => {
    setBusy(true)
    setGalat(null)
    try {
      const r = await api(`shelter/pengajuan/${id}/${aksi}`, { method: 'POST', body })
      setData(r)
      if (tutup) setDialog(null)
      setPesan(pesanSukses)
      ringkasan.reload()
    } catch (e) {
      setGalat(e)
      // 422 selain kesalahan isian = status sudah berubah (mis. pemohon baru membatalkan): segarkan tampilan
      if (e.status === 422 && !e.errors?.alasan_penolakan) reload()
    }
    setBusy(false)
  }

  const mulaiTinjau = () => jalankan('proses', undefined, 'Berkas mulai ditinjau. Pemohon kini melihat status Diproses.')
  const setujui = () => jalankan('setujui', undefined, `Pengajuan disetujui. Status ${h.nama} kini Teradopsi.`, true)
  const tolak = (alasan) => jalankan('tolak', { alasan_penolakan: alasan }, `Pengajuan ditolak. Status ${h.nama} kembali Tersedia.`, true)
  const bukaDialog = (nama) => { setGalat(null); setPesan(null); setDialog(nama) }
  const tutupDialog = () => { setDialog(null); setGalat(null) }

  const galatKartu = dialog ? null : galat // galat saat dialog terbuka ditampilkan di dalam dialog

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-1.5 text-body-sm text-on-surface-variant" aria-label="Breadcrumb">
        <Link to="/shelter/pengajuan" className="flex shrink-0 items-center gap-1 whitespace-nowrap text-primary hover:underline"><Icon name="arrow_back" className="!text-base" /> Pengajuan Masuk</Link>
        <span aria-hidden="true">/</span>
        <span className="min-w-0 truncate" title={`Pengajuan ${h.nama} oleh ${p.nama_lengkap}`}>Pengajuan {h.nama} oleh {p.nama_lengkap}</span>
      </nav>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="flex flex-wrap items-center gap-3 text-headline-lg-mobile tracking-tight text-on-surface md:text-headline-lg">
            Detail Pengajuan Adopsi
            <span className="rounded-lg bg-brand-100 px-2.5 py-1 font-mono text-label-sm tracking-normal text-brand-700">{p.kode}</span>
          </h1>
          <p className="mt-1 max-w-2xl text-body-md text-on-surface-variant">Tinjau data calon pengadopsi, komitmen perawatan, serta ambil keputusan kelayakan adopsi satwa.</p>
        </div>
        <span className="card flex items-center gap-2 px-4 py-2 text-body-sm text-on-surface-variant">
          <StatusBadge status={p.status} /> {tanggalWib(p.created_at, true)}
        </span>
      </header>

      {pesan && <Notice type="success">{pesan}</Notice>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-6">
          <Bagian ikon="person" judul="Data Pemohon" keterangan="Informasi identitas dan domisili calon adopter">
            <div className="flex items-center gap-4 rounded-2xl bg-brand-50 p-4">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary-container text-headline-sm text-white">{initials(p.nama_lengkap)}</span>
              <div className="min-w-0">
                <div className="break-words text-headline-sm text-on-surface">{p.nama_lengkap}</div>
                {p.pemohon?.name && p.pemohon.name !== p.nama_lengkap && (
                  <div className="text-body-sm text-on-surface-variant">Akun atas nama {p.pemohon.name}</div>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Data label="Nomor Telepon / WhatsApp">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  {p.telepon}
                  <a href={waLink(p.telepon)} target="_blank" rel="noreferrer" aria-label={`Chat WhatsApp ${p.nama_lengkap}`} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-label-sm text-primary shadow-sm hover:bg-brand-100">
                    <Icon name="chat" className="!text-base" /> Chat
                  </a>
                </span>
              </Data>
              <Data label="Email">{p.pemohon?.email ?? '-'}</Data>
              <Data label="Alamat Tinggal" className="sm:col-span-2"><span className="whitespace-pre-line font-medium">{p.alamat}</span></Data>
            </div>
          </Bagian>

          <Bagian ikon="favorite" judul="Alasan Mengadopsi" keterangan="Latar belakang, kesiapan lingkungan, dan motivasi pemohon">
            <blockquote className="whitespace-pre-line break-words rounded-2xl bg-brand-50 p-5 text-body-lg italic text-on-surface">&ldquo;{p.alasan}&rdquo;</blockquote>
          </Bagian>

          <Bagian ikon="verified_user" judul="Pernyataan Komitmen" keterangan="Kepatuhan standar kesejahteraan satwa shelter">
            <div className={`flex items-start gap-3 rounded-2xl p-4 ${p.komitmen ? 'bg-brand-50' : 'bg-red-50'}`}>
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${p.komitmen ? 'bg-brand-600' : 'bg-red-500'}`}>
                <Icon name={p.komitmen ? 'check' : 'close'} className="!text-base" />
              </span>
              <p className="text-body-md text-on-surface">Berkomitmen merawat {h.nama} seumur hidupnya, termasuk kesehatan, makanan, dan tempat tinggal yang layak.</p>
            </div>
            {p.komitmen && (
              <p className="flex items-start gap-2 rounded-2xl bg-secondary-container px-4 py-3 text-body-sm text-primary">
                <Icon name="task_alt" className="!text-xl" />
                <span>Dinyatakan dan ditandatangani secara digital oleh pemohon pada <b>{tanggalWib(p.created_at, true)}, {jamWib(p.created_at)}</b>.</span>
              </p>
            )}
          </Bagian>
        </div>

        <div className="min-w-0 space-y-6">
          <Bagian ikon="pets" judul="Hewan yang Diajukan" keterangan="Profil satwa yang dimohonkan">
            <div className="relative">
              <PetPhoto src={h.foto_utama} alt={`Foto ${h.nama}`} className="aspect-[4/3] w-full rounded-2xl" />
              <span className="absolute right-3 top-3 rounded-full bg-white/95 px-3 py-1 font-mono text-[11px] text-brand-700 shadow">{h.kode}</span>
              <span className="absolute bottom-3 left-3"><StatusHewan status={h.status} /></span>
            </div>
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-headline-sm text-on-surface">{h.nama}</h3>
                <span className="shrink-0 text-label-lg text-primary">{formatUmur(h.umur_bulan)}</span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-body-sm text-on-surface-variant"><Icon name="pets" className="!text-base" /> {h.ras ? `${h.ras} • ` : ''}{h.jenis} • {h.jenis_kelamin}</p>
            </div>
            <div className="rounded-2xl bg-brand-50 p-4">
              <div className="text-label-sm uppercase tracking-wide text-on-surface-variant">Kondisi kesehatan</div>
              <p className="mt-1 break-words text-body-sm text-on-surface">{h.kondisi_kesehatan}</p>
            </div>
            <Link to={`/hewan/${h.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-label-md text-primary hover:underline">
              Lihat di katalog <Icon name="open_in_new" className="!text-base" />
            </Link>
          </Bagian>

          <Bagian ikon="task_alt" judul="Status Pengajuan" keterangan="Keputusan final pengelola shelter">
            <dl className="space-y-3 rounded-2xl bg-brand-50 p-4 text-body-sm">
              <div className="flex items-center justify-between gap-3 border-b border-brand-100 pb-3"><dt className="text-on-surface-variant">Status Saat Ini</dt><dd><StatusBadge status={p.status} /></dd></div>
              <div className="flex items-center justify-between gap-3"><dt className="text-on-surface-variant">Waktu Masuk</dt><dd className="text-right font-medium text-on-surface">{tanggalWib(p.created_at, true)}, {jamWib(p.created_at)}</dd></div>
              {p.diputuskan_at && (
                <div className="flex items-center justify-between gap-3"><dt className="text-on-surface-variant">Waktu Keputusan</dt><dd className="text-right font-medium text-on-surface">{tanggalWib(p.diputuskan_at, true)}, {jamWib(p.diputuskan_at)}</dd></div>
              )}
            </dl>

            <ErrorBox error={galatKartu} />

            {p.status === 'Diajukan' && (
              <>
                <button type="button" disabled={busy} onClick={mulaiTinjau} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-brand-500/20 hover:bg-brand-700 disabled:opacity-60">
                  <Icon name="fact_check" className="!text-xl" /> {busy ? 'Memproses...' : 'Mulai Tinjau Berkas'}
                </button>
                <p className="flex items-start gap-2 rounded-2xl bg-brand-50 p-3 text-body-sm text-on-surface-variant">
                  <Icon name="info" className="!text-lg text-brand-600" /> Status berubah menjadi Diproses dan pemohon dapat melihatnya. Setelah itu Anda dapat menyetujui atau menolak.
                </p>
              </>
            )}

            {p.status === 'Diproses' && (
              <>
                <button type="button" onClick={() => bukaDialog('setujui')} className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-brand-500/20 hover:bg-brand-700">
                  <Icon name="check_circle" className="!text-xl" /> Setujui Pengajuan
                </button>
                <button type="button" onClick={() => bukaDialog('tolak')} className="flex w-full items-center justify-center gap-2 rounded-full bg-red-100 px-6 py-3 text-sm font-semibold text-red-700 hover:bg-red-200">
                  <Icon name="cancel" className="!text-xl" /> Tolak Pengajuan
                </button>
                <p className="flex items-start gap-2 rounded-2xl bg-brand-50 p-3 text-body-sm text-on-surface-variant">
                  <Icon name="info" className="!text-lg text-brand-600" />
                  <span>Jika disetujui, status {h.nama} menjadi <b className="text-on-surface">Teradopsi</b>. Jika ditolak, status {h.nama} kembali <b className="text-on-surface">Tersedia</b>.</span>
                </p>
              </>
            )}

            {p.status === 'Disetujui' && (
              <p className="flex items-start gap-2 rounded-2xl bg-emerald-50 p-3 text-body-sm text-emerald-900">
                <Icon name="check_circle" className="!text-lg" /> Pengajuan disetujui. Serah terima dilakukan langsung antara adopter dan shelter.
              </p>
            )}
            {p.status === 'Ditolak' && (
              <div className="rounded-2xl bg-red-50 p-3 text-body-sm text-red-900">
                <p className="flex items-center gap-2 font-semibold"><Icon name="cancel" className="!text-lg" /> Alasan penolakan</p>
                <p className="mt-1 whitespace-pre-line break-words">{p.alasan_penolakan || '-'}</p>
              </div>
            )}
            {p.status === 'Dibatalkan' && (
              <p className="flex items-start gap-2 rounded-2xl bg-slate-100 p-3 text-body-sm text-slate-700">
                <Icon name="block" className="!text-lg" /> Pengajuan ini dibatalkan oleh pemohon.
              </p>
            )}
          </Bagian>
        </div>
      </div>

      <ModalSetujui open={dialog === 'setujui'} p={p} busy={busy} error={galat} onClose={tutupDialog} onKonfirmasi={setujui} />
      <ModalTolak open={dialog === 'tolak'} p={p} busy={busy} error={galat} onClose={tutupDialog} onKonfirmasi={tolak} />
    </div>
  )
}