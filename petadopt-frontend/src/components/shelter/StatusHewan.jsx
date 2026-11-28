// Label status hewan (BR-02). Warna titik sama dengan kartu hewan di katalog.
const GAYA = {
  Tersedia: ['bg-brand-100 text-brand-700', 'bg-brand-600'],
  'Dalam Proses': ['bg-slate-100 text-slate-700', 'bg-slate-500'],
  Teradopsi: ['bg-emerald-100 text-emerald-700', 'bg-emerald-500'],
}

export default function StatusHewan({ status }) {
  const [warna, titik] = GAYA[status] ?? ['bg-slate-100 text-slate-600', 'bg-slate-400']
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${warna}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${titik}`} /> {status}
    </span>
  )
}