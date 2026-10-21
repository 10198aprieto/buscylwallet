# BusCyL Wallet

<p align="center">
  <strong>Tu tarjeta BusCyL, siempre en tu móvil.</strong>
</p>

<p align="center">
  Añade tu tarjeta de transporte BUSCYL a Google Wallet o Apple Wallet de forma sencilla, rápida y cómoda.
</p>

<p align="center">
  <a href="https://buscylwallet.es">🌐 Web oficial del proyecto</a> ·
  <a href="https://github.com/10198aprieto/buscylwallet">💻 Repositorio</a>
</p>

---

## 📱 ¿Qué es BusCyL Wallet?

**BusCyL Wallet** es un proyecto web independiente que permite convertir la tarjeta de transporte BUSCYL de Castilla y León en un pase digital para llevarla en el móvil.

La aplicación facilita la incorporación de la tarjeta a las carteras digitales de los dispositivos compatibles, evitando tener que introducir manualmente todos los datos de la tarjeta.

El proceso se realiza a través de una interfaz web accesible desde el navegador, sin necesidad de instalar una aplicación adicional para utilizar la funcionalidad principal.

🔗 **Accede a la aplicación:** [https://buscylwallet.es](https://buscylwallet.es)

> **Importante:** BusCyL Wallet es un proyecto independiente y no está afiliado, patrocinado ni respaldado oficialmente por la Junta de Castilla y León. No sustituye a los canales oficiales de gestión de la tarjeta BUSCYL.

## ✨ Características principales

- **Google Wallet:** permite generar un pase digital para dispositivos compatibles con Google Wallet.
- **Apple Wallet:** permite generar un pase digital para dispositivos compatibles con Apple Wallet.
- **Lectura de tarjetas:** procesa una fotografía de la tarjeta para reconocer el código QR y los datos necesarios.
- **Captura desde el móvil:** permite seleccionar una imagen de la galería o hacer una fotografía directamente.
- **Reconocimiento automático:** utiliza tecnologías de lectura de códigos QR y reconocimiento óptico de caracteres (OCR).
- **Revisión de datos:** permite comprobar y corregir la información reconocida antes de generar el pase.
- **Asistente telefónico con IA:** ofrece una alternativa para solicitar el pase mediante una llamada, proporcionando el número de tarjeta.
- **Interfaz web adaptable:** diseñada para utilizarse desde ordenadores, tabletas y teléfonos móviles.
- **Privacidad:** la imagen de la tarjeta se procesa en el navegador y no se envía al servidor como parte del flujo habitual de generación del pase.

## 🚀 ¿Cómo funciona?

El procedimiento habitual se divide en los siguientes pasos:

1. **Accede a la web.** Abre [buscylwallet.es](https://buscylwallet.es) desde tu dispositivo.
2. **Selecciona tu tarjeta.** Sube una fotografía desde la galería o utiliza la cámara del dispositivo.
3. **Lectura automática.** La aplicación reconoce el código QR y extrae los datos necesarios.
4. **Comprueba la información.** Revisa los datos detectados y corrige los posibles errores.
5. **Genera el pase digital.** La aplicación procesa la información necesaria para crear el pase.
6. **Añádelo a tu cartera.** Sigue el enlace correspondiente a Google Wallet o Apple Wallet y completa el proceso en el servicio compatible.

Los pasos y las opciones disponibles pueden variar según el dispositivo y la configuración de la aplicación.

### Alternativa mediante llamada

La web también ofrece un asistente telefónico con inteligencia artificial. Esta alternativa permite proporcionar el número de tarjeta mediante una llamada y recibir el pase correspondiente.

Consulta las instrucciones que aparecen en la web para utilizar esta función.

## 🔐 Privacidad y seguridad

La privacidad es una parte importante del funcionamiento de BusCyL Wallet.

- **Procesamiento local de imágenes:** la imagen de la tarjeta se procesa en el navegador.
- **Datos necesarios:** únicamente se transmiten los datos requeridos para generar el pase digital, según el flujo utilizado.
- **Credenciales protegidas:** las claves privadas y las credenciales de los servicios de generación de pases deben permanecer en el entorno seguro del servidor.
- **Uso responsable:** se recomienda utilizar la aplicación únicamente con tarjetas propias o con autorización de su titular.

La imagen original no sale del dispositivo en el flujo habitual de lectura de la tarjeta. Esto no significa que todos los datos permanezcan siempre en local: la información necesaria para crear el pase debe enviarse al servicio correspondiente.

Para conocer el tratamiento de los datos personales, consulta la política de privacidad disponible en [buscylwallet.es](https://buscylwallet.es).

## 🛠️ Tecnologías utilizadas

El proyecto utiliza tecnologías web modernas para la interfaz, el reconocimiento de la tarjeta y la generación de pases digitales.

| Componente | Tecnología |
|---|---|
| Interfaz | React y TypeScript |
| Aplicación web | TanStack Start y Vite |
| Estilos | Tailwind CSS |
| Componentes de interfaz | Radix UI / shadcn/ui |
| Lectura de códigos QR | jsQR |
| Reconocimiento de texto (OCR) | Tesseract.js |
| Servicios de backend | Supabase Edge Functions |
| Pase digital para Android | Google Wallet API |
| Herramientas de desarrollo | ESLint, Prettier y npm/Bun |
| Despliegue | Vercel |

La compatibilidad con Apple Wallet y sus mecanismos de generación de pases puede requerir servicios y configuraciones adicionales a los utilizados para Google Wallet.

## 📂 Estructura del repositorio

La estructura principal del proyecto es la siguiente:

```text
buscylwallet/
├── public/             # Recursos estáticos
├── src/                # Código de la aplicación web
├── supabase/           # Funciones de backend
├── .lovable/           # Configuración de Lovable
├── firebase.json       # Configuración de Firebase Hosting
├── vercel.json         # Configuración de Vercel
├── vite.config.ts      # Configuración de Vite
├── package.json        # Dependencias y scripts
├── bun.lock            # Archivo de bloqueo de Bun
└── README.md           # Documentación del proyecto
```

Esta estructura resume los directorios y archivos principales; el repositorio puede incluir otros archivos de configuración.

## 💻 Instalación y desarrollo local

Si deseas consultar el código, colaborar en su desarrollo o ejecutar la aplicación localmente, sigue estos pasos.

### Requisitos previos

- [Node.js](https://nodejs.org/) 20 o superior.
- npm o [Bun](https://bun.sh/).
- Un proyecto de Supabase para las funciones que requieran backend.
- Las credenciales y configuraciones necesarias para los servicios de generación de pases que quieras utilizar.

### 1. Clonar el repositorio

```bash
git clone https://github.com/10198aprieto/buscylwallet.git
cd buscylwallet
```

### 2. Instalar las dependencias

Con npm:

```bash
npm install
```

O con Bun:

```bash
bun install
```

### 3. Configurar las variables de entorno

Crea un archivo `.env` en la raíz del proyecto con las variables públicas necesarias para el frontend.

Por ejemplo, para Supabase:

```env
VITE_SUPABASE_URL=https://TU-PROYECTO.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=TU_CLAVE_PUBLICA
```

Utiliza los nombres de variables que requiera la versión actual del código.

**No publiques credenciales privadas, claves de servicio ni archivos de configuración con secretos en GitHub.** Las claves privadas de los servicios de generación de pases deben configurarse como secretos en el backend.

### 4. Iniciar el servidor de desarrollo

```bash
npm run dev
```

Abre en el navegador la dirección local que muestre la terminal.

### 5. Crear una versión de producción

```bash
npm run build
```

Para previsualizar la compilación:

```bash
npm run preview
```

## 📜 Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo. |
| `npm run build` | Genera la compilación de producción. |
| `npm run build:dev` | Genera una compilación en modo desarrollo. |
| `npm run preview` | Previsualiza la compilación. |
| `npm run lint` | Comprueba el código mediante ESLint. |
| `npm run format` | Aplica el formato mediante Prettier. |

## 🌍 Despliegue

El repositorio incluye configuración para desplegar el proyecto en plataformas compatibles.

### Vercel

1. Importa el repositorio desde GitHub en [Vercel](https://vercel.com/).
2. Configura las variables de entorno necesarias.
3. Comprueba que los servicios de backend estén correctamente configurados.
4. Ejecuta el despliegue y verifica las funciones principales.

### Supabase

Las funciones de backend deben desplegarse en el proyecto de Supabase correspondiente.

Las credenciales de los servicios externos deben guardarse mediante el sistema de secretos del proveedor. No deben incluirse directamente en el código del frontend.

Consulta la documentación de [Supabase](https://supabase.com/docs) y [Google Wallet API](https://developers.google.com/wallet) para configurar los servicios correspondientes.

## 🤝 Contribuciones

Las contribuciones que ayuden a mejorar BusCyL Wallet son bienvenidas.

Puedes colaborar mediante el siguiente procedimiento:

1. Haz un fork del repositorio.
2. Crea una rama para tus cambios.
3. Implementa y prueba las modificaciones.
4. Comprueba que el proyecto se compila correctamente.
5. Abre un Pull Request explicando los cambios realizados.

También puedes utilizar la sección de [Issues de GitHub](https://github.com/10198aprieto/buscylwallet/issues) para informar de errores o proponer mejoras.

Se recomienda no incluir fotografías reales de tarjetas, números de tarjeta, datos personales ni credenciales en las incidencias o solicitudes de cambios.

## ⚖️ Licencia

Consulta el archivo `LICENSE` del repositorio para conocer las condiciones de uso, modificación y distribución del código.

Si el repositorio todavía no contiene una licencia, los derechos de autor se mantienen y la reutilización del código no debe darse por autorizada automáticamente.

## ⚠️ Aviso legal

BusCyL Wallet es una herramienta independiente desarrollada para facilitar la incorporación de la tarjeta BUSCYL a carteras digitales compatibles.

- No es una aplicación oficial de la Junta de Castilla y León.
- No gestiona la emisión, renovación ni validez administrativa de las tarjetas BUSCYL.
- No garantiza la aceptación del pase digital en todos los dispositivos, lectores o servicios de transporte.
- La disponibilidad de las funciones depende de los servicios externos y de su configuración.

Para realizar trámites oficiales, consultar las condiciones de la tarjeta o resolver incidencias administrativas, visita la [web oficial de BUSCYL](https://www.buscyl.es/).

## 👨‍💻 Autor

Proyecto desarrollado por **Mateo Fernández Prieto**.

- **Web:** [buscylwallet.es](https://buscylwallet.es)
- **GitHub:** [10198aprieto](https://github.com/10198aprieto)
- **Repositorio:** [10198aprieto/buscylwallet](https://github.com/10198aprieto/buscylwallet)

---

<p align="center">
  Hecho para facilitar el acceso a la movilidad en Castilla y León.
</p>
