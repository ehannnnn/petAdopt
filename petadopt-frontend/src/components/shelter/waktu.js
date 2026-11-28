// Waktu pengajuan ditampilkan dalam WIB (sama seperti desain), apa pun zona waktu perangkatnya
const ZONA = 'Asia/Jakarta'

// "2026-05-12T02:42:00Z" -> "12 Mei 2026" (panjang) atau "12 Mei 2026" / "12 Jan 2026" (pendek)
export function tanggalWib(iso, panjang = false) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('id-ID', { day: panjang ? 'numeric' : '2-digit', month: panjang ? 'long' : 'short', year: 'numeric', timeZone: ZONA })
}

// "2026-05-12T02:42:00Z" -> "09.42 WIB"
export function jamWib(iso) {
  if (!iso) return ''
  return `${new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONA }).replace(':', '.')} WIB`
}