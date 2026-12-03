import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: { extend: { colors: { forest: "#173D32", moss: "#52745F", sage: "#DCE6D9", ivory: "#F8F6EF", gold: "#B79A61", ink: "#242A26" }, fontFamily: { display: ["Georgia", "serif"], sans: ["Arial", "Helvetica", "sans-serif"] } } },
  plugins: [],
};
export default config;
