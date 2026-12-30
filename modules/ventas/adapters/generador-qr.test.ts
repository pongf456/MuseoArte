import QRCode from "qrcode";
import { afterEach, describe, expect, it, vi } from "vitest";
import { generarQrDataUrlSerial, generarQrSvgSerial } from "./generador-qr";

const serial = "MA-7-AbCdEf_123-xyz";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("generador de QR del serial", () => {
  it("genera un data URL PNG cuyo payload es exactamente el serial", async () => {
    const espia = vi.spyOn(QRCode, "toDataURL");

    const dataUrl = await generarQrDataUrlSerial(serial);

    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
    expect(espia).toHaveBeenCalledTimes(1);
    expect(espia).toHaveBeenCalledWith(
      serial,
      expect.objectContaining({ errorCorrectionLevel: "M" }),
    );
  });

  it("genera un SVG cuyo payload es exactamente el serial", async () => {
    const espia = vi.spyOn(QRCode, "toString");

    const svg = await generarQrSvgSerial(serial);

    expect(svg).toContain("<svg");
    expect(espia).toHaveBeenCalledTimes(1);
    expect(espia).toHaveBeenCalledWith(
      serial,
      expect.objectContaining({ type: "svg", errorCorrectionLevel: "M" }),
    );
  });

  it("el contenido del QR no expone metadatos personales en texto legible", async () => {
    const espia = vi.spyOn(QRCode, "toDataURL");

    await generarQrDataUrlSerial(serial);

    const payload = espia.mock.calls[0]?.[0];
    expect(payload).toBe(serial);
    expect(payload).not.toContain("Lucía");
    expect(payload).not.toContain("Gómez");
    expect(payload).not.toMatch(/\{.*\}/);
  });
});
