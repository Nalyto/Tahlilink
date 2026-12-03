import { NextRequest,NextResponse } from "next/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {getRequestUser} from "@/lib/auth-server";
export const runtime="nodejs";
export async function GET(request:NextRequest){
 const user=await getRequestUser(request);if(!user)return NextResponse.json({error:"Silakan login."},{status:401});
 const db=getSupabaseAdmin();if(!db)return NextResponse.json({error:"Database belum dikonfigurasi."},{status:503});
 const {data:invitations,error:invError}=await db.from("invitations").select("id,slug,deceased_name,event_type").eq("owner_id",user.id);
 if(invError)return NextResponse.json({error:invError.message},{status:500});
 const ids=(invitations||[]).map(x=>x.id);if(!ids.length)return NextResponse.json({guests:[]});
 const {data,error}=await db.from("invitation_guests").select("id,invitation_id,guest_name,phone,group_name,guest_token,delivery_status,guest_rsvps(response,guest_count,source)").in("invitation_id",ids).order("created_at",{ascending:false});
 if(error)return NextResponse.json({error:error.message},{status:500});
 const lookup=new Map((invitations||[]).map(x=>[x.id,x]));
 const guests=(data||[]).map((g:any)=>({...g,invitation:lookup.get(g.invitation_id),guest_rsvps:Array.isArray(g.guest_rsvps)?g.guest_rsvps:g.guest_rsvps?[g.guest_rsvps]:[]}));
 return NextResponse.json({guests});
}
