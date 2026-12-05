"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, CalendarDays, Check, Clock3, Flower2, Heart, MapPin, Menu, MoveUpRight, ShieldCheck, Sparkles, X } from "lucide-react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

const DEFAULT_CLOSING_TEXT = "Merupakan kebahagiaan bagi kami apabila Anda berkenan hadir dan berbagi momen bersama.";
const eventTypes = ["Pernikahan", "Ulang Tahun", "Aqiqah", "Khitanan", "Tahlilan", "Haul", "Doa Bersama", "Yasinan", "Pengajian", "Wisuda", "Gathering", "Acara Keluarga", "Acara Perusahaan"];
const templates = [
  { id: "classic", name: "Classic Green", note: "Klasik & khidmat", tone: "green", label: "Paling dipilih" },
  { id: "ivory", name: "Ivory Minimal", note: "Bersih & sederhana", tone: "ivory", label: "Minimal" },
  { id: "traditional", name: "Traditional", note: "Sentuhan tradisi", tone: "traditional", label: "Tradisional" },
];

export default function Home() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [template, setTemplate] = useState("classic");
  const [form, setForm] = useState({ deceased: "", host: "", event: "Pernikahan", momentLabel: "Momen spesial", guestLabel: "Undangan khusus untuk", date: "", time: "19:00", venue: "", address: "", mapsUrl: "", openingText: "", invitationText: "", quoteText: "", closingText: DEFAULT_CLOSING_TEXT, primaryColor: "#173E33", accentColor: "#B89A62", layout: "classic" });
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<File[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedUrl, setPublishedUrl] = useState("");
  const [publishedSlug, setPublishedSlug] = useState("");
  const [publishedEditUrl, setPublishedEditUrl] = useState("");
  const [publishError, setPublishError] = useState("");
  const selectedTemplate = useMemo(() => templates.find((item) => item.id === template)!, [template]);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const supabase = getSupabaseBrowser();
        let { data: { session } } = await supabase.auth.getSession();
        if (!session) session = (await supabase.auth.refreshSession()).data.session;
        if (active && !session) router.replace("/login");
      } catch { if (active) router.replace("/login"); }
    })();
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("create") === "1") {
      setShowBuilder(true);
      window.history.replaceState({}, "", window.location.pathname + window.location.hash);
    }
  }, []);
  function update(key: keyof typeof form, value: string) { setForm((current) => ({ ...current, [key]: value })); }
  function toggleEvent(type: string) { setForm((current) => { const selected = current.event.split(",").map((item) => item.trim()).filter(Boolean); const next = selected.includes(type) ? selected.filter((item) => item !== type) : [...selected, type]; return { ...current, event: next.join(", ") }; }); }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPublishing(true);
    setPublishError("");
    try {
      const payload = new FormData();
      Object.entries({ ...form, template }).forEach(([key, value]) => payload.append(key, value));
      if (coverFile) payload.append("cover", coverFile);
      galleryFiles.forEach((file) => payload.append("gallery", file));
      const totalImageBytes = (coverFile?.size || 0) + galleryFiles.reduce((sum, file) => sum + file.size, 0);
      if (totalImageBytes > 4 * 1024 * 1024) throw new Error("Ukuran total foto maksimal 4 MB agar proses upload stabil.");
      const supabase = getSupabaseBrowser();
      let { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        const refreshed = await supabase.auth.refreshSession();
        session = refreshed.data.session;
      }
      if (!session) throw new Error("Sesi login belum terbaca. Silakan login ulang, lalu kembali ke dashboard untuk membuat undangan.");
      const response = await fetch("/api/invitations", { method: "POST", body: payload, headers: { Authorization: "Bearer " + session.access_token } });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Undangan belum berhasil diterbitkan.");
      setPublishedUrl(result.url);
      setPublishedSlug(result.slug);
      setPublishedEditUrl(result.editUrl);
      setSubmitted(true);
    } catch (error) {
      setPublishError(error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setPublishing(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden">
      <header className="relative z-20 border-b border-forest/10 bg-ivory/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 md:px-8">
          <a href="#" className="flex items-center gap-3"><img src="/temu-logo.svg" alt="T.E.M.U — Digital invitation platform" className="h-12 w-auto max-w-[220px] object-contain object-left"/></a>
          <nav className="hidden items-center gap-7 text-sm text-ink/75 md:flex"><a href="#fitur" className="transition hover:text-forest">Fitur</a><a href="#template" className="transition hover:text-forest">Template</a><a href="#cara-kerja" className="transition hover:text-forest">Cara kerja</a><a href="/login" className="font-semibold text-forest">Login / Daftar</a><a href="/dashboard" className="font-semibold text-forest">Dashboard</a></nav>
          <div className="hidden md:block"><button onClick={() => setShowBuilder(true)} className="rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white transition hover:bg-moss">Buat Undangan <ArrowRight className="ml-2 inline" size={15}/></button></div>
          <button className="text-forest md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Buka menu">{menuOpen ? <X/> : <Menu/>}</button>
        </div>
        {menuOpen && <div className="border-t border-forest/10 bg-ivory px-5 py-4 md:hidden"><div className="flex flex-col gap-4 text-sm"><a href="#fitur" onClick={() => setMenuOpen(false)}>Fitur</a><a href="#template" onClick={() => setMenuOpen(false)}>Template</a><a href="#cara-kerja" onClick={() => setMenuOpen(false)}>Cara kerja</a><a href="/login">Login / Daftar</a><a href="/dashboard">Dashboard</a><button onClick={() => {setMenuOpen(false);setShowBuilder(true)}} className="rounded-full bg-forest px-5 py-3 text-white">Buat Undangan</button></div></div>}
      </header>

      <section className="relative">
        <div className="absolute -right-32 -top-28 h-[530px] w-[530px] rounded-full bg-sage/60 blur-3xl"/><div className="absolute -left-40 top-80 h-72 w-72 rounded-full bg-gold/10 blur-3xl"/>
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-16 md:grid-cols-[1.02fr_.98fr] md:px-8 md:py-24">
          <div className="max-w-xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/70 px-4 py-2 text-xs font-semibold tracking-wide text-moss"><Sparkles size={14} className="text-gold"/> UNDANGAN DIGITAL UNTUK SETIAP MOMEN</div>
            <h1 className="font-display text-[3.2rem] leading-[1.06] tracking-[-.045em] text-forest sm:text-6xl md:text-[4.4rem]">Setiap momen,<br/><span className="italic text-gold">layak dirayakan.</span></h1>
            <p className="mt-7 max-w-lg text-base leading-8 text-ink/65 md:text-lg">Buat undangan digital untuk berbagai momen—mulai dari pernikahan, ulang tahun, hingga acara keluarga dan profesional. Praktis dibuat, indah dibagikan.</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row"><button onClick={() => setShowBuilder(true)} className="rounded-full bg-forest px-7 py-4 text-sm font-semibold text-white shadow-lg shadow-forest/15 transition hover:-translate-y-0.5 hover:bg-moss">Mulai Buat Undangan <ArrowRight size={17} className="ml-2 inline"/></button><a href="#template" className="rounded-full border border-forest/20 bg-white/50 px-7 py-4 text-center text-sm font-semibold text-forest transition hover:bg-white">Lihat Template</a></div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-ink/55"><span className="flex items-center gap-2"><Check size={14} className="text-moss"/> Tanpa instal aplikasi</span><span className="flex items-center gap-2"><Check size={14} className="text-moss"/> Mudah dibagikan</span><span className="flex items-center gap-2"><Check size={14} className="text-moss"/> Tampilan mobile</span></div>
          </div>
          <div className="relative mx-auto w-full max-w-[490px]"><div className="absolute -left-8 top-20 h-32 w-32 rounded-full border border-gold/30"/><div className="absolute -right-5 bottom-10 h-24 w-24 rounded-full border border-forest/15"/>
            <div className="relative rotate-[1.5deg] rounded-[2rem] border border-gold/25 bg-white p-3 shadow-2xl shadow-forest/10"><div className="rounded-[1.5rem] bg-forest px-7 py-9 text-center text-ivory">
              <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-gold/70 text-gold"><Flower2 size={24}/></div><div className="text-[9px] uppercase tracking-[.35em] text-gold">The art of bringing people together</div><div className="mx-auto my-5 h-px w-20 bg-gold/50"/><p className="font-display text-3xl italic leading-tight">Bismillahirrahmanirrahim</p><p className="mt-6 text-[10px] uppercase tracking-[.25em] text-ivory/60">Momen spesial</p><h2 className="mt-2 font-display text-3xl leading-tight">Nama Acara / Keluarga</h2><p className="mt-2 text-xs text-ivory/65">Mengundang Anda untuk hadir</p><div className="mx-auto my-6 h-px w-20 bg-gold/50"/><p className="font-display text-lg italic text-gold">Pernikahan</p>
              <div className="mt-6 grid grid-cols-2 gap-3 text-left"><div className="rounded-xl border border-white/15 bg-white/5 p-3"><CalendarDays size={15} className="mb-2 text-gold"/><div className="text-[9px] text-ivory/55">HARI / TANGGAL</div><div className="mt-1 text-xs">Jumat, 12 Juni</div></div><div className="rounded-xl border border-white/15 bg-white/5 p-3"><Clock3 size={15} className="mb-2 text-gold"/><div className="text-[9px] text-ivory/55">WAKTU</div><div className="mt-1 text-xs">19.00 WIB</div></div></div>
              <div className="mt-5 rounded-xl border border-white/15 bg-white/5 p-3 text-left"><MapPin size={15} className="mb-2 text-gold"/><div className="text-[9px] text-ivory/55">LOKASI ACARA</div><div className="mt-1 text-xs">Lokasi pilihan Anda</div></div><p className="mt-7 font-display text-sm italic text-ivory/70">{DEFAULT_CLOSING_TEXT}</p>
            </div></div><div className="absolute -bottom-5 -left-7 rounded-2xl border border-forest/10 bg-white px-4 py-3 shadow-lg"><div className="flex items-center gap-2 text-xs font-semibold text-forest"><ShieldCheck size={16} className="text-moss"/> Dirancang untuk momen berharga</div></div>
          </div>
        </div>
      </section>

      <section id="fitur" className="border-y border-forest/10 bg-white/60"><div className="mx-auto max-w-7xl px-5 py-16 md:px-8"><div className="mx-auto mb-12 max-w-xl text-center"><p className="text-[10px] font-bold uppercase tracking-[.3em] text-gold">Lebih praktis, tetap bermakna</p><h2 className="mt-3 font-display text-3xl text-forest md:text-4xl">Semua detail acara,<br/><span className="italic text-moss">dalam satu tautan.</span></h2></div>
        <div className="grid gap-4 md:grid-cols-3">{[{icon:BookOpen,title:"Detail acara lengkap",desc:"Atur nama acara, tanggal, waktu, lokasi, dan informasi penting dalam satu halaman yang rapi."},{icon:Heart,title:"Desain sesuai momen",desc:"Pilih tampilan yang sesuai karakter acara—minimalis, elegan, atau hangat."},{icon:MoveUpRight,title:"Bagikan dengan mudah",desc:"Satu tautan untuk dibagikan ke keluarga dan kerabat melalui WhatsApp."}].map((item) => <div key={item.title} className="rounded-2xl border border-forest/10 bg-ivory p-7"><div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-sage text-forest"><item.icon size={20}/></div><h3 className="font-display text-xl text-forest">{item.title}</h3><p className="mt-3 text-sm leading-7 text-ink/60">{item.desc}</p></div>)}</div>
      </div></section>

      <section id="template" className="mx-auto max-w-7xl px-5 py-20 md:px-8"><div className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="text-[10px] font-bold uppercase tracking-[.3em] text-gold">Pilihan desain</p><h2 className="mt-3 font-display text-3xl text-forest md:text-4xl">Sederhana, indah, dan berkesan.</h2><p className="mt-3 max-w-lg text-sm leading-7 text-ink/60">Pilih gaya visual yang paling mewakili momen dan cerita Anda.</p></div><button onClick={() => setShowBuilder(true)} className="w-fit text-sm font-semibold text-forest underline decoration-gold underline-offset-4">Gunakan template <ArrowRight className="ml-1 inline" size={15}/></button></div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">{templates.map((item) => <button key={item.id} onClick={() => {setTemplate(item.id);setShowBuilder(true)}} className="group text-left"><div className={`relative overflow-hidden rounded-2xl border p-3 transition duration-300 group-hover:-translate-y-1 group-hover:shadow-xl ${item.tone === "green" ? "border-forest/20 bg-[#e4e9df]" : item.tone === "ivory" ? "border-gold/25 bg-[#f0ece0]" : "border-[#76573d]/20 bg-[#e9dfd1]"}`}><div className={`flex min-h-[300px] flex-col items-center justify-center rounded-xl border px-6 py-8 text-center ${item.tone === "green" ? "border-gold/40 bg-forest text-ivory" : item.tone === "ivory" ? "border-gold/35 bg-[#faf8f1] text-forest" : "border-[#9c8062]/40 bg-[#f4eadb] text-[#614a35]"}`}><Flower2 size={25} className="mb-5 text-gold"/><div className="text-[8px] uppercase tracking-[.3em] opacity-60">The art of bringing people together</div><div className="my-4 h-px w-12 bg-gold"/><div className="font-display text-2xl italic">Bismillahirrahmanirrahim</div><div className="mt-6 text-[9px] uppercase tracking-[.2em] opacity-55">Momen spesial</div><div className="mt-2 font-display text-2xl">Nama Acara</div><div className="mt-6 font-display text-base italic text-gold">Pernikahan</div><div className="mt-5 text-[9px] opacity-60">Hari • Tanggal • Waktu • Lokasi</div></div><span className="absolute left-6 top-6 rounded-full bg-white/90 px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-forest">{item.label}</span></div><div className="mt-4 flex items-center justify-between"><div><h3 className="font-display text-xl text-forest">{item.name}</h3><p className="mt-1 text-xs text-ink/50">{item.note}</p></div><span className="flex h-9 w-9 items-center justify-center rounded-full border border-forest/15 text-forest transition group-hover:bg-forest group-hover:text-white"><ArrowRight size={16}/></span></div></button>)}</div>
      </section>

      <section id="cara-kerja" className="bg-forest text-ivory"><div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 md:grid-cols-[.8fr_1.2fr] md:px-8 md:py-20"><div><p className="text-[10px] font-bold uppercase tracking-[.3em] text-gold">Tiga langkah sederhana</p><h2 className="mt-4 font-display text-4xl leading-tight md:text-5xl">Dari sebuah rencana,<br/><span className="italic text-gold">menjadi pertemuan.</span></h2><p className="mt-5 max-w-sm text-sm leading-7 text-ivory/60">Tidak perlu keahlian desain. Isi detail acara, pilih tampilan, lalu bagikan undangan melalui satu tautan.</p><button onClick={() => setShowBuilder(true)} className="mt-8 rounded-full bg-gold px-6 py-3.5 text-sm font-semibold text-forest transition hover:bg-[#c9ad78]">Buat undangan sekarang <ArrowRight className="ml-2 inline" size={16}/></button></div>
        <div className="grid gap-4 sm:grid-cols-3">{[{n:"01",t:"Isi informasi",d:"Lengkapi detail acara dan keluarga."},{n:"02",t:"Pilih desain",d:"Sesuaikan dengan nuansa yang diinginkan."},{n:"03",t:"Bagikan tautan",d:"Kirim undangan ke kerabat dengan mudah."}].map((s) => <div key={s.n} className="rounded-2xl border border-white/15 bg-white/5 p-6"><div className="font-display text-4xl italic text-gold">{s.n}</div><h3 className="mt-8 font-display text-xl">{s.t}</h3><p className="mt-3 text-sm leading-6 text-ivory/55">{s.d}</p></div>)}</div>
      </div></section>

      <footer className="bg-[#102e26] text-ivory/60"><div className="mx-auto flex max-w-7xl flex-col justify-between gap-5 px-5 py-8 text-xs md:flex-row md:items-center md:px-8"><div className="flex items-center gap-2 font-display text-lg text-ivory"><Flower2 size={17} className="text-gold"/> T.E.M.U</div><p>Satu undangan, banyak pertemuan.</p><p>© {new Date().getFullYear()} T.E.M.U. Dibuat dengan penuh makna.</p></div></footer>

      {showBuilder && <div className="fixed inset-0 z-50 flex items-end justify-center bg-forest/55 p-0 backdrop-blur-sm sm:items-center sm:p-5" onMouseDown={(e) => {if(e.target === e.currentTarget){setShowBuilder(false);setSubmitted(false)}}}><div className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-ivory p-6 shadow-2xl sm:rounded-3xl sm:p-8">
        <div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.25em] text-gold">Mulai undanganmu</p><h2 className="mt-2 font-display text-3xl text-forest">Informasi acara</h2><p className="mt-2 text-sm text-ink/55">Isi detail dasar untuk menyiapkan undangan.</p></div><button onClick={() => {setShowBuilder(false);setSubmitted(false)}} aria-label="Tutup" className="rounded-full border border-forest/15 p-2 text-forest"><X size={18}/></button></div>
        {submitted ? <div className="mt-8 rounded-2xl border border-moss/20 bg-sage/50 p-6"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-forest text-white"><Check/></div><h3 className="mt-4 font-display text-2xl text-forest">Undangan berhasil diterbitkan!</h3><p className="mt-2 text-sm leading-6 text-ink/65">Undangan digitalmu sudah siap. Salin tautannya dan bagikan kepada orang-orang yang ingin kamu ajak hadir.</p><div className="mt-4 break-all rounded-xl border border-forest/10 bg-white p-3 text-sm text-forest">{publishedUrl}</div><p className="mt-4 text-xs font-semibold text-forest">Tautan khusus untuk mengedit undangan (simpan baik-baik, jangan dibagikan ke tamu):</p><div className="mt-2 break-all rounded-xl border border-gold/30 bg-white p-3 text-xs text-ink">{publishedEditUrl}</div><button onClick={() => navigator.clipboard.writeText(publishedEditUrl)} className="mt-2 rounded-full border border-forest/20 px-4 py-2 text-xs font-semibold text-forest">Salin link edit</button><div className="mt-4 flex flex-wrap gap-2"><a href={publishedUrl} target="_blank" rel="noreferrer" className="rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white">Lihat undangan</a><a href={"/dashboard/invitations/"+publishedSlug+"/guests"} className="rounded-full border border-forest/20 bg-white px-5 py-3 text-sm font-semibold text-forest">Atur tamu & RSVP</a><a href="/dashboard" className="rounded-full border border-forest/20 bg-white px-5 py-3 text-sm font-semibold text-forest">Kembali ke dashboard</a><a href={`https://wa.me/?text=${encodeURIComponent("Hai! Kamu diundang untuk hadir di acara kami. Sampai bertemu! " + publishedUrl)}`} target="_blank" rel="noreferrer" className="rounded-full border border-forest/20 px-5 py-3 text-sm font-semibold text-forest">Bagikan WhatsApp</a></div><button onClick={() => {setSubmitted(false);setPublishedUrl("");setPublishedEditUrl("");setForm({ deceased: "", host: "", event: "Pernikahan", momentLabel: "Momen spesial", guestLabel: "Undangan khusus untuk", date: "", time: "19:00", venue: "", address: "", mapsUrl: "", openingText: "", invitationText: "", quoteText: "", closingText: DEFAULT_CLOSING_TEXT, primaryColor: "#173E33", accentColor: "#B89A62", layout: "classic" });setCoverFile(null);setGalleryFiles([]);}} className="mt-5 text-xs font-semibold text-forest underline">Buat undangan baru</button></div> : <form onSubmit={submit} className="mt-7 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2"><label className="block sm:col-span-2"><span className="mb-2 block text-xs font-semibold text-forest">Nama acara / orang yang dirayakan *</span><input required value={form.deceased} onChange={(e) => update("deceased",e.target.value)} placeholder="Contoh: Sarah & Aditya / Ulang Tahun Raka" className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none transition focus:border-moss"/></label><label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Nama keluarga / penyelenggara</span><input value={form.host} onChange={(e) => update("host",e.target.value)} placeholder="Keluarga besar..." className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/></label><div className="block"><span className="mb-2 block text-xs font-semibold text-forest">Jenis acara * <span className="font-normal text-ink/50">(bisa pilih lebih dari satu)</span></span><div className="flex flex-wrap gap-2">{eventTypes.map((type) => { const selected = form.event.split(",").map((item) => item.trim()).includes(type); return <button type="button" key={type} onClick={() => toggleEvent(type)} className={`rounded-full border px-3 py-2 text-xs transition ${selected ? "border-forest bg-forest text-white" : "border-forest/15 bg-white text-forest hover:border-moss"}`}>{selected ? "✓ " : ""}{type}</button>; })}</div><input type="text" required readOnly value={form.event} className="sr-only" /></div><label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Tanggal acara *</span><input required type="date" value={form.date} onChange={(e) => update("date",e.target.value)} className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/></label><label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Waktu acara</span><input type="time" value={form.time} onChange={(e) => update("time",e.target.value)} className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/></label><label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Nama tempat *</span><input required value={form.venue} onChange={(e) => update("venue",e.target.value)} placeholder="Contoh: Kediaman keluarga" className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/></label><label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Alamat lengkap</span><input value={form.address} onChange={(e) => update("address",e.target.value)} placeholder="Jalan, kelurahan, kota..." className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/></label>
          <label className="block sm:col-span-2"><span className="mb-2 block text-xs font-semibold text-forest">Link Google Maps (opsional)</span><input type="url" value={form.mapsUrl} onChange={(e) => update("mapsUrl",e.target.value)} placeholder="https://maps.app.goo.gl/..." className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/></label></div>
          <section className="space-y-4 rounded-2xl border border-forest/10 bg-white/70 p-4"><div><h3 className="font-display text-xl text-forest">Personalisasi kata-kata</h3><p className="mt-1 text-xs text-ink/50">Bagian penutup otomatis memakai kalimat bawaan. Kamu bisa menggantinya atau mengosongkannya.</p></div>
          <label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Salam pembuka</span><textarea value={form.openingText} onChange={(e) => update("openingText",e.target.value)} rows={2} placeholder="Dengan penuh rasa syukur, kami mengundang..." className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/></label>
          <label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Isi undangan</span><textarea value={form.invitationText} onChange={(e) => update("invitationText",e.target.value)} rows={3} placeholder="Tuliskan kalimat undangan sesuai keinginanmu..." className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/></label>
          <label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Kutipan / quote</span><textarea value={form.quoteText} onChange={(e) => update("quoteText",e.target.value)} rows={2} placeholder="Kalimat singkat yang ingin ditampilkan..." className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/></label>
          <label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Kata-kata penutup</span><textarea value={form.closingText} onChange={(e) => update("closingText",e.target.value)} rows={3} placeholder={DEFAULT_CLOSING_TEXT} className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/><span className="mt-1 block text-[11px] text-ink/50">Hapus seluruh teks untuk menyembunyikan bagian penutup.</span></label></section>
          <section className="space-y-4 rounded-2xl border border-forest/10 bg-white/70 p-4"><div><h3 className="font-display text-xl text-forest">Foto & galeri</h3><p className="mt-1 text-xs text-ink/50">Opsional · JPG, PNG, WebP · Maksimal 5 MB per foto.</p></div>
          <label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Foto utama / cover</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setCoverFile(e.target.files?.[0] || null)} className="w-full rounded-xl border border-forest/15 bg-white p-3 text-xs"/></label>
          {form.event.split(",").map((item) => item.trim()).includes("Pernikahan") && <label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Galeri foto pernikahan (maks. 8 foto)</span><input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => setGalleryFiles(Array.from(e.target.files || []).slice(0,8))} className="w-full rounded-xl border border-forest/15 bg-white p-3 text-xs"/><span className="mt-1 block text-[11px] text-ink/50">{galleryFiles.length} foto dipilih</span></label>}</section>
          <section className="space-y-4 rounded-2xl border border-forest/10 bg-white/70 p-4"><div><h3 className="font-display text-xl text-forest">Atur tampilan</h3><p className="mt-1 text-xs text-ink/50">Pilih layout dan warna undanganmu.</p></div>
          <div><span className="mb-2 block text-xs font-semibold text-forest">Layout</span><div className="grid grid-cols-3 gap-2">{[{id:"classic",name:"Classic"},{id:"editorial",name:"Editorial"},{id:"photo",name:"Photo Focus"}].map((item) => <button type="button" key={item.id} onClick={() => update("layout",item.id)} className={form.layout===item.id?"rounded-xl border border-forest bg-sage/50 p-3 text-xs font-semibold text-forest ring-1 ring-forest":"rounded-xl border border-forest/15 bg-white p-3 text-xs font-semibold text-forest"}>{item.name}</button>)}</div></div>
          <div className="grid grid-cols-2 gap-4"><label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Warna utama</span><input type="color" value={form.primaryColor} onChange={(e) => update("primaryColor",e.target.value)} className="h-11 w-full cursor-pointer rounded-lg border border-forest/15 bg-white p-1"/></label><label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Warna aksen</span><input type="color" value={form.accentColor} onChange={(e) => update("accentColor",e.target.value)} className="h-11 w-full cursor-pointer rounded-lg border border-forest/15 bg-white p-1"/></label></div></section>
          <label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Sapaan untuk nama tamu</span><input value={form.guestLabel} onChange={(e) => update("guestLabel",e.target.value)} maxLength={50} placeholder="Contoh: Kepada Yth." className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/><span className="mt-1 block text-[11px] text-ink/50">Teks ini tampil tepat di atas nama penerima undangan.</span></label>
          <label className="block"><span className="mb-2 block text-xs font-semibold text-forest">Label di atas nama acara</span><input value={form.momentLabel} onChange={(e) => update("momentLabel",e.target.value)} maxLength={40} placeholder="Contoh: Hari bahagia kami" className="w-full rounded-xl border border-forest/15 bg-white px-4 py-3 text-sm outline-none focus:border-moss"/><span className="mt-1 block text-[11px] text-ink/50">Contoh: Hari bahagia, Momen keluarga, Hari penuh syukur.</span></label>
          <div><span className="mb-3 block text-xs font-semibold text-forest">Pilih desain awal</span><div className="grid grid-cols-3 gap-2">{templates.map((item) => <button type="button" key={item.id} onClick={() => setTemplate(item.id)} className={`rounded-xl border p-3 text-left transition ${template === item.id ? "border-forest bg-sage/60 ring-1 ring-forest" : "border-forest/15 bg-white"}`}><span className={`mb-3 block h-7 rounded-md ${item.tone === "green" ? "bg-forest" : item.tone === "ivory" ? "bg-[#ede6d2]" : "bg-[#bba184]"}`}/><span className="block text-[11px] font-semibold text-forest">{item.name}</span></button>)}</div><p className="mt-2 text-[11px] text-ink/50">Terpilih: {selectedTemplate.name}</p></div>
          <button type="submit" disabled={publishing} className="w-full rounded-full bg-forest px-6 py-4 text-sm font-semibold text-white transition hover:bg-moss disabled:cursor-wait disabled:opacity-60">{publishing ? "Menerbitkan undangan..." : "Terbitkan undangan"} <ArrowRight className="ml-2 inline" size={16}/></button>{publishError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700">{publishError}</p>}<p className="text-center text-[10px] leading-5 text-ink/45">Dengan menerbitkan, informasi acara akan dapat diakses oleh siapa pun yang memiliki tautannya.</p>
        </form>}
      </div></div>}
    </main>
  );
}
