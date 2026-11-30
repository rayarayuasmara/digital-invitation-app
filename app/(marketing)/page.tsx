import { planCapacity, planDuration, planPrice, plans } from '@/lib/plans'
import { BarChart3, MessageCircle, Ticket } from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'

export default function LandingPage() {
  const salesNumber = process.env.NEXT_PUBLIC_CUSTOM_SALES_WHATSAPP?.trim() ?? ''
  const customSalesUrl = /^[1-9][0-9]{7,14}$/.test(salesNumber)
    ? `https://wa.me/${salesNumber}?text=${encodeURIComponent('Halo RayaRayu, saya ingin konsultasi undangan custom.')}`
    : null

  return (
    <>
      {/* NAVIGATION BAR */}
      <nav className="max-w-6xl mx-auto p-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-brand-action rounded-2xl flex items-center justify-center text-brand-on-action">
            <BrandMark size={20} />
          </div>
          <span className="font-black text-xl tracking-tight text-white" translate="no">RayaRayu</span>
        </div>
        <div className="flex items-center gap-4">
          <a href="/login" className="text-xs font-bold text-slate-400 hover:text-white transition">Masuk</a>
          <a href="/register" className="bg-brand-action hover:bg-brand-action-hover text-brand-on-action text-xs font-bold px-4 py-2.5 rounded-full transition-colors">
            Daftar gratis
          </a>
        </div>
      </nav>

      <main id="main-content" tabIndex={-1}>
      {/* HERO SECTION */}
      <section className="max-w-4xl mx-auto text-center px-6 pt-16 pb-24 space-y-6">
        <span className="inline-block bg-brand-action/15 text-brand-link border border-brand-link/30 text-xs font-bold px-4 py-1.5 rounded-full">
          Undangan digital dan check-in QR
        </span>
        <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight text-white text-balance">
          Bagikan Momen Bahagiamu Cepat, Anggun & Tanpa Batas
        </h1>
        <p className="text-slate-400 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
          Platform undangan digital eksklusif yang dilengkapi manajemen RSVP terintegrasi, fitur QR Code tiket unik, scanner petugas pintu masuk, hingga dashboard pemantauan rekapitulasi tamu.
        </p>

        <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
          <a href="/register" className="bg-brand-action hover:bg-brand-action-hover text-brand-on-action font-bold text-sm px-8 py-3.5 rounded-full transition-colors">
            Buat undangan gratis
          </a>
          <a href="/demo-undangan" target="_blank" className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-sm px-8 py-3.5 rounded-full transition" rel="noopener">
            Lihat Demo Undangan ↗
          </a>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section className="max-w-6xl mx-auto px-6 py-16 border-t border-slate-800/80 grid md:grid-cols-3 gap-8">
        <h2 className="sr-only">Fitur RayaRayu</h2>
        <div className="bg-slate-800/50 p-8 rounded-3xl border border-slate-800 space-y-3">
          <Ticket className="text-brand-link" aria-hidden="true" />
          <h3 className="text-lg font-bold text-white">QR Code Check-in</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Tamu menerima QR Code tiket unik secara otomatis setelah RSVP. Petugas pintu tinggal memindai untuk keamanan acara tanpa antrean.
          </p>
        </div>

        <div className="bg-slate-800/50 p-8 rounded-3xl border border-slate-800 space-y-3">
          <BarChart3 className="text-brand-link" aria-hidden="true" />
          <h3 className="text-lg font-bold text-white">Dashboard Realtime</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Pantau siapa saja tamu yang akan hadir, total pax konfirmasi, hingga histori ucapan doa langsung dari dashboard HP milikmu.
          </p>
        </div>

        <div className="bg-slate-800/50 p-8 rounded-3xl border border-slate-800 space-y-3">
          <MessageCircle className="text-brand-link" aria-hidden="true" />
          <h3 className="text-lg font-bold text-white">Integrasi Kirim WA</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Satu klik dari dashboard untuk langsung membuka WhatsApp dengan draf pesan yang dipersonalisasi khusus beserta nama tamu.
          </p>
        </div>
      </section>

      {/* PRICING */}
      <section id="paket" className="max-w-6xl mx-auto px-6 py-16 border-t border-slate-800/80">
        <div className="text-center space-y-3 mb-12">
          <span className="inline-block bg-brand-action/15 text-brand-link border border-brand-link/30 text-xs font-bold px-4 py-1.5 rounded-full">
            Harga
          </span>
          <h2 className="text-3xl md:text-4xl font-black tracking-tight text-white">Mulai sendiri dengan paket Free</h2>
          <p className="text-slate-400 text-sm max-w-xl mx-auto">Buat draf tanpa biaya. Harga Silver dan Gold adalah harga sementara per acara; pembelian belum dibuka.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {plans.map(plan => (
            <article key={plan.code} className="bg-slate-800/40 p-8 rounded-3xl border border-slate-700 flex flex-col">
              <h3 className="text-sm font-bold text-slate-300">{plan.name}</h3>
              <p className="text-3xl font-black text-white mt-2">{planPrice(plan.price)}</p>
              <p className="text-xs text-slate-400 mt-1">{plan.available ? 'Tanpa kartu pembayaran' : 'Harga sementara · sekali bayar per acara'}</p>
              <ul className="text-sm text-slate-300 space-y-2.5 mt-6 leading-relaxed flex-1">
                <li>1 acara · {planCapacity(plan.guests)}</li>
                <li>{planDuration(plan)}</li>
                {plan.available && <li>RSVP, tiket QR, dan tanda air RayaRayu</li>}
              </ul>
              {plan.available
                ? <a href="/register" className="mt-8 text-center bg-brand-action hover:bg-brand-action-hover text-brand-on-action font-bold text-xs px-6 py-3 rounded-full transition-colors">Mulai gratis</a>
                : <p className="mt-8 text-xs font-semibold text-slate-300">Segera hadir</p>}
            </article>
          ))}
        </div>

        <aside className="mt-10 rounded-3xl border border-slate-700 bg-slate-800/40 p-6 text-center">
          <h3 className="text-lg font-bold text-white">Butuh undangan custom?</h3>
          <p className="mt-2 text-sm text-slate-300">Untuk desain khusus, kapasitas lebih besar, atau bantuan menyiapkan acara, konsultasikan kebutuhanmu dengan tim RayaRayu.</p>
          {customSalesUrl
            ? <a href={customSalesUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block font-semibold text-brand-link hover:underline">Konsultasi custom via WhatsApp ↗</a>
            : <p className="mt-4 text-sm text-slate-400">Kontak konsultasi akan segera tersedia.</p>}
        </aside>
      </section>
      </main>

      {/* FOOTER */}
      <footer className="text-center text-xs text-slate-400 p-8 border-t border-slate-800/50">
        <p>© 2026 RayaRayu. Hak cipta dilindungi.</p>
      </footer>
    </>
  )
}
