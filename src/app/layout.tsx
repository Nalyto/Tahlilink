import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "T.E.M.U — Digital Invitation Platform", description: "Buat undangan digital untuk setiap momen. Praktis dibuat, indah dibagikan." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
