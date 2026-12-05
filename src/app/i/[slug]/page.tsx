import { notFound } from "next/navigation";
import { CalendarDays, Clock3, Flower2, MapPin, Images, Music2 } from "lucide-react";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import GuestRsvpPanel from "./GuestRsvpPanel";

export const dynamic = "force-dynamic";
const dateFormatter = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const themes: Record<string,{primary:string;accent:string;background:string;surface:string;ornament:string}> = {
  "batik-nusantara":{primary:"#4b2e22",accent:"#d2a45c",background:"#f4ead8",surface:"#fffaf0",ornament:"◆"},
  "formal-elegance":{primary:"#171717",accent:"#c8a96b",background:"#eeeeeb",surface:"#ffffff",ornament:"✦"},
  "minimalist":{primary:"#263b35",accent:"#b89a62",background:"#f4f0e8",surface:"#ffffff",ornament:""},
  "floral-romance":{primary:"#713f52",accent:"#e7b9c8",background:"#fbf0f3",surface:"#fffafd",ornament:"❀"},
  "islamic-heritage":{primary:"#124c3c",accent:"#c7a65a",background:"#edf3ec",surface:"#ffffff",ornament:"۞"},
  "corporate-formal":{primary:"#172d4b",accent:"#9eb6d1",background:"#edf1f6",surface:"#ffffff",ornament:""},
  "modern-luxury":{primary:"#211d2b",accent:"#c7a66a",background:"#efedf0",surface:"#ffffff",ornament:"✧"},
  "traditional-jawa":{primary:"#593b2b",accent:"#c69b54",background:"#f3eadb",surface:"#fffaf1",ornament:"ꦱ"},
  "modern-chinese":{primary:"#8e2028",accent:"#e8c77a",background:"#fbefea",surface:"#fffaf4",ornament:"囍"}
};
const defaultOrder=["cover","opening","guest","title","details","quote","gallery","music","rsvp","footer"];
export default async function InvitationPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ to?: string }> }) {
  const { slug } = await params; const { to: guestToken } = await searchParams;
  const supabase = getSupabaseAdmin();
  if (!supabase) return <main className="flex min-h-screen items-center justify-center bg-[#f5f0e3] p-6 text-center"><div className="max-w-md"><h1 className="font-display text-3xl text-[#173E33]">T.E.M.U belum dikonfigurasi</h1><p className="mt-3 text-sm leading-7 text-gray-600">Hubungkan project ke Supabase untuk menampilkan undangan.</p></div></main>;
  const { data, error } = await supabase.from("invitations").select("id,slug,deceased_name,host_name,event_type,event_date,event_time,venue_name,address,maps_url,template_id,layout_id,primary_color,accent_color,opening_text,invitation_text,quote_text,closing_text,moment_label,guest_label,cover_image_url,gallery_urls,status,theme_id,design_config,music_url").eq("slug", slug).eq("status", "published").maybeSingle();
  if (error || !data) notFound();
  let guestName: string | null = null;
  if (guestToken) { const { data: guest } = await supabase.from("invitation_guests").select("guest_name").eq("guest_token", guestToken).eq("invitation_id", data.id).maybeSingle(); if (guest) guestName = guest.guest_name; }
  const theme=themes[data.theme_id]||themes.minimalist;
  const primary=/^#[0-9a-fA-F]{6}$/.test(data.primary_color||"")&&data.theme_id==="minimalist"?data.primary_color:theme.primary;
  const accent=/^#[0-9a-fA-F]{6}$/.test(data.accent_color||"")&&data.theme_id==="minimalist"?data.accent_color:theme.accent;
  const date=dateFormatter.format(new Date(`${data.event_date}T00:00:00`));
  const mapsUrl=data.maps_url?.startsWith("https://")?data.maps_url:data.address?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([data.venue_name,data.address].filter(Boolean).join(", "))}`:null;
  const gallery=Array.isArray(data.gallery_urls)?data.gallery_urls.filter((url:unknown)=>typeof url==="string"&&url.startsWith("https://")):[];
  const config=data.design_config&&Array.isArray(data.design_config.order)?data.design_config:{order:defaultOrder,visible:{}};
  const order=[...new Set([...config.order.filter((id:string)=>defaultOrder.includes(id)),...defaultOrder.filter(id=>!config.order.includes(id))])];
  const visible=(id:string)=>config.visible?.[id]!==false;
  const blocks:Record<string,React.ReactNode>={
    cover:data.cover_image_url&&visible("cover")?<div className="h-64 sm:h-80"><img src={data.cover_image_url} alt="Foto utama undangan" className="h-full w-full object-cover"/></div>:null,
    opening:visible("opening")&&data.opening_text?<p className="mb-6 whitespace-pre-line text-sm leading-7 opacity-80">{data.opening_text}</p>:null,
    guest:visible("guest")&&guestName?<div className="mx-auto mt-8 max-w-md rounded-2xl border px-5 py-4" style={{borderColor:`${accent}88`,backgroundColor:`${accent}18`}}><p className="text-[9px] uppercase tracking-[.25em]" style={{color:accent}}>{data.guest_label||"Undangan khusus untuk"}</p><p className="mt-2 font-display text-2xl">{guestName}</p></div>:null,
    title:visible("title")?<><p className="mt-8 text-[10px] uppercase tracking-[.25em] opacity-60">{data.moment_label||"Momen spesial"}</p><h1 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">{data.deceased_name}</h1>{data.host_name&&<p className="mt-3 text-sm opacity-65">{data.host_name}</p>}<div className="mx-auto my-7 h-px w-20" style={{backgroundColor:accent}}/><p className="font-display text-xl italic" style={{color:accent}}>{data.event_type}</p>{data.invitation_text&&<p className="mx-auto mt-6 max-w-lg whitespace-pre-line text-sm leading-7 opacity-80">{data.invitation_text}</p>}</>:null,
    details:visible("details")?<div className="mt-8 space-y-4 text-left"><div className="flex items-start gap-4 rounded-2xl border border-current/10 bg-white/5 p-4"><CalendarDays className="mt-1 shrink-0" style={{color:accent}} size={19}/><div><p className="text-[9px] uppercase tracking-[.2em] opacity-55">Hari & tanggal</p><p className="mt-1 text-sm font-semibold">{date}</p></div></div>{data.event_time&&<div className="flex items-start gap-4 rounded-2xl border border-current/10 bg-white/5 p-4"><Clock3 className="mt-1 shrink-0" style={{color:accent}} size={19}/><div><p className="text-[9px] uppercase tracking-[.2em] opacity-55">Waktu</p><p className="mt-1 text-sm font-semibold">{data.event_time} WIB</p></div></div>}<div className="flex items-start gap-4 rounded-2xl border border-current/10 bg-white/5 p-4"><MapPin className="mt-1 shrink-0" style={{color:accent}} size={19}/><div><p className="text-[9px] uppercase tracking-[.2em] opacity-55">Lokasi acara</p><p className="mt-1 text-sm font-semibold">{data.venue_name}</p>{data.address&&<p className="mt-1 text-xs leading-5 opacity-65">{data.address}</p>}{mapsUrl&&<a className="mt-3 inline-flex rounded-full px-4 py-2 text-xs font-semibold" style={{backgroundColor:accent,color:primary}} href={mapsUrl} target="_blank" rel="noreferrer">Buka lokasi di Google Maps</a>}</div></div></div>:null,
    quote:visible("quote")&&data.quote_text?<p className="mt-9 whitespace-pre-line font-display text-base italic opacity-75">“{data.quote_text}”</p>:null,
    gallery:visible("gallery")&&gallery.length>0?<section className="bg-white px-5 py-9 sm:px-10"><div className="mb-5 flex items-center justify-center gap-2 text-sm font-semibold" style={{color:primary}}><Images size={18}/> Galeri momen</div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{gallery.map((url:string,index:number)=><img key={url+index} src={url} alt={`Foto galeri ${index+1}`} className="aspect-square w-full rounded-xl object-cover"/>)}</div></section>:null,
    music:visible("music")&&data.music_url?<div className="mx-auto mt-8 max-w-sm rounded-2xl border p-4 text-left" style={{borderColor:`${accent}66`,backgroundColor:`${accent}12`}}><div className="mb-2 flex items-center gap-2 text-xs font-semibold"><Music2 size={16}/> Musik undangan</div><audio controls preload="none" className="h-9 w-full" src={data.music_url}>Browser tidak mendukung pemutar audio.</audio></div>:null,
    rsvp:visible("rsvp")&&guestName&&guestToken?<GuestRsvpPanel token={guestToken} guestName={guestName}/>:!guestToken?<p className="mt-8 rounded-xl border border-current/20 p-4 text-xs leading-6 opacity-75">Untuk mengisi konfirmasi kehadiran, silakan buka undangan melalui link personal yang dikirimkan khusus kepada Anda.</p>:null,
    footer:visible("footer")?<><p className="mt-7 whitespace-pre-line text-xs leading-6 opacity-65">{data.closing_text||""}</p><div className="mx-auto my-7 h-px w-20" style={{backgroundColor:accent}}/><p className="text-xs opacity-65">Salam hangat,</p><p className="mt-1 font-display text-lg">{data.host_name||"Penyelenggara"}</p><a href={`https://wa.me/?text=${encodeURIComponent(`Halo! Kami mengundang Anda untuk menghadiri ${data.event_type}: ${data.deceased_name}. https://temu-digital.my.id/i/${slug}`)}`} target="_blank" rel="noreferrer" className="mt-8 inline-flex rounded-full px-6 py-3 text-sm font-semibold" style={{backgroundColor:accent,color:primary}}>Bagikan undangan</a></>:null
  };
  const center=data.layout_id!=="editorial";
  return <main className="min-h-screen px-4 py-10 sm:py-16" style={{backgroundColor:theme.background}}><article className="mx-auto max-w-2xl overflow-hidden rounded-[2rem] border shadow-2xl" style={{borderColor:`${accent}88`,backgroundColor:theme.surface}}>{order.map((id:string)=>{const block=blocks[id];if(!block)return null;if(id==="gallery")return <div key={id}>{block}</div>;return <div key={id} className={id==="cover"?"":`px-6 ${id==="footer"?"pb-12":"pt-0"} sm:px-14`} style={id==="cover"?undefined:{backgroundColor:primary,color:"#f8f6ef",textAlign:center?"center":"left",paddingTop:id==="opening"?"3rem":undefined}}>{id==="title"&&<div className="mx-auto mb-7 flex h-14 w-14 items-center justify-center rounded-full border" style={{borderColor:accent,color:accent}}><span className="text-xl">{theme.ornament||"✦"}</span></div>}{id==="opening"&&<><p className="mb-7 text-[10px] uppercase tracking-[.3em]" style={{color:accent}}>Digital invitation</p><div className="mx-auto mb-7 h-px w-20" style={{backgroundColor:accent}}/></>}{block}</div>})}</article><p className="mt-6 text-center text-xs tracking-wide" style={{color:primary,opacity:.55}}>Dibuat dengan sepenuh hati · T.E.M.U</p></main>;
}
