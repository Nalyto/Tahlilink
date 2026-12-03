import RsvpForm from "./RsvpForm";
export default async function RsvpPage({params}:{params:Promise<{token:string}>}){const {token}=await params;return <RsvpForm token={token}/>;}
