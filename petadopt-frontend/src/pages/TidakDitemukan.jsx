import { Link } from 'react-router-dom'
import { Icon } from '../components/ui'

// Tampil untuk alamat yang tidak dikenal, di dalam navbar dan footer publik
export default function TidakDitemukan() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-100 text-brand-600">
        <Icon name="pets" fill className="!text-4xl" />
      </span>
      <h1 className="mt-6 text-headline-lg-mobile text-on-surface md:text-headline-lg">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-body-md text-on-surface-variant">Alamat yang Anda buka tidak tersedia atau sudah dipindahkan. Periksa kembali alamatnya, atau kembali ke halaman utama.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="btn-primary">Kembali ke Beranda</Link>
        <Link to="/katalog" className="btn-secondary">Lihat Katalog Hewan</Link>
      </div>
    </div>
  )
}