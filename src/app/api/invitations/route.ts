import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";

function isText(value: unknown, max = 180): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
}

export async function POST(request: NextRequest) {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { error: "Database belum dikonfigurasi. Tambahkan SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di environment project." },
      { status: 503 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  const deceased = typeof body.deceased === "string" ? body.deceased.trim() : "";
  const event = typeof body.event === "string" ? body.event.trim() : "";
  const date = typeof body.date === "string" ? body.date : "";
  const venue = typeof body.venue === "string" ? body.venue.trim() : "";
  const allowedEvents = ["Pernikahan", "Ulang Tahun", "Aqiqah", "Khitanan", "Tahlilan", "Haul", "Doa Bersama", "Yasinan", "Pengajian", "Wisuda", "Gathering", "Acara Keluarga", "Acara Perusahaan"];
  const parsedDate = new Date(date + "T00:00:00");

  if (!isText(deceased, 180) || !allowedEvents.includes(event) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) || !isText(venue, 180)) {
    return NextResponse.json({ error: "Lengkapi nama acara atau orang yang dirayakan, jenis acara, tanggal, dan nama tempat dengan benar." }, { status: 400 });
  }

  const template = ["classic", "ivory", "traditional"].includes(String(body.template)) ? String(body.template) : "classic";
  const slug = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  const payload = {
    slug,
    deceased_name: deceased,
    host_name: typeof body.host === "string" ? body.host.trim().slice(0, 180) : "",
    event_type: event,
    event_date: date,
    event_time: typeof body.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(body.time) ? body.time : null,
    venue_name: venue,
    address: typeof body.address === "string" ? body.address.trim().slice(0, 300) : "",
    template_id: template,
    status: "published",
  };

  const { error } = await supabase.from("invitations").insert(payload);
  if (error) {
    console.error("T.E.M.U invitation insert failed:", error.message);
    return NextResponse.json({ error: "Undangan gagal disimpan. Pastikan tabel database sudah dibuat dan coba lagi." }, { status: 500 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;
  return NextResponse.json({ slug, url: `${baseUrl}/i/${slug}` }, { status: 201 });
}
