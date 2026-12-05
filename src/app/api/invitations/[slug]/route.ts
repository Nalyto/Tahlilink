import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getRequestUser } from "@/lib/auth-server";

export const runtime = "nodejs";
type Context = { params: Promise<{ slug: string }> };
const fields = "slug,deceased_name,host_name,event_type,event_date,event_time,venue_name,address,maps_url,template_id,layout_id,primary_color,accent_color,opening_text,invitation_text,quote_text,closing_text,moment_label,guest_label,cover_image_url,gallery_urls,status,theme_id,design_config,music_url";
const DEFAULT_CLOSING_TEXT = "Merupakan kebahagiaan bagi kami apabila Anda berkenan hadir dan berbagi momen bersama.";

async function upload(supabase: any, file: FormDataEntryValue | null, slug: string, name: string) {
  if (!(file instanceof File) || file.size === 0) return null;
  if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 5*1024*1024) throw new Error("Foto harus JPG, PNG, atau WebP maksimal 5 MB.");
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${slug}/${name}-${crypto.randomUUID()}.${ext}`;
  const {error}=await supabase.storage.from("invitation-media").upload(path,file,{contentType:file.type,upsert:false});
  if(error) throw new Error("Upload foto gagal: "+error.message);
  return supabase.storage.from("invitation-media").getPublicUrl(path).data.publicUrl as string;
}

async function uploadAudio(supabase: any, file: FormDataEntryValue | null, slug: string) {
  if (!(file instanceof File) || file.size === 0) return null;
  const allowed = ["audio/mpeg","audio/mp4","audio/aac","audio/ogg","audio/wav","audio/x-wav"];
  if (!allowed.includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error("Musik harus MP3, M4A, AAC, OGG, atau WAV maksimal 10 MB.");
  const ext = file.type === "audio/mpeg" ? "mp3" : file.type === "audio/mp4" ? "m4a" : file.type === "audio/aac" ? "aac" : file.type === "audio/ogg" ? "ogg" : "wav";
  const path = `${slug}/music-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("invitation-audio").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error("Upload musik gagal: " + error.message);
  return supabase.storage.from("invitation-audio").getPublicUrl(path).data.publicUrl as string;
}
const SECTION_IDS = ["cover","opening","guest","title","details","quote","gallery","music","rsvp","footer"];
function parseDesignConfig(raw: FormDataEntryValue | null) {
  const fallback = { order: SECTION_IDS, visible: Object.fromEntries(SECTION_IDS.map(id => [id, true])) };
  if (typeof raw !== "string") return fallback;
  try {
    const parsed = JSON.parse(raw);
    const order = Array.isArray(parsed.order) ? parsed.order.filter((id: unknown) => SECTION_IDS.includes(String(id))) : SECTION_IDS;
    const uniqueOrder = [...new Set(order)];
    for (const id of SECTION_IDS) if (!uniqueOrder.includes(id)) uniqueOrder.push(id);
    const visible = Object.fromEntries(SECTION_IDS.map(id => [id, parsed.visible?.[id] !== false]));
    return { order: uniqueOrder, visible };
  } catch { return fallback; }
}

function color(value: FormDataEntryValue | null, fallback: string) {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}
async function authorized(supabase:any, slug:string, token:string) {
  if (!token || token.length < 40) return false;
  const {data}=await supabase.from("invitations").select("slug").eq("slug",slug).eq("edit_token",token).maybeSingle();
  return Boolean(data);
}

export async function GET(request: NextRequest, {params}:Context) {
  const {slug}=await params;
  const supabase=getSupabaseAdmin();
  if(!supabase) return NextResponse.json({error:"Database belum dikonfigurasi."},{status:503});
  const key=request.nextUrl.searchParams.get("key") || "";
  const user=await getRequestUser(request);
  let allowed=await authorized(supabase,slug,key);
  if(!allowed && user){const {data:owned}=await supabase.from("invitations").select("slug").eq("slug",slug).eq("owner_id",user.id).maybeSingle();allowed=Boolean(owned);}
  if(!allowed) return NextResponse.json({error:"Akses edit ditolak. Login dengan akun pemilik atau gunakan link edit rahasia."},{status:403});
  const {data,error}=await supabase.from("invitations").select(fields).eq("slug",slug).maybeSingle();
  if(error || !data) return NextResponse.json({error:"Undangan tidak ditemukan."},{status:404});
  return NextResponse.json({invitation:data});
}

export async function PUT(request:NextRequest,{params}:Context) {
  const {slug}=await params;
  const supabase=getSupabaseAdmin();
  if(!supabase) return NextResponse.json({error:"Database belum dikonfigurasi."},{status:503});
  let form:FormData;
  try { form=await request.formData(); } catch { return NextResponse.json({error:"Data edit tidak valid."},{status:400}); }
  const key=String(form.get("key") || "");
  const user=await getRequestUser(request);
  let allowed=await authorized(supabase,slug,key);
  if(!allowed && user){const {data:owned}=await supabase.from("invitations").select("slug").eq("slug",slug).eq("owner_id",user.id).maybeSingle();allowed=Boolean(owned);}
  if(!allowed) return NextResponse.json({error:"Akses edit ditolak. Login dengan akun pemilik atau gunakan link edit rahasia."},{status:403});

  const deceased=String(form.get("deceased") || "").trim();
  const event=String(form.get("event") || "");
  const selectedEvents=event.split(",").map((item)=>item.trim()).filter(Boolean);
  const date=String(form.get("date") || "");
  const venue=String(form.get("venue") || "").trim();
  const allowedEvents=["Pernikahan","Ulang Tahun","Aqiqah","Khitanan","Tahlilan","Haul","Doa Bersama","Yasinan","Pengajian","Wisuda","Gathering","Acara Keluarga","Acara Perusahaan"];
  if(!deceased || deceased.length>180 || (selectedEvents.length===0 || selectedEvents.some((item)=>!allowedEvents.includes(item))) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !venue || venue.length>180)
    return NextResponse.json({error:"Nama acara, jenis acara, tanggal, dan tempat wajib diisi dengan benar."},{status:400});

  try {
    const {data:old}=await supabase.from("invitations").select("cover_image_url,gallery_urls,closing_text,music_url").eq("slug",slug).single();
    const newCover=await upload(supabase,form.get("cover"),slug,"cover");
    const newMusic=await uploadAudio(supabase,form.get("music"),slug);
    const galleryFiles=form.getAll("gallery").filter((x):x is File=>x instanceof File && x.size>0).slice(0,8);
    let gallery=Array.isArray(old?.gallery_urls)?old.gallery_urls:[];
    if(galleryFiles.length){ gallery=[]; for(let i=0;i<galleryFiles.length;i++){const url=await upload(supabase,galleryFiles[i],slug,`gallery-${i+1}`);if(url)gallery.push(url);} }
    const closingInput=form.get("closingText");
    const closingText=typeof closingInput === "string" ? closingInput.trim().slice(0,500) : (old?.closing_text || DEFAULT_CLOSING_TEXT);
    const themes = ["batik-nusantara","formal-elegance","minimalist","floral-romance","islamic-heritage","corporate-formal","modern-luxury","traditional-jawa","modern-chinese"];
    const selectedTheme = String(form.get("theme") || "minimalist");
    const designConfig = parseDesignConfig(form.get("designConfig"));
    const payload={
      theme_id: themes.includes(selectedTheme) ? selectedTheme : "minimalist",
      design_config: designConfig,
      music_url: newMusic || old?.music_url || "",
      deceased_name:deceased, host_name:String(form.get("host")||"").trim().slice(0,180), event_type:selectedEvents.join(", "),
      event_date:date,event_time:/^([01]\d|2[0-3]):[0-5]\d$/.test(String(form.get("time")||""))?String(form.get("time")):null,
      venue_name:venue,address:String(form.get("address")||"").trim().slice(0,300),
      maps_url:String(form.get("mapsUrl")||"").trim().slice(0,1000),
      template_id:["classic","ivory","traditional"].includes(String(form.get("template")))?String(form.get("template")):"classic",
      layout_id:["classic","editorial","photo"].includes(String(form.get("layout")))?String(form.get("layout")):"classic",
      primary_color:color(form.get("primaryColor"),"#173E33"),accent_color:color(form.get("accentColor"),"#B89A62"),
      moment_label:String(form.get("momentLabel")||"Momen spesial").trim().slice(0,40)||"Momen spesial",
      guest_label:String(form.get("guestLabel")||"Undangan khusus untuk").trim().slice(0,50)||"Undangan khusus untuk",
      opening_text:String(form.get("openingText")||"").trim().slice(0,500),
      invitation_text:String(form.get("invitationText")||"").trim().slice(0,1000),
      quote_text:String(form.get("quoteText")||"").trim().slice(0,500),
      closing_text:closingText,
      cover_image_url:newCover || old?.cover_image_url || "", gallery_urls:gallery
    };
    // Edit selalu memperbarui record berdasarkan slug yang sudah ada; jangan pernah membuat slug baru.
    const {data:updated,error}=await supabase.from("invitations").update(payload).eq("slug",slug).select("slug").single();
    if(error) throw new Error(error.message);
    if(!updated || updated.slug !== slug) throw new Error("Link undangan tidak berubah. Perubahan belum dapat diverifikasi.");
    return NextResponse.json({ok:true,slug:updated.slug,url:`${process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin}/i/${updated.slug}`});
  } catch(error) {
    return NextResponse.json({error:error instanceof Error?error.message:"Gagal menyimpan perubahan."},{status:400});
  }
}
