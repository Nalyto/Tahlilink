import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getRequestUser } from "@/lib/auth-server";
export const runtime="nodejs";
export async function GET(request:NextRequest){
 const user=await getRequestUser(request); if(!user)return NextResponse.json({error:"Silakan login."},{status:401});
 const db=getSupabaseAdmin(); if(!db)return NextResponse.json({error:"Database belum dikonfigurasi."},{status:503});
 const {data,error}=await db.from("invitations").select("slug,deceased_name,event_type,event_date,venue_name,status,created_at,cover_image_url").eq("owner_id",user.id).order("created_at",{ascending:false});
 if(error)return NextResponse.json({error:error.message},{status:500});
 return NextResponse.json({invitations:data||[]});
}

export async function DELETE(request:NextRequest){
 const user=await getRequestUser(request); if(!user)return NextResponse.json({error:"Silakan login."},{status:401});
 const db=getSupabaseAdmin(); if(!db)return NextResponse.json({error:"Database belum dikonfigurasi."},{status:503});
 let body:{slug?:string};try{body=await request.json()}catch{return NextResponse.json({error:"Permintaan tidak valid."},{status:400})}
 if(!body.slug)return NextResponse.json({error:"ID undangan tidak ditemukan."},{status:400});
 const {error}=await db.from("invitations").delete().eq("slug",body.slug).eq("owner_id",user.id);
 if(error)return NextResponse.json({error:error.message},{status:500});
 return NextResponse.json({ok:true});
}
