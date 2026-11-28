import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import AdminLayout from './components/AdminLayout'
import PublicLayout from './components/PublicLayout'
import { GuestOnly, RequireRole } from './components/RouteGuards'
import { Spinner } from './components/ui'
import { AturUlangSandi, Daftar, LupaSandi, Masuk } from './pages/Auth'
import { Beranda, KatalogPage } from './pages/Katalog'
import HewanDetail from './pages/HewanDetail'
import FormPengajuan from './pages/FormPengajuan'
import DashboardAdopter from './pages/DashboardAdopter'
import ProfilSaya from './pages/ProfilSaya'
import Panduan from './pages/Panduan'
import TidakDitemukan from './pages/TidakDitemukan'
import DataHewan from './pages/shelter/DataHewan'
import DetailPengajuan from './pages/shelter/DetailPengajuan'
import FormHewan from './pages/shelter/FormHewan'
import PengajuanMasuk from './pages/shelter/PengajuanMasuk'
import ProfilShelter from './pages/shelter/ProfilShelter'
import RiwayatAdopsi from './pages/shelter/RiwayatAdopsi'
import Ringkasan from './pages/shelter/Ringkasan'

export default function App() {
  const { loading } = useAuth()
  if (loading) return <Spinner /> // menunggu Laravel memeriksa token tersimpan

  return (
    <Routes>
      {/* Halaman autentikasi (layar penuh) */}
      <Route path="/masuk" element={<GuestOnly><Masuk /></GuestOnly>} />
      <Route path="/daftar" element={<GuestOnly><Daftar /></GuestOnly>} />
      <Route path="/lupa-sandi" element={<LupaSandi />} />
      <Route path="/atur-ulang-sandi" element={<AturUlangSandi />} />

      {/* Panel shelter: menu samping + header sendiri (tanpa navbar publik) */}
      <Route path="/shelter" element={<RequireRole role="admin_shelter"><AdminLayout /></RequireRole>}>
        <Route index element={<Ringkasan />} />
        <Route path="hewan" element={<DataHewan />} />
        <Route path="hewan/tambah" element={<FormHewan />} />
        <Route path="hewan/:id/ubah" element={<FormHewan />} />
        <Route path="pengajuan" element={<PengajuanMasuk />} />
        <Route path="pengajuan/:id" element={<DetailPengajuan />} />
        <Route path="riwayat" element={<RiwayatAdopsi />} />
        <Route path="profil" element={<ProfilShelter />} />
        <Route path="*" element={<Navigate to="/shelter" replace />} />
      </Route>

      {/* Halaman dengan navbar dan footer */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Beranda />} />
        <Route path="/katalog" element={<KatalogPage />} />
        <Route path="/panduan" element={<Panduan />} />
        <Route path="/hewan/:id" element={<HewanDetail />} />
        <Route path="/hewan/:id/ajukan" element={<RequireRole role="adopter"><FormPengajuan /></RequireRole>} />
        <Route path="/dashboard" element={<RequireRole role="adopter"><DashboardAdopter /></RequireRole>} />
        <Route path="/profil" element={<RequireRole role="adopter"><ProfilSaya /></RequireRole>} />
        <Route path="*" element={<TidakDitemukan />} />
      </Route>
    </Routes>
  )
}