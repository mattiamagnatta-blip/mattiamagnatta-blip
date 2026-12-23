import QRCode from "qrcode";
import { appUrl } from "./site";

export const qrTarget = (slug: string) => `${appUrl()}/q/${slug}`;
export const qrSvg = (slug: string) =>
  QRCode.toString(qrTarget(slug), { type: "svg", errorCorrectionLevel: "Q", margin: 4, color: { dark: "#000000", light: "#ffffff" } });
