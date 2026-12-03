import { notFound } from "next/navigation";
import { CalendarDays, Clock3, Flower2, MapPin } from "lucide-react";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default async function InvitationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return <main className="flex min-h-screen items-center justify-center bg-ivory p-6 text-center"><div className="max-w-md"><h1 className="font-display text-3xl text-forest">Tahlilink belum dikonfigurasi</h1><p className="mt-3 text-sm leading-7 text-ink/60">Hubungkan project ke Supabase untuk menampilkan undangan yang sudah diterbitkan.</p></div></main>;
  }

  const { data, error } = await supabase
    .from("invitations")
    .select("slug,deceased_name,host_name,event_type,event_date,event_time,venue_name,address,template_id,status")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !data) notFound();

  const isIvory = data.template_id === "ivory";
  const isTraditional = data.template_id === "traditional";
  const palette = isIvory
    ? "bg-[#f5f0e3] text-forest"
    : isTraditional
      ? "bg-[#f0e5d6] text-[#614a35]"
      : "bg-forest text-ivory";
  const date = dateFormatter.format(new Date(`${data.event_date}T00:00:00`));
  const mapsUrl = data.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([data.venue_name, data.address].filter(Boolean).join(", "))}`
    : null;
  const shareText = `Assalamu’alaikum, kami mengundang Bapak/Ibu/Saudara/i untuk menghadiri ${data.event_type} mengenang ${data.deceased_name}. ${process.env.NEXT_PUBLIC_SITE_URL || ""}/i/${slug}`;

  return (
    <main className={`min-h-screen px-4 py-10 sm:py-16 ${isIvory ? "bg-[#e8e1d1]" : isTraditional ? "bg-[#e5d7c6]" : "bg-[#e3e9df]"}`}>
      <article className={`mx-auto max-w-xl rounded-[2rem] border border-gold/40 px-6 py-12 text-center shadow-2xl sm:px-12 ${palette}`}>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold/70 text-gold"><Flower2 size={27}/></div>
        <p className="mt-7 text-[10px] uppercase tracking-[.3em] text-gold">Undangan tahlil & doa bersama</p>
        <div className="mx-auto my-6 h-px w-20 bg-gold/60"/>
        <p className="font-display text-2xl italic sm:text-3xl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <p className="mt-8 text-[10px] uppercase tracking-[.25em] opacity-60">Mengenang kepergian</p>
        <h1 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">{data.deceased_name}</h1>
        {data.host_name && <p className="mt-3 text-sm opacity-65">Keluarga {data.host_name}</p>}
        <div className="mx-auto my-7 h-px w-20 bg-gold/60"/>
        <p className="font-display text-xl italic text-gold">{data.event_type}</p>
        <div className="mt-8 space-y-4 text-left">
          <div className="flex items-start gap-4 rounded-2xl border border-current/10 bg-white/5 p-4"><CalendarDays className="mt-1 shrink-0 text-gold" size={19}/><div><p className="text-[9px] uppercase tracking-[.2em] opacity-55">Hari & tanggal</p><p className="mt-1 text-sm font-semibold">{date}</p></div></div>
          {data.event_time && <div className="flex items-start gap-4 rounded-2xl border border-current/10 bg-white/5 p-4"><Clock3 className="mt-1 shrink-0 text-gold" size={19}/><div><p className="text-[9px] uppercase tracking-[.2em] opacity-55">Waktu</p><p className="mt-1 text-sm font-semibold">{data.event_time} WIB</p></div></div>}
          <div className="flex items-start gap-4 rounded-2xl border border-current/10 bg-white/5 p-4"><MapPin className="mt-1 shrink-0 text-gold" size={19}/><div><p className="text-[9px] uppercase tracking-[.2em] opacity-55">Lokasi acara</p><p className="mt-1 text-sm font-semibold">{data.venue_name}</p>{data.address && <p className="mt-1 text-xs leading-5 opacity-65">{data.address}</p>}{mapsUrl && <a className="mt-2 inline-block text-xs font-semibold text-gold underline underline-offset-4" href={mapsUrl} target="_blank" rel="noreferrer">Lihat lokasi di Google Maps</a>}</div></div>
        </div>
        <p className="mt-9 font-display text-base italic opacity-75">“Semoga Allah SWT menerima amal ibadahnya dan menempatkannya di tempat terbaik di sisi-Nya.”</p>
        <p className="mt-7 text-xs leading-6 opacity-65">Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan mendoakan.</p>
        <div className="mx-auto my-7 h-px w-20 bg-gold/60"/>
        <p className="text-xs opacity-65">Hormat kami,</p><p className="mt-1 font-display text-lg">{data.host_name || "Keluarga besar"}</p>
        <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" className="mt-8 inline-flex rounded-full bg-gold px-6 py-3 text-sm font-semibold text-forest transition hover:opacity-90">Bagikan undangan</a>
      </article>
      <p className="mt-6 text-center text-xs tracking-wide text-forest/55">Dibuat dengan penuh makna · Tahlilink</p>
    </main>
  );
}
