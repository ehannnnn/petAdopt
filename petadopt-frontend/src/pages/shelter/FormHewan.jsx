import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { api } from '../../api'
import GaleriFoto from '../../components/shelter/GaleriFoto'
import { kolom } from '../../components/shelter/gaya'
import RiwayatMedisEditor from '../../components/shelter/RiwayatMedisEditor'
import StatusHewan from '../../components/shelter/StatusHewan'
import { ErrorBox, Field, Icon, Spinner } from '../../components/ui'
import { useApi } from '../../hooks'
import { JENIS } from '../../utils'

const MAKS_FOTO = 8 // sama dengan aturan backend
const KOSONG = { nama: '', jenis: 'Anjing', ras: '', jenis_kelamin: '', umur: '', satuan: 'Tahun', kondisi_kesehatan: '', deskripsi: '' }

// Backend menyimpan umur dalam bulan; di form dipilih tahun atau bulan
function dariHewan(h) {
  const tahun = h.umur_bulan >= 12 && h.umur_bulan % 12 === 0
  return {
    nama: h.nama, jenis: h.jenis, ras: h.ras ?? '', jenis_kelamin: h.jenis_kelamin,
    umur: String(tahun ? h.umur_bulan / 12 : h.umur_bulan), satuan: tahun ? 'Tahun' : 'Bulan',
    kondisi_kesehatan: h.kondisi_kesehatan, deskripsi: h.deskripsi,
  }
}

// Kumpulkan pesan error validasi server untuk satu kolom beserta turunannya (mis. foto.0, riwayat_medis.1.judul)
const pesanUntuk = (err, kolomApi) => [...new Set(
  Object.entries(err?.errors ?? {}).filter(([k]) => k === kolomApi || k.startsWith(`${kolomApi}.`)).map(([, m]) => m[0])
)]

function Bagian({ ikon, judul, keterangan, badge, children }) {
  return (
    <section className="card space-y-6 p-6 md:p-8">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary"><Icon name={ikon} /></span>
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 text-headline-sm text-on-surface">
            {judul}
            {badge && <span className="rounded-full bg-surface-container-low px-2.5 py-0.5 text-label-sm font-normal text-on-surface-variant">{badge}</span>}
          </h2>
          <p className="text-body-sm text-on-surface-variant">{keterangan}</p>
        </div>
      </div>
      {children}
    </section>
  )
}

function Isi({ hewan }) {
  const edit = !!hewan
  const { ringkasan } = useOutletContext()
  const navigate = useNavigate()
  const [v, setV] = useState(() => (hewan ? dariHewan(hewan) : KOSONG))
  const [foto, setFoto] = useState(() => hewan?.foto ?? []) // foto yang sudah tersimpan: { id, url }
  const [hapusFoto, setHapusFoto] = useState([]) // id foto tersimpan yang akan dihapus saat disimpan
  const [baru, setBaru] = useState([]) // foto yang baru dipilih, belum diunggah
  const [medis, setMedis] = useState(() => hewan?.riwayat_medis ?? [])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const kunci = useRef(0)

  // Lepaskan alamat pratinjau foto saat halaman ditutup
  const baruRef = useRef(baru)
  useEffect(() => { baruRef.current = baru })
  useEffect(() => () => baruRef.current.forEach((b) => URL.revokeObjectURL(b.url)), [])

  const set = (k) => ({ value: v[k], onChange: (e) => setV({ ...v, [k]: e.target.value }) })
  const galatUmum = err && !Object.keys(err.errors).length ? err : null
  const items = [...foto.map((f) => ({ jenis: 'lama', key: `l${f.id}`, ...f })), ...baru]

  const tambahFoto = (files) => {
    const item = files.map((file) => ({ jenis: 'baru', key: `b${kunci.current++}`, file, url: URL.createObjectURL(file), nama: file.name, ukuran: file.size }))
    setBaru((b) => [...b, ...item])
  }
  const hapusItem = (f) => {
    if (f.jenis === 'lama') {
      setFoto((a) => a.filter((x) => x.id !== f.id))
      setHapusFoto((a) => [...a, f.id])
    } else {
      URL.revokeObjectURL(f.url)
      setBaru((a) => a.filter((x) => x.key !== f.key))
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr(null)

    const fd = new FormData()
    fd.append('nama', v.nama.trim())
    fd.append('jenis', v.jenis)
    fd.append('ras', v.ras.trim())
    fd.append('jenis_kelamin', v.jenis_kelamin)
    fd.append('umur_bulan', Math.round(Number(v.umur) * (v.satuan === 'Tahun' ? 12 : 1)))
    fd.append('kondisi_kesehatan', v.kondisi_kesehatan.trim())
    fd.append('deskripsi', v.deskripsi.trim())
    baru.forEach((b) => fd.append('foto[]', b.file))
    medis.forEach((m, i) => {
      fd.append(`riwayat_medis[${i}][judul]`, m.judul)
      fd.append(`riwayat_medis[${i}][tanggal]`, m.tanggal)
      fd.append(`riwayat_medis[${i}][keterangan]`, m.keterangan ?? '')
    })
    if (edit) {
      fd.append('_method', 'PUT') // Laravel tidak membaca multipart pada PUT, jadi dikirim sebagai POST
      hapusFoto.forEach((id) => fd.append('hapus_foto[]', id))
    }

    try {
      await api(edit ? `shelter/hewan/${hewan.id}` : 'shelter/hewan', { method: 'POST', body: fd })
      ringkasan.reload() // jumlah hewan di Ringkasan ikut berubah
      const nama = v.nama.trim()
      navigate('/shelter/hewan', { state: { pesan: edit ? `Perubahan data ${nama} berhasil disimpan.` : `${nama} berhasil ditambahkan ke daftar hewan.` } })
    } catch (e2) {
      setErr(e2)
      setBusy(false)
      // Gulir ke pesan error pertama supaya tidak terlewat (tombol simpan ada di bagian bawah)
      requestAnimationFrame(() => document.querySelector('[role="alert"], .text-label-sm.text-error')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
    }
  }

  const umurMaks = v.satuan === 'Tahun' ? 30 : 360

  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap items-center gap-1.5 text-body-sm text-on-surface-variant" aria-label="Breadcrumb">
        <Link to="/shelter/hewan" className="flex items-center gap-1 hover:text-primary"><Icon name="sound_detection_dog_barking" className="!text-base" /> Data Hewan</Link>
        <Icon name="chevron_right" className="!text-base" />
        <span className="font-semibold text-primary">{edit ? 'Ubah Data' : 'Tambah Hewan'}</span>
      </nav>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-headline-lg-mobile tracking-tight text-on-surface md:text-headline-lg">{edit ? `Ubah Data ${hewan.nama}` : 'Tambah Hewan Baru'}</h1>
          <p className="mt-1 max-w-xl text-body-md text-on-surface-variant">Lengkapi data satwa, dokumentasi foto, dan rekam medis untuk ditampilkan di katalog adopsi.</p>
        </div>
        {edit ? (
          <span className="inline-flex items-center gap-2 rounded-2xl bg-secondary-container px-4 py-2 text-label-sm text-primary">
            Status saat ini <StatusHewan status={hewan.status} /> diatur otomatis oleh alur pengajuan
          </span>
        ) : (
          <span className="inline-flex items-center gap-2 rounded-2xl bg-secondary-container px-4 py-2 text-label-sm text-primary">
            <Icon name="info" className="!text-lg" /> Status awal otomatis &lsquo;Tersedia&rsquo; setelah disimpan
          </span>
        )}
      </header>

      <ErrorBox error={galatUmum} />

      {/* Isian dan foto ada di <form> ini; riwayat medis (punya form dialog sendiri) di luarnya, tombol Simpan menyambung lewat atribut form */}
      <form id="form-hewan" onSubmit={submit} className="space-y-6">
        <Bagian ikon="pets" judul="Informasi Hewan" keterangan="Detail dasar identitas dan sifat satwa peliharaan">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Nama Hewan" name="nama" error={err} required>
                <input required maxLength={100} className={`${kolom} h-12`} placeholder="Contoh: Milo, Luna, Bella..." {...set('nama')} />
              </Field>
            </div>
            <Field label="Jenis / Kategori Satwa" name="jenis" error={err} required>
              <select required className={`${kolom} h-12`} {...set('jenis')}>
                {JENIS.map((j) => <option key={j}>{j}</option>)}
              </select>
            </Field>
            <Field label="Ras" name="ras" error={err} hint="Opsional. Contoh: Golden Retriever, Persia, Campuran">
              <input maxLength={100} className={`${kolom} h-12`} placeholder="Ras atau keterangan jenis" {...set('ras')} />
            </Field>

            <fieldset>
              <legend className="mb-1.5 text-label-md text-on-surface">Jenis Kelamin <span className="text-error">*</span></legend>
              <div className="flex gap-2">
                {['Jantan', 'Betina'].map((j) => (
                  <label
                    key={j}
                    className={`flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl text-sm font-medium transition focus-within:ring-2 focus-within:ring-brand-500 ${
                      v.jenis_kelamin === j ? 'bg-brand-600 text-white' : 'bg-brand-50 text-slate-700 hover:bg-brand-100'
                    }`}
                  >
                    <input type="radio" name="jenis_kelamin" value={j} required checked={v.jenis_kelamin === j} onChange={set('jenis_kelamin').onChange} className="sr-only" />
                    <Icon name={j === 'Betina' ? 'female' : 'male'} className="!text-xl" /> {j}
                  </label>
                ))}
              </div>
              {err?.errors?.jenis_kelamin && <span className="mt-1 block text-label-sm text-error">{err.errors.jenis_kelamin[0]}</span>}
            </fieldset>
            <Field label="Umur" name="umur_bulan" error={err} hint="Maksimal 30 tahun" required>
              <span className="flex gap-2">
                <input required type="number" inputMode="numeric" min={0} max={umurMaks} step={1} className={`${kolom} h-12 min-w-0 flex-1`} placeholder="0" aria-label="Umur" {...set('umur')} />
                <select className={`${kolom} h-12 !w-32 shrink-0`} aria-label="Satuan umur" {...set('satuan')}>
                  <option>Tahun</option>
                  <option>Bulan</option>
                </select>
              </span>
            </Field>

            <div className="sm:col-span-2">
              <Field label="Kondisi Kesehatan" name="kondisi_kesehatan" error={err} required>
                <textarea required rows={3} maxLength={255} className={`${kolom} py-3`} placeholder="Tuliskan kondisi fisik umum, status vaksinasi, alergi, atau catatan khusus. Contoh: Sehat, aktif, sudah steril, bebas kutu." {...set('kondisi_kesehatan')} />
                <span className="mt-1 block text-right text-label-sm text-on-surface-variant">{v.kondisi_kesehatan.length} / 255</span>
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Deskripsi & Kepribadian" name="deskripsi" error={err} required>
                <textarea required rows={5} maxLength={3000} className={`${kolom} py-3`} placeholder="Ceritakan karakter, kebiasaan, keramahan dengan anak atau hewan lain, dan riwayat satwa." {...set('deskripsi')} />
                <span className="mt-1 block text-right text-label-sm text-on-surface-variant">{v.deskripsi.length} / 3000</span>
              </Field>
            </div>
          </div>
        </Bagian>

        <Bagian ikon="add_photo_alternate" judul="Galeri Foto" keterangan="Unggah foto berkualitas baik dengan pencahayaan jelas untuk daya tarik calon pengadopsi">
          <GaleriFoto
            items={items}
            maks={MAKS_FOTO}
            alt={`Foto ${v.nama || 'hewan'}`}
            onTambah={tambahFoto}
            onHapus={hapusItem}
            galat={[...pesanUntuk(err, 'foto'), ...pesanUntuk(err, 'hapus_foto')]}
          />
        </Bagian>
      </form>

      <Bagian ikon="medical_services" judul="Riwayat Medis" badge="Opsional" keterangan="Catatan pemeriksaan kesehatan atau vaksinasi berkala">
        <RiwayatMedisEditor items={medis} onChange={setMedis} galat={pesanUntuk(err, 'riwayat_medis')} />
      </Bagian>

      <div className="card sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 p-3 pl-5 shadow-[0_12px_28px_-4px_rgba(127,86,217,0.18)]">
        <p className="hidden items-center gap-2 text-body-sm text-on-surface-variant sm:flex">
          <Icon name="check_circle" className="!text-xl text-primary" /> Pastikan seluruh informasi yang diisi telah akurat sebelum disimpan.
        </p>
        <div className="ml-auto flex gap-2">
          <Link to="/shelter/hewan" className="rounded-full bg-brand-50 px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-brand-100">Batal</Link>
          <button
            type="submit"
            form="form-hewan"
            disabled={busy}
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-brand-500/20 hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? 'Menyimpan...' : <><Icon name="save" className="!text-xl" /> {edit ? 'Simpan Perubahan' : 'Simpan Hewan'}</>}
          </button>
        </div>
      </div>
    </div>
  )
}

// Mode ubah: data hewan diambil dulu, baru formulir ditampilkan dengan isian awal dari data itu
function Ubah({ id }) {
  const { data, loading, error } = useApi(`shelter/hewan/${id}`)
  if (loading) return <Spinner />
  if (error) {
    const pesan = error.status === 404 ? 'Data hewan tidak ditemukan.' : error.status === 403 ? 'Hewan ini bukan milik shelter Anda, sehingga datanya tidak dapat diubah.' : error.message
    return (
      <div className="card mx-auto max-w-xl p-10 text-center">
        <h1 className="text-headline-md text-on-surface">Tidak dapat membuka data</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">{pesan}</p>
        <Link to="/shelter/hewan" className="btn-secondary mt-6">Kembali ke Data Hewan</Link>
      </div>
    )
  }
  return <Isi hewan={data.data} />
}

export default function FormHewan() {
  const { id } = useParams()
  return id ? <Ubah key={id} id={id} /> : <Isi />
}