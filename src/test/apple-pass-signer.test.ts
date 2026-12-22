import { describe, expect, it } from "vitest";
import { unzipSync } from "fflate";
import forge from "node-forge";
import { crearPaseAppleFirmado } from "@/lib/apple-pass-signer.server";

function crearIdentidadDePrueba(nombre = "Pass Type ID: pass.es.buscylwallet.prueba", generacion?: string) {
  const keys = forge.pki.rsa.generateKeyPair(1024);
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date(Date.now() - 60_000);
  cert.validity.notAfter = new Date(Date.now() + 60_000);
  cert.setSubject([
    { name: "commonName", value: nombre },
    { name: "organizationalUnitName", value: "5W9N4Z6CW8" },
  ]);
  cert.setIssuer(cert.subject.attributes);
  if (generacion) {
    cert.setIssuer([
      { name: "commonName", value: "Apple Worldwide Developer Relations Certification Authority" },
      { name: "organizationalUnitName", value: generacion },
    ]);
  }
  cert.sign(keys.privateKey, forge.md.sha256.create());
  const p12 = forge.pkcs12.toPkcs12Asn1(keys.privateKey, cert, "prueba", {
    generateLocalKeyId: true,
  });
  return {
    p12Base64: Buffer.from(forge.asn1.toDer(p12).getBytes(), "binary").toString("base64"),
    certificatePem: forge.pki.certificateToPem(cert),
    privateKeyPem: forge.pki.privateKeyToPem(keys.privateKey),
  };
}

describe("pase propio de Apple Wallet", () => {
  it("firma aunque la clave se haya guardado sin cabeceras y con espacios en vez de saltos de línea", async () => {
    const { certificatePem, privateKeyPem } = crearIdentidadDePrueba();
    const soloCuerpo = privateKeyPem
      .replace(/-----(BEGIN|END) [A-Z ]+-----/g, "")
      .trim()
      .replace(/\r?\n/g, " ");
    expect(soloCuerpo).not.toContain("BEGIN");
    const resultado = await crearPaseAppleFirmado(
      { numeroTarjeta: "123456" },
      { certificatePem: certificatePem.replace(/\r?\n/g, " "), privateKeyPem: soloCuerpo },
      { icono: new Uint8Array([137, 80, 78, 71]) },
    );
    expect(unzipSync(Buffer.from(resultado, "base64"))["signature"]).toBeDefined();
  });
  it("incluye el intermedio G4 cuando Apple emite el certificado con esa cadena", async () => {
    const { certificatePem, privateKeyPem } = crearIdentidadDePrueba(undefined, "G4");
    const resultado = await crearPaseAppleFirmado(
      { numeroTarjeta: "123456" },
      { certificatePem, privateKeyPem },
      { icono: new Uint8Array([137, 80, 78, 71]) },
    );
    const archivos = unzipSync(Buffer.from(resultado, "base64"));
    const signature = archivos["signature"];
    if (!signature) throw new Error("Falta la firma del pase");
    const signed = forge.pkcs7.messageFromAsn1(
      forge.asn1.fromDer(Buffer.from(signature).toString("binary")),
    ) as forge.pkcs7.PkcsSignedData;
    expect(signed.certificates.some((cert) => cert.subject.getField("OU")?.value === "G4")).toBe(true);
    expect(signed.certificates.some((cert) => cert.subject.getField("OU")?.value === "G3")).toBe(false);
  });
  it("incluye los datos, el QR, el color BusCyL y una firma digital", async () => {
    const { p12Base64 } = crearIdentidadDePrueba();
    const resultado = await crearPaseAppleFirmado(
      { numeroTarjeta: "123456", nombreCompleto: "María García", valorQR: "QR-REAL-123" },
      { p12Base64, password: "prueba" },
      { icono: new Uint8Array([137, 80, 78, 71]), franja: new Uint8Array([137, 80, 78, 71]) },
    );

    const archivos = unzipSync(Buffer.from(resultado, "base64"));
    const pass = JSON.parse(new TextDecoder().decode(archivos["pass.json"]));
    expect(pass.passTypeIdentifier).toBe("pass.es.buscylwallet.prueba");
    expect(pass.teamIdentifier).toBe("5W9N4Z6CW8");
    expect(pass.backgroundColor).toBe("rgb(186, 12, 47)");
    expect(pass.barcode.message).toBe("QR-REAL-123");
    expect(pass.generic.secondaryFields[0].value).toBe("María García");
    expect(pass.generic.primaryFields[0].value).toBe("123456");
    expect(archivos["icon.png"]?.length).toBeGreaterThan(0);
    expect(archivos["strip.png"]?.length).toBeGreaterThan(0);
    expect(archivos["manifest.json"]?.length).toBeGreaterThan(0);
    expect(archivos["signature"]?.length).toBeGreaterThan(100);
  });

  it("también firma con el certificado y la clave privada en formato PEM", async () => {
    const { certificatePem, privateKeyPem } = crearIdentidadDePrueba();
    const resultado = await crearPaseAppleFirmado(
      { numeroTarjeta: "654321", nombreCompleto: "Juan Pérez", valorQR: "QR-PEM-456" },
      { certificatePem, privateKeyPem },
      { icono: new Uint8Array([137, 80, 78, 71]) },
    );
    const archivos = unzipSync(Buffer.from(resultado, "base64"));
    const pass = JSON.parse(new TextDecoder().decode(archivos["pass.json"]));
    expect(pass.serialNumber).toBe("buscyl-654321");
    expect(pass.barcode.message).toBe("QR-PEM-456");
    expect(archivos["signature"]?.length).toBeGreaterThan(100);
  });
  it("rechaza un certificado Apple Distribution", async () => {
    const { certificatePem, privateKeyPem } = crearIdentidadDePrueba("Apple Distribution: Prueba");
    await expect(
      crearPaseAppleFirmado(
        { numeroTarjeta: "123456" },
        { certificatePem, privateKeyPem },
        { icono: new Uint8Array([137, 80, 78, 71]) },
      ),
    ).rejects.toThrow("Pass Type ID");
  });

  it("rechaza una clave privada que no corresponde al certificado", async () => {
    const { certificatePem } = crearIdentidadDePrueba();
    const { privateKeyPem } = crearIdentidadDePrueba();
    await expect(
      crearPaseAppleFirmado(
        { numeroTarjeta: "123456" },
        { certificatePem, privateKeyPem },
        { icono: new Uint8Array([137, 80, 78, 71]) },
      ),
    ).rejects.toThrow("no coinciden");
  });
});
