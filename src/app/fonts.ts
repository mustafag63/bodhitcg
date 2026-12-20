import { Bebas_Neue, Inter, Oswald } from "next/font/google";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

const bebas = Bebas_Neue({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-bebas",
});

// Only downloaded when the owner picks it in the admin.
const oswald = Oswald({
  subsets: ["latin"],
  variable: "--font-oswald",
  preload: false,
});

export const fontVariables = `${inter.variable} ${bebas.variable} ${oswald.variable}`;
