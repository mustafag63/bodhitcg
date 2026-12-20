import type { Variant } from "@/lib/catalog";
import type { UploadedImage } from "@/lib/upload-images";

export type ProductFormValues = {
  name: string;
  typeId: string;
  setId: string;
  cardNumber: string;
  languageId: string;
  rarityId: string;
  conditionId: string;
  sealedKindId: string;
  graderId: string;
  grade: string;
  certNumber: string;
  variants: Variant[];
  quantity: string;
  reserved: string;
  price: string;
  salePrice: string;
  featured: boolean;
  conditionNotesNl: string;
  conditionNotesEn: string;
  descriptionNl: string;
  descriptionEn: string;
  categoryIds: string[];
  badgeIds: string[];
  images: UploadedImage[];
};

export const EMPTY_PRODUCT: ProductFormValues = {
  name: "", typeId: "", setId: "", cardNumber: "", languageId: "", rarityId: "", conditionId: "", sealedKindId: "",
  graderId: "", grade: "", certNumber: "", variants: [], quantity: "1", reserved: "0", price: "", salePrice: "",
  featured: false, conditionNotesNl: "", conditionNotesEn: "", descriptionNl: "", descriptionEn: "",
  categoryIds: [], badgeIds: [], images: [],
};
