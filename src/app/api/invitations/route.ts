import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getRequestUser } from "@/lib/auth-server";

export const runtime = "nodejs";

function isText(value: unknown, max = 180): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
}
function safeColor(value: FormDataEntryValue | null, fallback: string) {
  const color = typeof value === "string" ? value : "";
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : fallback;
}
async function uploadImage(supabase: NonNullable<ReturnType<typeof getSupabaseAdmin>>, file: FormDataEntryValue | null, slug: string, name: string) {
  if (!(file instanceof File) || file.size === 0) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error("Gunakan JPG, PNG, atau WebP maksimal 5 MB per foto.");
  }
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${slug}/${name}-${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("invitation-media").upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw new Error("Foto gagal diunggah: " + error.message);
  const { data } = supabase.storage.from("invitation-media").getPublicUrl(path);
  return data.publicUrl;
}

export async function POST(request: NextRequest) {
  const user = await getRequestUser(request);
  if (!user) return NextResponse.json({ error: "Login dulu untuk membuat dan menyimpan undangan." }, { status: 401 });
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Database belum dikonfigurasi. Periksa SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY." }, { status: 503 });

  let form: FormData;
  try { form = await request.formData(); }
  catch { return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 }); }

  const deceased = String(form.get("deceased") || "").trim();
  const event = String(form.get("event") || "").trim();
  const selectedEvents = event.split(",").map((item) => item.trim()).filter(Boolean);
  const date = String(form.get("date") || "");
  const venue = String(form.get("venue") || "").trim();
  const allowedEvents = ["Pernikahan", "Ulang Tahun", "Aqiqah", "Khitanan", "Tahlilan", "Haul", "Doa Bersama", "Yasinan", "Pengajian", "Wisuda", "Gathering", "Acara Keluarga", "Acara Perusahaan"];
  const parsedDate = new Date(date + "T00:00:00");
  if (!isText(deceased, 180) || (selectedEvents.length === 0 || selectedEvents.some((item) => !allowedEvents.includes(item))) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || !isText(venue, 180)) {
    return NextResponse.json({ error: "Lengkapi nama acara, jenis acara, tanggal, dan nama tempat dengan benar." }, { status: 400 });
  }

  const slug = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  const editToken = crypto.randomUUID() + crypto.randomUUID();
  try {
    const coverUrl = await uploadImage(supabase, form.get("cover"), slug, "cover");
    const galleryFiles = form.getAll("gallery").filter((item): item is File => item instanceof File && item.size > 0).slice(0, 8);
    const galleryUrls: string[] = [];
    for (let i = 0; i < galleryFiles.length; i++) {
      const url = await uploadImage(supabase, galleryFiles[i], slug, `gallery-${i + 1}`);
      if (url) galleryUrls.push(url);
    }
    const layout = ["classic", "editorial", "photo"].includes(String(form.get("layout"))) ? String(form.get("layout")) : "classic";
    const payload = {
      slug,
      owner_id: user.id,
      edit_token: editToken,
      deceased_name: deceased,
      host_name: String(form.get("host") || "").trim().slice(0, 180),
      event_type: selectedEvents.join(", "),
      event_date: date,
      event_time: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(form.get("time") || "")) ? String(form.get("time")) : null,
      venue_name: venue,
      address: String(form.get("address") || "").trim().slice(0, 300),
      maps_url: String(form.get("mapsUrl") || "").trim().slice(0, 1000),
      template_id: ["classic", "ivory", "traditional"].includes(String(form.get("template"))) ? String(form.get("template")) : "classic",
      layout_id: layout,
      primary_color: safeColor(form.get("primaryColor"), "#173E33"),
      accent_color: safeColor(form.get("accentColor"), "#B89A62"),
      moment_label: String(form.get("momentLabel") || "Momen spesial").trim().slice(0, 40) || "Momen spesial",
      guest_label: String(form.get("guestLabel") || "Undangan khusus untuk").trim().slice(0, 50) || "Undangan khusus untuk",
      opening_text: String(form.get("openingText") || "").trim().slice(0, 500),
      invitation_text: String(form.get("invitationText") || "").trim().slice(0, 1000),
      quote_text: String(form.get("quoteText") || "").trim().slice(0, 500),
      closing_text: String(form.get("closingText") ?? DEFAULT_CLOSING_TEXT).trim().slice(0, 500),
      cover_image_url: coverUrl || "",
      gallery_urls: galleryUrls,
      status: "published",
    };
    const { error } = await supabase.from("invitations").insert(payload);
    if (error) {
      console.error("T.E.M.U invitation insert failed:", error.message);
      return NextResponse.json({ error: "Undangan gagal disimpan: " + error.message }, { status: 500 });
    }
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;
    return NextResponse.json({ slug, url: `${baseUrl}/i/${slug}`, editUrl: `${baseUrl}/edit/${slug}?key=${editToken}` }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan saat mengunggah foto.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

const DEFAULT_CLOSING_TEXT = "Merupakan kebahagiaan bagi kami apabila Anda berkenan hadir dan berbagi momen bersama.";
