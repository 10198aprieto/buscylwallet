import type { DatosApplePass } from "./apple-pass-signer.server";

const API_BASE = "https://api.walletwallet.dev/api/passes";
const BRAND_COLOR = "#ba0c2f";
const LOGO_URL = "https://buscylwallet.es/buscyl-logo.png";
const HERO_URL =
  "https://ia903205.us.archive.org/32/items/hero-image-buscyl-2/HERO%20IMAGE%20BUSCYL%20%282%29.png";

type Datos = DatosApplePass;

function buildBody({ numeroTarjeta, nombreCompleto, valorQR }: Datos, conImagenes: boolean) {
  const body: Record<string, unknown> = {
    barcodeValue: valorQR && valorQR.length > 0 ? valorQR : numeroTarjeta,
    barcodeFormat: "QR",
    logoText: "BusCyL",
    description: "Tarjeta de Transporte BusCyL",
    backgroundColor: BRAND_COLOR,
    foregroundColor: "#ffffff",
    labelColor: "#ffffff",
    primaryFields: [{ label: "Nº de tarjeta", value: numeroTarjeta }],
    secondaryFields: nombreCompleto ? [{ label: "Titular", value: nombreCompleto }] : [],
    auxiliaryFields: [{ label: "Tarjeta de Transporte", value: "Junta de Castilla y León" }],
    backFields: [
      { label: "Titular", value: nombreCompleto ?? "—" },
      { label: "Número de tarjeta BusCyL", value: numeroTarjeta },
      { label: "Web Buscyl", value: "www.buscyl.es" },
      {
        label: "Consulta las rutas bonificadas con Buscyl",
        value:
          "https://archive.org/download/rutasbonificadasbuscyl_202608/Rutas%2Bbonificadas%2B%20%282%29.pdf",
      },
      {
        label: "Contacta a través de",
        value:
          "https://carreterasytransportes.jcyl.es/web/es/contactar-carreteras-transportes.html",
      },
    ],
  };

  if (conImagenes) {
    body["logoURL"] = LOGO_URL;
    body["iconURL"] = LOGO_URL;
    body["thumbnailURL"] = LOGO_URL;
    body["stripURL"] = HERO_URL;
  }
  return body;
}

async function guardarSerial(numeroTarjeta: string, appleSerialNumber: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin
    .from("wallet_passes")
    .upsert(
      { numero_tarjeta: numeroTarjeta, apple_serial_number: appleSerialNumber },
      { onConflict: "numero_tarjeta" },
    );
  if (error) console.error("Error guardando wallet_passes:", error);
}

async function crearPasePropio(datos: Datos): Promise<string | null> {
  const p12Base64 = process.env["APPLE_PASS_P12_BASE64"];
  const password = process.env["APPLE_PASS_P12_PASSWORD"];
  const certificatePem = process.env["APPLE_PASS_CERTIFICATE"]?.replace(/\\n/g, "\n").trim();
  const privateKeyPem = process.env["APPLE_PASS_PRIVATE_KEY"]?.replace(/\\n/g, "\n").trim();
  const hayP12 = Boolean(p12Base64 || password);
  const hayPem = Boolean(certificatePem || privateKeyPem);
  if (!hayP12 && !hayPem) return null;

  try {
    let credenciales;
    if (hayPem) {
      if (!certificatePem || !privateKeyPem) {
        throw new Error("Faltan APPLE_PASS_CERTIFICATE o APPLE_PASS_PRIVATE_KEY");
      }
      credenciales = { certificatePem, privateKeyPem };
    } else {
      if (!p12Base64 || !password) {
        throw new Error("Faltan APPLE_PASS_P12_BASE64 o APPLE_PASS_P12_PASSWORD");
      }
      credenciales = { p12Base64, password };
    }

    const { crearPaseAppleFirmado } = await import("./apple-pass-signer.server");
    const applePass = await crearPaseAppleFirmado(datos, credenciales);
    await guardarSerial(datos.numeroTarjeta, `buscyl-${datos.numeroTarjeta}`);
    return applePass;
  } catch (e) {
    console.error("Error firmando el pase propio de Apple Wallet:", e);
    return null;
  }
}

/** Respaldo para instalaciones que todavía no han configurado su certificado propio. */
async function crearPaseConWalletWallet(datos: Datos): Promise<string | null> {
  const apiKey = process.env["WALLETWALLET_API_KEY"];
  if (!apiKey) {
    console.error("Falta WALLETWALLET_API_KEY y no hay certificado propio configurado");
    return null;
  }

  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: fila } = await supabaseAdmin
      .from("wallet_passes")
      .select("apple_serial_number")
      .eq("numero_tarjeta", datos.numeroTarjeta)
      .maybeSingle();
    const headers = {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    };
    let serial = fila?.apple_serial_number ?? null;

    const enviar = async (conImagenes: boolean): Promise<Response> => {
      const body = JSON.stringify(buildBody(datos, conImagenes));
      if (serial) {
        const res = await fetch(`${API_BASE}/${encodeURIComponent(serial)}`, {
          method: "PUT",
          headers,
          body,
        });
        if (res.status !== 404) return res;
        serial = null;
      }
      return fetch(API_BASE, { method: "POST", headers, body });
    };

    let res = await enviar(true);
    if (!res.ok) {
      console.error("WalletWallet (con imágenes) error:", res.status, await res.text());
      res = await enviar(false);
    }
    if (!res.ok) {
      console.error("WalletWallet error:", res.status, await res.text());
      return null;
    }

    const json = (await res.json()) as {
      serialNumber?: string;
      applePass?: string;
      pass?: { serialNumber?: string; applePass?: string };
    };
    const nuevoSerial = json.serialNumber ?? json.pass?.serialNumber ?? serial;
    const applePass = json.applePass ?? json.pass?.applePass ?? null;
    if (nuevoSerial && nuevoSerial !== fila?.apple_serial_number) {
      await guardarSerial(datos.numeroTarjeta, nuevoSerial);
    }
    return applePass;
  } catch (e) {
    console.error("Error creando el pase de Apple Wallet con WalletWallet:", e);
    return null;
  }
}

/** Usa el certificado propio si está configurado y mantiene WalletWallet como respaldo. */
export async function upsertApplePass(datos: Datos): Promise<string | null> {
  const pasePropio = await crearPasePropio(datos);
  if (pasePropio) return pasePropio;
  if (
    process.env["APPLE_PASS_P12_BASE64"] ||
    process.env["APPLE_PASS_P12_PASSWORD"] ||
    process.env["APPLE_PASS_CERTIFICATE"] ||
    process.env["APPLE_PASS_PRIVATE_KEY"]
  ) {
    return null;
  }
  return crearPaseConWalletWallet(datos);
}
