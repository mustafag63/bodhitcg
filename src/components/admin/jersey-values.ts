import type { Status } from "@/lib/catalog";
import type { UploadedImage } from "@/lib/upload-images";

export type JerseyFormValues = {
  clubId: string;
  typeId: string;
  seasonId: string;
  conditionId: string;
  sizeId: string;
  isRetro: boolean;
  price: string;
  salePrice: string;
  status: Status;
  featured: boolean;
  playerName: string;
  playerNumber: string;
  conditionNotesNl: string;
  conditionNotesEn: string;
  descriptionNl: string;
  descriptionEn: string;
  categoryIds: string[];
  badgeIds: string[];
  images: UploadedImage[];
};

export const EMPTY_JERSEY: JerseyFormValues = {
  clubId: "", typeId: "", seasonId: "", conditionId: "", sizeId: "", isRetro: false, price: "", salePrice: "",
  status: "available", featured: false, playerName: "", playerNumber: "", conditionNotesNl: "",
  conditionNotesEn: "", descriptionNl: "", descriptionEn: "", categoryIds: [], badgeIds: [], images: [],
};
