import { zipSync } from "fflate";
import forge from "node-forge";
import { IMAGENES_PASE_BASE64 } from "./apple-pass-images.server";
import { APPLE_WWDR_G3_PEM, APPLE_WWDR_G4_PEM } from "./apple-wwdr.server";

export type DatosApplePass = {
  numeroTarjeta: string;
  nombreCompleto?: string | null;
  valorQR?: string | null;
};

export type CredencialesApplePass =
  { p12Base64: string; password: string } | { certificatePem: string; privateKeyPem: string };

type ImagenesPase = {
  icono: Uint8Array;
  franja?: Uint8Array;
};

function aBinario(bytes: Uint8Array): string {
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("binary");
}

function aBytes(binario: string): Uint8Array {
  const buffer = Buffer.from(binario, "binary");
  return new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
}

function textoABytes(valor: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(valor));
}

function sha1Hex(bytes: Uint8Array): string {
  const md = forge.md.sha1.create();
  md.update(aBinario(bytes));
  return md.digest().toHex();
}

/**
 * Recompone un PEM que se ha guardado sin saltos de línea, con espacios,
 * entre comillas o sin las líneas BEGIN/END (ocurre al pegarlo en un formulario).
 */
export function normalizarPem(valor: string, etiqueta: "CERTIFICATE" | "PRIVATE KEY"): string {
  const limpio = valor
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\\n/g, "\n");
  const conCabecera = /-----BEGIN ([A-Z0-9 ]+)-----([\s\S]*?)-----END \1-----/.exec(limpio);
  const tipo = conCabecera?.[1] ?? etiqueta;
  const cuerpo = (conCabecera?.[2] ?? limpio).replace(/\s+/g, "");
  const lineas = cuerpo.match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${tipo}-----\n${lineas.join("\n")}\n-----END ${tipo}-----\n`;
}

function leerClavePrivada(pem: string): forge.pki.rsa.PrivateKey {
  const normal = normalizarPem(pem, "PRIVATE KEY");
  try {
    return forge.pki.privateKeyFromPem(normal);
  } catch (e) {
    // Sin cabecera no se sabe si es PKCS#8 o PKCS#1: se prueba también el segundo.
    if (pem.includes("-----BEGIN")) throw e;
    return forge.pki.privateKeyFromPem(normal.replace(/PRIVATE KEY-----/g, "RSA PRIVATE KEY-----"));
  }
}

function leerIdentidad(credenciales: CredencialesApplePass) {
  let signerCert: forge.pki.Certificate | undefined;
  let signerKey: forge.pki.rsa.PrivateKey | undefined;

  if ("p12Base64" in credenciales) {
    const p12Der = Buffer.from(credenciales.p12Base64, "base64").toString("binary");
    const p12Asn1 = forge.asn1.fromDer(p12Der);
    const p12 = forge.pkcs12.pkcs12FromAsn1(p12Asn1, credenciales.password);
    const certBags =
      p12.getBags({ bagType: forge.pki.oids["certBag"]! })[forge.pki.oids["certBag"]!] ?? [];
    const keyBags = [
      ...(p12.getBags({ bagType: forge.pki.oids["pkcs8ShroudedKeyBag"]! })[
        forge.pki.oids["pkcs8ShroudedKeyBag"]!
      ] ?? []),
      ...(p12.getBags({ bagType: forge.pki.oids["keyBag"]! })[forge.pki.oids["keyBag"]!] ?? []),
    ];
    signerCert = certBags
      .map((bag) => bag.cert)
      .find((cert) => cert?.subject.getField("CN")?.value.startsWith("Pass Type ID:"));
    signerKey = keyBags.find((bag) => bag.key)?.key;
  } else {
    signerCert = forge.pki.certificateFromPem(
      normalizarPem(credenciales.certificatePem, "CERTIFICATE"),
    );
    signerKey = leerClavePrivada(credenciales.privateKeyPem);
  }

  if (!signerCert || !signerKey) {
    throw new Error(
      "El certificado Pass Type ID y su clave privada son obligatorios y deben coincidir.",
    );
  }

  const publicKey = signerCert.publicKey as forge.pki.rsa.PublicKey;
  if (!publicKey.n.equals(signerKey.n) || !publicKey.e.equals(signerKey.e)) {
    throw new Error("El certificado y la clave privada no coinciden.");
  }

  const ahora = new Date();
  if (ahora < signerCert.validity.notBefore || ahora > signerCert.validity.notAfter) {
    throw new Error("El certificado del Pass Type ID no está dentro de su periodo de validez.");
  }

  const passTypeIdentifier =
    signerCert.subject.getField("UID")?.value ??
    signerCert.subject.getField("CN")?.value.replace(/^Pass Type ID:\s*/, "");
  const teamIdentifier = signerCert.subject.getField("OU")?.value;

  if (!passTypeIdentifier?.startsWith("pass.") || !teamIdentifier) {
    throw new Error("El certificado debe ser de tipo Pass Type ID e incluir el Team ID.");
  }

  return { signerCert, signerKey, passTypeIdentifier, teamIdentifier };
}

function imagenesIncrustadas(): Record<string, Uint8Array> {
  const archivos: Record<string, Uint8Array> = {};
  for (const [nombre, base64] of Object.entries(IMAGENES_PASE_BASE64)) {
    archivos[nombre] = new Uint8Array(Buffer.from(base64, "base64"));
  }
  return archivos;
}

function construirPassJson(
  datos: DatosApplePass,
  identidad: { passTypeIdentifier: string; teamIdentifier: string },
) {
  const nombre = datos.nombreCompleto?.trim() || "—";
  const barcode = {
    message: datos.valorQR?.trim() || datos.numeroTarjeta,
    format: "PKBarcodeFormatQR",
    messageEncoding: "utf-8",
    altText: datos.numeroTarjeta,
  };

  return {
    formatVersion: 1,
    passTypeIdentifier: identidad.passTypeIdentifier,
    serialNumber: `buscyl-${datos.numeroTarjeta}`,
    teamIdentifier: identidad.teamIdentifier,
    organizationName: "BusCyL Wallet",
    description: "Tarjeta de Transporte BusCyL",
    logoText: "BusCyL",
    backgroundColor: "rgb(186, 12, 47)",
    foregroundColor: "rgb(255, 255, 255)",
    labelColor: "rgb(255, 255, 255)",
    barcode,
    barcodes: [barcode],
    generic: {
      primaryFields: [{ key: "numero", label: "Nº de tarjeta", value: datos.numeroTarjeta }],
      secondaryFields: [{ key: "titular", label: "Titular", value: nombre }],
      auxiliaryFields: [
        {
          key: "administracion",
          label: "Tarjeta de Transporte",
          value: "Junta de Castilla y León",
        },
      ],
      backFields: [
        { key: "titular_trasero", label: "Titular", value: nombre },
        {
          key: "numero_trasero",
          label: "Número de tarjeta BusCyL",
          value: datos.numeroTarjeta,
        },
        { key: "web", label: "Web Buscyl", value: "https://www.buscyl.es" },
        {
          key: "rutas",
          label: "Consulta las rutas bonificadas con Buscyl",
          value:
            "https://archive.org/download/rutasbonificadasbuscyl_202608/Rutas%2Bbonificadas%2B%20%282%29.pdf",
        },
        {
          key: "contacto",
          label: "Contacta a través de",
          value:
            "https://carreterasytransportes.jcyl.es/web/es/contactar-carreteras-transportes.html",
        },
      ],
    },
  };
}

function firmarManifiesto(
  manifiesto: Uint8Array,
  signerCert: forge.pki.Certificate,
  signerKey: forge.pki.rsa.PrivateKey,
): Uint8Array {
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(aBinario(manifiesto));
  p7.addCertificate(
    signerCert.issuer.getField("OU")?.value === "G4" ? APPLE_WWDR_G4_PEM : APPLE_WWDR_G3_PEM,
  );
  p7.addCertificate(signerCert);
  p7.addSigner({
    key: signerKey,
    certificate: signerCert,
    digestAlgorithm: forge.pki.oids["sha256"]!,
    authenticatedAttributes: [
      { type: forge.pki.oids["contentType"]!, value: forge.pki.oids["data"]! },
      { type: forge.pki.oids["messageDigest"]! },
      { type: forge.pki.oids["signingTime"]! },
    ],
  });
  p7.sign({ detached: true });
  return aBytes(forge.asn1.toDer(p7.toAsn1()).getBytes());
}

/** Genera un .pkpass firmado con el certificado Pass Type ID del propietario. */
export async function crearPaseAppleFirmado(
  datos: DatosApplePass,
  credenciales: CredencialesApplePass,
  imagenes?: ImagenesPase,
): Promise<string> {
  const identidad = leerIdentidad(credenciales);
  const passJson = construirPassJson(datos, identidad);
  const archivos: Record<string, Uint8Array> = {
    "pass.json": textoABytes(passJson),
    ...(imagenes
      ? {
          "icon.png": imagenes.icono,
          "icon@2x.png": imagenes.icono,
          "logo.png": imagenes.icono,
          "logo@2x.png": imagenes.icono,
          "thumbnail.png": imagenes.icono,
          "thumbnail@2x.png": imagenes.icono,
          ...(imagenes.franja
            ? { "strip.png": imagenes.franja, "strip@2x.png": imagenes.franja }
            : {}),
        }
      : imagenesIncrustadas()),
  };

  const manifiesto: Record<string, string> = {};
  for (const [nombre, contenido] of Object.entries(archivos)) {
    manifiesto[nombre] = sha1Hex(contenido);
  }
  const manifiestoBytes = textoABytes(manifiesto);
  const signature = firmarManifiesto(manifiestoBytes, identidad.signerCert, identidad.signerKey);
  const paquete = zipSync(
    { ...archivos, "manifest.json": manifiestoBytes, signature },
    { level: 0 },
  );
  return Buffer.from(paquete).toString("base64");
}
