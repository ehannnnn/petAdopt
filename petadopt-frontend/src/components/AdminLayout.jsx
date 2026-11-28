import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { useApi } from '../hooks'
import { Icon, Logo } from './ui'

// Menu samping panel shelter. `badge: true` -> tampilkan jumlah pengajuan baru (status Diajukan).
const MENU = [
  { to: '/shelter', end: true, ikon: 'dashboard', label: 'Ringkasan' },
  { to: '/shelter/hewan', ikon: 'sound_detection_dog_barking', label: 'Data Hewan' },
  { to: '/shelter/pengajuan', ikon: 'assignment', label: 'Pengajuan Masuk', badge: true },
  { to: '/shelter/riwayat', ikon: 'history', label: 'Riwayat Adopsi' },
  { to: '/shelter/profil', ikon: 'store', label: 'Profil Shelter' },
]

function ItemMenu({ item, jumlah, onPilih }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onPilih}
      className={({ isActive }) =>
        `flex items-center justify-between gap-2 rounded-full px-4 py-3 text-label-md transition ${
          isActive
            ? 'bg-primary-container text-on-primary-container shadow-[0_4px_20px_-2px_rgba(127,86,217,0.18)]'
            : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span className="flex items-center gap-2">
            <Icon name={item.ikon} className="!text-xl" /> {item.label}
          </span>
          {item.badge && jumlah > 0 && (
            <span className={`rounded-full px-2 py-0.5 text-label-sm ${isActive ? 'bg-white text-primary' : 'bg-primary text-on-primary'}`}>
              <span aria-hidden="true">{jumlah > 99 ? '99+' : jumlah}</span>
              <span className="sr-only">{jumlah} pengajuan baru</span>
            </span>
          )}
        </>
      )}
    </NavLink>
  )
}

/**
 * Kerangka panel admin/shelter: menu samping + header, isi halaman tampil di <Outlet />.
 *
 * Data ringkasan diambil di sini sekali lalu dibagikan lewat Outlet context, supaya angka pada
 * lencana menu dan halaman Ringkasan selalu sama. Halaman lain yang mengubah data (menambah atau
 * menghapus hewan, memproses pengajuan) cukup memanggil reload() agar angkanya ikut diperbarui:
 *   const { ringkasan } = useOutletContext()
 *   await api(...)
 *   ringkasan.reload()
 */
export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [buka, setBuka] = useState(false) // menu samping pada layar kecil (< 1024 px)
  const ringkasan = useApi('shelter/ringkasan')
  const baru = ringkasan.data?.pengajuan?.Diajukan ?? 0

  // Tombol Esc menutup menu samping
  useEffect(() => {
    if (!buka) return
    const onKey = (e) => e.key === 'Escape' && setBuka(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [buka])

  const keluar = async () => {
    try {
      await logout()
    } catch {
      // gagal menghubungi server: sesi di perangkat ini tetap sudah dihapus oleh logout()
    }
    navigate('/masuk', { replace: true })
  }

  return (
    <div className="min-h-screen bg-surface">
      {/* ---------- Menu samping ---------- */}
      <aside
        id="menu-shelter"
        aria-label="Menu shelter"
        className={`fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col justify-between overflow-y-auto bg-surface-container-lowest px-4 py-6 shadow-[0_1px_8px_rgba(0,0,0,0.04)] transition-[transform,visibility] duration-200 lg:visible lg:translate-x-0 ${
          buka ? 'visible translate-x-0 !shadow-2xl' : 'invisible -translate-x-full'
        }`}
      >
        <div className="space-y-6">
          <div className="flex items-start justify-between gap-2 px-1">
            <div>
              <Link to="/shelter" onClick={() => setBuka(false)} aria-label="PetAdopt, ke Ringkasan">
                <Logo />
              </Link>
              <span className="ml-11 mt-1 inline-block rounded-full bg-secondary-container px-2 py-0.5 text-label-sm text-primary">
                Admin Shelter
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBuka(false)}
              aria-label="Tutup menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low lg:hidden"
            >
              <Icon name="close" className="!text-xl" />
            </button>
          </div>

          <nav aria-label="Navigasi shelter" className="flex flex-col gap-1">
            {MENU.map((item) => (
              <ItemMenu key={item.to} item={item} jumlah={baru} onPilih={() => setBuka(false)} />
            ))}
          </nav>
        </div>

        <button
          type="button"
          onClick={keluar}
          className="mt-6 flex w-full items-center gap-2 rounded-full px-4 py-3 text-left text-label-md text-on-surface-variant transition hover:bg-error-container hover:text-on-error-container"
        >
          <Icon name="logout" className="!text-xl" /> Keluar
        </button>
      </aside>

      {/* Latar gelap di belakang menu samping (hanya layar kecil) */}
      {buka && <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={() => setBuka(false)} aria-hidden="true" />}

      <div className="lg:pl-[260px]">
        {/* ---------- Header ---------- */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between gap-3 bg-surface/80 px-4 shadow-[0_1px_8px_rgba(0,0,0,0.04)] backdrop-blur-xl md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setBuka(true)}
              aria-label="Buka menu"
              aria-expanded={buka}
              aria-controls="menu-shelter"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-on-surface hover:bg-surface-container-low lg:hidden"
            >
              <Icon name="menu" />
            </button>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-headline-sm text-on-surface">
                <span className="truncate">{user.shelter?.nama ?? 'Shelter'}</span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary-container px-2.5 py-0.5 text-label-sm text-primary">
                  <Icon name="verified" fill className="!text-sm" />
                  <span className="sr-only sm:not-sr-only">Terverifikasi</span>
                </span>
              </p>
              <p className="hidden truncate text-body-sm text-on-surface-variant sm:block">Sistem Manajemen Adopsi &amp; Shelter</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden text-right md:block">
              <div className="text-label-lg text-on-surface">{user.name}</div>
              <div className="text-body-sm text-on-surface-variant">Pengelola Shelter</div>
            </div>
            <span title={user.name} className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-on-primary">
              <Icon name="person" className="!text-xl" />
            </span>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] px-4 py-6 md:px-8 md:py-8">
          <Outlet context={{ ringkasan }} />
        </main>
      </div>
    </div>
  )
}