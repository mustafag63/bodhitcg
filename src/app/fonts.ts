import { Archivo, Bebas_Neue, Bricolage_Grotesque } from "next/font/google";

// One font for text and headings: the width axis makes the headings wide.
const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

// Only downloaded when the owner picks one of these in the admin.
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", preload: false });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", variable: "--font-bebas", preload: false });

export const fontVariables = `${archivo.variable} ${bricolage.variable} ${bebas.variable}`;
