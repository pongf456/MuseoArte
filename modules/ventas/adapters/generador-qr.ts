import QRCode from "qrcode";

// El contenido del QR es exactamente el serial firmado: nunca metadatos ni datos personales.
export async function generarQrDataUrlSerial(
  serial: string,
  opciones?: QRCode.QRCodeToDataURLOptions,
): Promise<string> {
  return QRCode.toDataURL(serial, { errorCorrectionLevel: "M", ...opciones });
}

export async function generarQrSvgSerial(
  serial: string,
  opciones?: QRCode.QRCodeToStringOptions,
): Promise<string> {
  return QRCode.toString(serial, { type: "svg", errorCorrectionLevel: "M", ...opciones });
}
