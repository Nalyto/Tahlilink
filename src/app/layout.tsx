import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "T.E.M.U. | Undangan Digital", description: "T.E.M.U — platform SaaS untuk membuat, mengelola, dan membagikan undangan digital." , icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" } };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
