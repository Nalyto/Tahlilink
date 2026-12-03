import { notFound } from "next/navigation";
import { CalendarDays, Clock3, Flower2, MapPin, Images } from "lucide-react";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import GuestRsvpPanel from "./GuestRsvpPanel";

export const dynamic = "force-dynamic";
const dateFormatter = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export default async function InvitationPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ to?: string }> }) {
  const { slug } = await params;
  const { to: guestToken } = await searchParams;
  const supabase = getSupabaseAdmin();
  if (!supabase) return <main className="flex min-h-screen items-center justify-center bg-[#f5f0e3] p-6 text-center"><div className="max-w-md"><h1 className="font-display text-3xl text-[#173E33]">T.E.M.U belum dikonfigurasi</h1><p className="mt-3 text-sm leading-7 text-gray-600">Hubungkan project ke Supabase untuk menampilkan undangan.</p></div></main>;

  const { data, error } = await supabase.from("invitations")
    .select("slug,deceased_name,host_name,event_type,event_date,event_time,venue_name,address,maps_url,template_id,layout_id,primary_color,accent_color,opening_text,invitation_text,quote_text,closing_text,moment_label,guest_label,cover_image_url,gallery_urls,status")
    .eq("slug", slug).eq("status", "published").maybeSingle();
  if (error || !data) notFound();
  let guestName: string | null = null;
  if (guestToken) {
    const { data: guest } = await supabase.from("invitation_guests").select("guest_name").eq("guest_token", guestToken).eq("invitation_id", (await supabase.from("invitations").select("id").eq("slug", slug).single()).data?.id || "").maybeSingle();
    if (guest) guestName = guest.guest_name;
  }

  const primary = /^#[0-9a-fA-F]{6}$/.test(data.primary_color || "") ? data.primary_color : "#173E33";
  const accent = /^#[0-9a-fA-F]{6}$/.test(data.accent_color || "") ? data.accent_color : "#B89A62";
  const date = dateFormatter.format(new Date(`${data.event_date}T00:00:00`));
  const mapsUrl = data.maps_url?.startsWith("https://") ? data.maps_url : data.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([data.venue_name, data.address].filter(Boolean).join(", "))}` : null;
  const gallery = Array.isArray(data.gallery_urls) ? data.gallery_urls.filter((url: unknown) => typeof url === "string" && url.startsWith("https://")) : [];
  const isPhotoLayout = data.layout_id === "photo";
  const shareText = `Halo! Kami mengundang Anda untuk menghadiri ${data.event_type}: ${data.deceased_name}. ${process.env.NEXT_PUBLIC_SITE_URL || ""}/i/${slug}`;

  return (
    <main className="min-h-screen px-4 py-10 sm:py-16" style={{ backgroundColor: `${primary}18` }}>
      <article className="mx-auto max-w-2xl overflow-hidden rounded-[2rem] border bg-white shadow-2xl" style={{ borderColor: `${accent}88` }}>
        {data.cover_image_url && <div className={isPhotoLayout ? "h-80 sm:h-[430px]" : "h-64 sm:h-80"}><img src={data.cover_image_url} alt="Foto utama undangan" className="h-full w-full object-cover"/></div>}
        <div className={data.layout_id === "editorial" ? "px-6 py-12 text-left sm:px-14" : "px-6 py-12 text-center sm:px-14"} style={{ backgroundColor: primary, color: "#f8f6ef" }}>
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border" style={{ borderColor: accent, color: accent }}><Flower2 size={27}/></div>
          <p className="mt-7 text-[10px] uppercase tracking-[.3em]" style={{ color: accent }}>Digital invitation</p>
          <div className="mx-auto my-6 h-px w-20" style={{ backgroundColor: accent }}/>
          {data.opening_text && <p className="mb-6 whitespace-pre-line text-sm leading-7 opacity-80">{data.opening_text}</p>}
          <p className="font-display text-2xl italic sm:text-3xl">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
          {guestName && <div className="mx-auto mt-8 max-w-md rounded-2xl border px-5 py-4" style={{borderColor:`${accent}88`,backgroundColor:`${accent}18`}}><p className="text-[9px] uppercase tracking-[.25em]" style={{color:accent}}>{data.guest_label || "Undangan khusus untuk"}</p><p className="mt-2 font-display text-2xl">{guestName}</p></div>}
          <p className="mt-8 text-[10px] uppercase tracking-[.25em] opacity-60">{data.moment_label || "Momen spesial"}</p>
          <h1 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">{data.deceased_name}</h1>
          {data.host_name && <p className="mt-3 text-sm opacity-65">{data.host_name}</p>}
          <div className="mx-auto my-7 h-px w-20" style={{ backgroundColor: accent }}/>
          <p className="font-display text-xl italic" style={{ color: accent }}>{data.event_type}</p>
          {data.invitation_text && <p className="mx-auto mt-6 max-w-lg whitespace-pre-line text-sm leading-7 opacity-80">{data.invitation_text}</p>}
          <div className="mt-8 space-y-4 text-left">
            <div className="flex items-start gap-4 rounded-2xl border border-current/10 bg-white/5 p-4"><CalendarDays className="mt-1 shrink-0" style={{ color: accent }} size={19}/><div><p className="text-[9px] uppercase tracking-[.2em] opacity-55">Hari & tanggal</p><p className="mt-1 text-sm font-semibold">{date}</p></div></div>
            {data.event_time && <div className="flex items-start gap-4 rounded-2xl border border-current/10 bg-white/5 p-4"><Clock3 className="mt-1 shrink-0" style={{ color: accent }} size={19}/><div><p className="text-[9px] uppercase tracking-[.2em] opacity-55">Waktu</p><p className="mt-1 text-sm font-semibold">{data.event_time} WIB</p></div></div>}
            <div className="flex items-start gap-4 rounded-2xl border border-current/10 bg-white/5 p-4"><MapPin className="mt-1 shrink-0" style={{ color: accent }} size={19}/><div><p className="text-[9px] uppercase tracking-[.2em] opacity-55">Lokasi acara</p><p className="mt-1 text-sm font-semibold">{data.venue_name}</p>{data.address && <p className="mt-1 text-xs leading-5 opacity-65">{data.address}</p>}{mapsUrl && <a className="mt-3 inline-flex rounded-full px-4 py-2 text-xs font-semibold" style={{ backgroundColor: accent, color: primary }} href={mapsUrl} target="_blank" rel="noreferrer">Buka lokasi di Google Maps</a>}</div></div>
          </div>
          {data.quote_text && <p className="mt-9 whitespace-pre-line font-display text-base italic opacity-75">“{data.quote_text}”</p>}
          <p className="mt-7 whitespace-pre-line text-xs leading-6 opacity-65">{data.closing_text || "Merupakan kebahagiaan bagi kami apabila Anda berkenan hadir dan berbagi momen bersama."}</p>
          <div className="mx-auto my-7 h-px w-20" style={{ backgroundColor: accent }}/>
          <p className="text-xs opacity-65">Salam hangat,</p><p className="mt-1 font-display text-lg">{data.host_name || "Penyelenggara"}</p>
          {guestName && guestToken && <GuestRsvpPanel token={guestToken} guestName={guestName} />}
          {!guestToken && <p className="mt-8 rounded-xl border border-current/20 p-4 text-xs leading-6 opacity-75">Untuk mengisi konfirmasi kehadiran, silakan buka undangan melalui link personal yang dikirimkan khusus kepada Anda.</p>}
          <a href={`https://wa.me/?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" className="mt-8 inline-flex rounded-full px-6 py-3 text-sm font-semibold" style={{ backgroundColor: accent, color: primary }}>Bagikan undangan</a>
        </div>
        {gallery.length > 0 && <section className="bg-white px-5 py-9 sm:px-10"><div className="mb-5 flex items-center justify-center gap-2 text-sm font-semibold" style={{ color: primary }}><Images size={18}/> Galeri momen</div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{gallery.map((url: string, index: number) => <img key={url + index} src={url} alt={`Galeri foto ${index + 1}`} className="aspect-square w-full rounded-xl object-cover"/>)}</div></section>}
      </article>
      <p className="mt-6 text-center text-xs tracking-wide text-forest/55">Dibuat dengan sepenuh hati · T.E.M.U</p>
    </main>
  );
}
