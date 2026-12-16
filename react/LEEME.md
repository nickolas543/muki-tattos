# Muki Tattos — versión React

La misma landing de siempre (mismas escenas, animaciones, galería, reserva por WhatsApp y botón ★ de animaciones), ahora hecha con **React + Vite**.

## Qué cambió respecto a la versión anterior

- **Scroll suavizado** con la rueda del mouse: la página ya no salta a tirones de 100 px; se desliza con inercia.
- **Click en "Trabajos"** (y en el logo): la página se desliza sola, suave, hasta la galería. Si el usuario toca la rueda o la pantalla durante el viaje, el deslizamiento se cancela y manda el usuario.
- **HTML pre-armado** (prerender): el texto y la portada ya vienen escritos en el HTML, así que la primera imagen aparece igual de rápido que antes aunque ahora haya React.
- **Imágenes configurables**: se pueden servir desde Netlify (como ahora) o desde Amazon S3 / CloudFront cambiando una sola línea.

En celulares el scroll sigue siendo el nativo del teléfono (ya es suave y no conviene tocarlo). Con el botón ★ apagado no hay suavizado ni deslizamiento: todo es inmediato.

## Comandos (desde la carpeta `react`)

| Qué | Comando |
|---|---|
| Ver la página mientras se edita | `npm run dev` |
| Compilar | `npm run build` |
| Compilar y armar el zip para Netlify | `powershell -NoProfile -ExecutionPolicy Bypass -File armar-zip.ps1` |

El zip queda en la carpeta de arriba: `muki-tattos-sitio.zip`. Se sube a Netlify igual que antes (arrastrarlo en *Deploys*).

## Dónde se cambian las cosas

- **Textos, teléfono, Instagram, dirección, trabajos de la galería, opciones de reserva:** `src/content.js`
- **Estilos:** `src/styles.css`
- **Motor de scroll y animaciones:** `src/engine.js`
- **Imágenes:** `public/imagenes/landing/` (las miniaturas en `mini/`)

## Imágenes en S3 + CloudFront

### Forma rápida (un solo comando)

1. **Cuenta de AWS** (aws.amazon.com). Pide tarjeta para abrirla.
2. **Clave de acceso**: en la consola de AWS → IAM → Usuarios → crear un usuario con permisos `AmazonS3FullAccess` y `CloudFrontFullAccess` → *Credenciales de seguridad* → *Crear clave de acceso* (tipo "CLI").
3. **Configurar AWS CLI** en tu terminal (ya está instalado). Te pide la clave, la clave secreta, la región (`us-east-1`) y el formato (`json`). Tus claves no se comparten con nadie:
   ```
   aws configure
   ```
4. **Activar todo**: crea el bucket privado, CloudFront delante, sube las fotos, espera a que CloudFront esté activo (5 a 15 minutos), comprueba que una foto responde, escribe `.env.production` y vuelve a armar el zip:
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File activar-s3.ps1 -Bucket muki-tattos-imagenes -Region us-east-1
   ```
   El nombre del bucket tiene que ser único en todo AWS: si ya existe, probá agregándole algo (`muki-tattos-imagenes-1`). Si algo se corta, se puede correr de nuevo: lo ya creado queda anotado en `aws-recursos.json` y no se duplica.
5. **Subir el zip nuevo a Netlify.** Pesa mucho menos porque ya no lleva las fotos.

Para cambiar o agregar fotos después: copialas a `public/imagenes/landing/` y corré `subir-imagenes-s3.ps1` (abajo). Las visitas ven la foto nueva en hasta un día (es la caché).

### Paso a paso a mano

1. **Crear el bucket** en la consola de AWS (por ejemplo en `us-east-1`).
2. **Recomendado: ponerle CloudFront delante.** S3 solo, sin CloudFront, sirve desde un único lugar del mundo y suele ser *más lento* que Netlify para visitantes lejos de esa región. CloudFront lo reparte desde servidores cercanos a cada visitante.
3. **Configurar AWS CLI** (lo hacés vos, tus claves nunca se comparten): `aws configure`
4. **Subir las imágenes:**
   ```
   powershell -NoProfile -ExecutionPolicy Bypass -File subir-imagenes-s3.ps1 -Bucket NOMBRE-DEL-BUCKET -Region us-east-1
   ```
5. **Crear `.env.production`** en esta carpeta con la dirección (siempre terminada en `/`):
   ```
   VITE_IMG_BASE=https://TU-DISTRIBUCION.cloudfront.net/landing/
   ```
6. **Volver a armar el zip** con `armar-zip.ps1`. Al detectar que las imágenes están afuera, el zip sale sin la carpeta de imágenes (mucho más liviano) y la página agrega una conexión anticipada al servidor de imágenes.

Para volver a Netlify, borrá `.env.production` y armá el zip de nuevo.
