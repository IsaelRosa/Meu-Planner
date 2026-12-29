import QRCode from "qrcode";
import { randomUUID } from "node:crypto";

function tlv(id: string, value: string) {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

function crc16(payload: string) {
  let crc = 0xffff;
  for (const byte of Buffer.from(payload, "utf8")) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    }
  }
  return (crc & 0xffff).toString(16).toUpperCase().padStart(4, "0");
}

export function createPixPayload(amount: number, requestId = randomUUID()) {
  const key = process.env.PIX_KEY || "+5535988239703";
  const merchantName = (process.env.PIX_MERCHANT_NAME || "MEU PLANNER 2027").slice(0, 25);
  const merchantCity = (process.env.PIX_MERCHANT_CITY || "LAVRAS").slice(0, 15);
  const account = tlv("00", "BR.GOV.BCB.PIX")
    + tlv("01", key)
    + tlv("02", `MP2027-${requestId.slice(0, 20)}`);
  const payload = [
    tlv("00", "01"),
    tlv("26", account),
    tlv("52", "0000"),
    tlv("53", "986"),
    tlv("54", (amount / 100).toFixed(2)),
    tlv("58", "BR"),
    tlv("59", merchantName),
    tlv("60", merchantCity),
    tlv("62", tlv("05", "***")),
  ].join("") + "6304";
  return payload + crc16(payload);
}

export async function pixQrDataUrl(payload: string) {
  return QRCode.toDataURL(payload, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 320,
    color: { dark: "#163f36", light: "#ffffff" },
  });
}
