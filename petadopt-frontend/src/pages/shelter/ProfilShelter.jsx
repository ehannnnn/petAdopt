import { useState } from 'react'
import { api } from '../../api'
import { useAuth } from '../../auth'
import { kolom } from '../../components/shelter/gaya'
import { ErrorBox, Field, Icon, Notice, PasswordInput } from '../../components/ui'

// Kartu dengan kepala berikon, dipakai untuk tiga bagian formulir
function Kartu({ ikon, judul, sub, kanan, children }) {
  return (
    <section className="card p-6 md:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary-container text-primary">
            <Icon name={ikon} className="!text-xl" />
          </span>
          <div>
            <h2 className="text-headline-sm text-on-surface">{judul}</h2>
            <p className="text-body-sm text-on-surface-variant">{sub}</p>
          </div>
        </div>
        {kanan}
      </div>
      {children}
    </section>
  )
}

// Error yang bukan milik satu kolom (misalnya server sibuk)
const galatUmum = (e) => (e && !Object.keys(e.errors || {}).length ? e : null)

const SANDI_KOSONG = { current_password: '', password: '', password_confirmation: '' }

export default function ProfilShelter() {
  const { user, setUser } = useAuth()
  const s = user.shelter

  const [v, setV] = useState({
    nama_pengelola: user.name,
    nama: s?.nama ?? '',
    kota: s?.kota ?? '',
    alamat: s?.alamat ?? '',
    telepon: s?.telepon ?? '',
    deskripsi: s?.deskripsi ?? '',
  })
  const [sandi, setSandi] = useState(SANDI_KOSONG)
  const [errProfil, setErrProfil] = useState(null)
  const [errSandi, setErrSandi] = useState(null)
  const [hasil, setHasil] = useState(null) // pesan sukses setelah menyimpan
  const [busy, setBusy] = useState(false)

  const ubah = (k) => ({ value: v[k], onChange: (e) => { setHasil(null); setV({ ...v, [k]: e.target.value }) } })
  const ubahSandi = (k) => ({ value: sandi[k], onChange: (e) => { setHasil(null); setSandi({ ...sandi, [k]: e.target.value }) } })

  const simpan = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErrProfil(null)
    setErrSandi(null)
    setHasil(null)

    // Kata sandi diproses lebih dulu: kegagalan paling sering (sandi lama salah) tidak meninggalkan data shelter yang setengah tersimpan
    const gantiSandi = Object.values(sandi).some(Boolean)
    if (gantiSandi) {
      try {
        await api('me/password', { method: 'PUT', body: sandi })
        setSandi(SANDI_KOSONG)
      } catch (err) {
        setErrSandi(err)
        setBusy(false)
        return
      }
    }

    try {
      const r = await api('shelter/profil', { method: 'PUT', body: v })
      setUser(r) // nama shelter di header dan menu ikut berubah
      setHasil(gantiSandi ? 'Data shelter dan kata sandi berhasil diperbarui.' : 'Perubahan data shelter berhasil disimpan.')
    } catch (err) {
      setErrProfil(err)
      if (gantiSandi) setHasil('Kata sandi sudah diperbarui, tetapi data shelter belum tersimpan. Periksa isian yang ditandai.')
    }
    setBusy(false)
  }

  return (
    <form onSubmit={simpan} className="mx-auto max-w-4xl space-y-6">
      <header className="max-w-2xl">
        <p className="mb-1 flex items-center gap-2 text-label-sm uppercase tracking-wide text-primary">
          <Icon name="settings" className="!text-base" /> Pengaturan Shelter &amp; Akun
        </p>
        <h1 className="text-headline-lg-mobile tracking-tight text-on-surface md:text-headline-lg">Profil Shelter</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">Kelola informasi operasional shelter dan keamanan akun pengelola.</p>
      </header>

      <Kartu ikon="apartment" judul="Data Shelter" sub="Identitas, lokasi, dan kontak yang tampil di halaman detail hewan.">
        <div className="space-y-5">
          <ErrorBox error={galatUmum(errProfil)} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nama Shelter" name="nama" error={errProfil} required>
              <input required maxLength={100} className={`${kolom} h-12`} {...ubah('nama')} />
            </Field>
            <Field label="Kota" name="kota" error={errProfil} required>
              <input required maxLength={100} className={`${kolom} h-12`} placeholder="Contoh: Bandung" {...ubah('kota')} />
            </Field>
          </div>
          <Field label="Alamat" name="alamat" error={errProfil} required>
            <textarea required rows={2} maxLength={500} className={`${kolom} py-3`} {...ubah('alamat')} />
          </Field>
          <Field label="Nomor Telepon / WhatsApp" name="telepon" error={errProfil} hint="Calon adopter menghubungi shelter lewat nomor ini." required>
            <input required type="tel" maxLength={20} className={`${kolom} h-12`} {...ubah('telepon')} />
          </Field>
          <Field label="Deskripsi" name="deskripsi" error={errProfil} hint={`${v.deskripsi.length}/1000 karakter`}>
            <textarea rows={4} maxLength={1000} className={`${kolom} py-3`} placeholder="Ceritakan singkat tentang shelter Anda" {...ubah('deskripsi')} />
          </Field>
        </div>
      </Kartu>

      <Kartu ikon="badge" judul="Akun Pengelola" sub="Penanggung jawab operasional shelter.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nama Pengelola" name="nama_pengelola" error={errProfil} required>
            <input required maxLength={100} className={`${kolom} h-12`} autoComplete="name" {...ubah('nama_pengelola')} />
          </Field>
          <Field
            label={
              <span className="flex items-center justify-between gap-2">
                Email
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-low px-2.5 py-0.5 text-label-sm text-on-surface-variant">
                  <Icon name="lock" className="!text-sm" /> Hanya Baca
                </span>
              </span>
            }
          >
            <input disabled readOnly value={user.email} className={`${kolom} h-12 cursor-not-allowed bg-surface-container text-on-surface-variant`} />
          </Field>
        </div>
      </Kartu>

      <Kartu ikon="lock_reset" judul="Ubah Kata Sandi" sub="Kosongkan ketiga kolom jika tidak ingin mengganti kata sandi.">
        <div className="space-y-5">
          <ErrorBox error={galatUmum(errSandi)} />
          <div className="grid gap-5 lg:grid-cols-3">
            <Field label="Kata Sandi Saat Ini" name="current_password" error={errSandi}>
              <PasswordInput className={`${kolom} h-12`} autoComplete="current-password" placeholder="Masukkan kata sandi saat ini" {...ubahSandi('current_password')} />
            </Field>
            <Field label="Kata Sandi Baru" name="password" error={errSandi} hint="Minimal 8 karakter.">
              <PasswordInput minLength={8} className={`${kolom} h-12`} autoComplete="new-password" placeholder="Kata sandi baru" {...ubahSandi('password')} />
            </Field>
            <Field label="Konfirmasi Kata Sandi Baru" name="password_confirmation" error={errSandi}>
              <PasswordInput className={`${kolom} h-12`} autoComplete="new-password" placeholder="Ulangi kata sandi baru" {...ubahSandi('password_confirmation')} />
            </Field>
          </div>
        </div>
      </Kartu>

      <div className="flex flex-wrap items-center justify-end gap-4">
        {hasil && (
          <div className="min-w-0 flex-1" role="status">
            <Notice type={errProfil ? 'error' : 'success'}>{hasil}</Notice>
          </div>
        )}
        <button type="submit" disabled={busy} className="btn-primary shadow-[0_4px_20px_-2px_rgba(127,86,217,0.3)]">
          <Icon name="check" className="!text-xl" /> {busy ? 'Menyimpan...' : 'Simpan Perubahan'}
        </button>
      </div>
    </form>
  )
}