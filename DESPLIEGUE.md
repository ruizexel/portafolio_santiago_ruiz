# Publicación del portafolio

Hay dos formas de publicar el portafolio: el paquete Node.js ejecuta Express (AWS Elastic Beanstalk u otro hosting) y Vercel sirve la carpeta `public/` como sitio estático con las fichas ya generadas. Las instrucciones de AWS más abajo describen el paquete Express; Vercel tiene su propia sección al final.

## Elegir el paquete

| Destino | Archivo para subir | Comando para regenerarlo |
| --- | --- | --- |
| Elastic Beanstalk Standard con Application Load Balancer | `dist/portafolio-aws.zip` | `npm run package:aws` |
| Otro hosting Node.js | `dist/portafolio-node.zip` | `npm run package:node` |

Si ya tienes el ZIP verificado, pasa a la configuración del hosting. Para regenerarlo, instala Node.js 24, npm, `zip` y `unzip`, ejecuta `npm ci` en la raíz del repositorio y usa el comando de la tabla. El proceso necesita acceso al registro npm y a un puerto local.

Cada comando compila el CSS, ejecuta las pruebas y consulta `npm audit`. Los avisos de severidad alta o crítica bloquean el empaquetado. Antes de reemplazar la entrega en `dist/`, comprueba la lista de archivos, verifica sus bytes, instala las dependencias de producción en una carpeta temporal, arranca el servidor en un puerto local libre y comprueba las rutas y el cierre con SIGTERM. Si falla, el ZIP que ya exista puede corresponder a la versión anterior.

Para volver a comprobar un ZIP contra la versión actual del repositorio, ejecuta `npm run test:package -- aws` o `npm run test:package -- node`. Para comprobar solo su integridad en Linux, usa el archivo de suma correspondiente.

```sh
(cd dist && sha256sum -c portafolio-aws.zip.sha256)
```

Sube únicamente el ZIP correspondiente. Conserva su archivo `.sha256` aparte y guarda una copia de la versión anterior. Cada [paquete lleva la aplicación en la raíz](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/applications-sourcebundle.html), sin credenciales locales, `node_modules`, pruebas, borradores ni archivos de Vercel.

## Elastic Beanstalk

1. En [Elastic Beanstalk](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/create_deploy_nodejs.container.html), elige un entorno web **Standard**, la [plataforma Node.js 24 sobre Amazon Linux 2023](https://docs.aws.amazon.com/elasticbeanstalk/latest/platforms/platforms-supported.html) y un Application Load Balancer. Revisa el costo de instancias y balanceador antes de provisionar.
2. Sube `portafolio-aws.zip` como versión de la aplicación. Beanstalk [instala las dependencias](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/nodejs-platform-dependencies.html) y el [Procfile](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/nodejs-configuration-procfile.html) inicia `node server.js`. El sitio no requiere claves de AWS ni de Vercel.
3. El archivo [`.ebextensions/portafolio.config`](.ebextensions/portafolio.config) configura `NODE_ENV=production`, [el puerto interno 5000 del proxy](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/platforms-linux-extend.proxy.html) y la [sonda del grupo de destino](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/environments-cfg-alb.html). Confirma en la consola que la configuración efectiva coincida. `GET /healthz` debe responder 200 con `{"status":"ok"}` y `Cache-Control: no-store`. Prueba también la portada y los proyectos con el hostname temporal del entorno.
4. Permite tráfico público HTTP y HTTPS solo hacia el balanceador. Restringe la entrada al proxy de las instancias al grupo de seguridad del balanceador. Mantén el puerto de Node privado. Activa registros del entorno y alertas de salud y errores 5xx.

## Otro hosting Node.js

Extrae `portafolio-node.zip` en el directorio de la aplicación, ejecuta `npm ci --omit=dev` y configura `npm start` con `NODE_ENV=production`. Usa el `PORT` que indique el proveedor. Si se omite, Express escucha en el puerto 3000. Desactiva la compilación automática de CSS para este ZIP. Configura el proxy para que pase las solicitudes a Express. Servir el directorio completo como archivos estáticos expondría código interno. Usa el certificado, el hostname de destino y los registros que indique ese proveedor.

## Activar HTTPS y conectar el dominio

1. Confirma quién administra los registros DNS. Si los servidores de nombres apuntan a Vercel, usa [Domains → tu dominio → DNS Records](https://vercel.com/docs/domains/managing-dns-records). Si apuntan a otro proveedor, edita la zona allí. Guarda los valores y TTL actuales. Conserva los MX, TXT y demás registros ajenos al sitio.
2. Solicita en AWS Certificate Manager un certificado público que cubra el dominio raíz y `www` en la misma región del balanceador. Copia los CNAME exactos que indique [la validación DNS de ACM](https://docs.aws.amazon.com/acm/latest/userguide/dns-validation.html). Evita duplicar el sufijo del dominio en el campo de nombre. Conserva esos CNAME para la renovación.
3. Cuando ACM indique que el certificado fue emitido, configura el [listener HTTPS en 443](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/configuring-https-elb.html) y la [redirección de HTTP a HTTPS](https://docs.aws.amazon.com/elasticbeanstalk/latest/dg/configuring-https-httpredirect.html) en el balanceador. El servidor envía [HSTS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Strict-Transport-Security) por un año con `includeSubDomains`. **Confirma que todos los subdominios web admitan HTTPS antes de publicar en el dominio raíz.** Si alguno sigue en HTTP, ajusta el alcance de HSTS antes de generar el ZIP definitivo.
4. Cuando el entorno esté saludable y HTTPS esté listo, reemplaza solo los registros web que entren en conflicto. Para DNS administrado por Vercel, usa la siguiente tabla. Escribe el hostname del entorno de Beanstalk sin protocolo, puerto, ruta ni barra final.

| Nombre | Tipo | Destino |
| --- | --- | --- |
| Raíz del dominio | ALIAS | Hostname del entorno de Beanstalk |
| `www` | CNAME | El mismo hostname del entorno |

## Verificar y revertir

Sustituye el dominio de ejemplo antes de ejecutar estas comprobaciones sobre tu sitio.

```sh
DOMINIO=ejemplo.com
curl -I "http://$DOMINIO/"
curl -fsS "https://$DOMINIO/healthz"
curl -fsSI "https://www.$DOMINIO/"
curl -fsSI "https://$DOMINIO/planificador-eventos"
curl -fsSI "https://$DOMINIO/kirologo"
```

Comprueba que HTTP redirija a HTTPS, que ambos nombres tengan certificado válido y que la sonda entregue el JSON esperado. Revisa CSP, HSTS y `X-Content-Type-Options` después del proxy. Abre las galerías en móvil y escritorio. Comprueba en una ventana privada que los permisos de Drive permitan ver el CV y los certificados. El formulario abre el cliente de correo mediante `mailto:`. No almacena ni envía mensajes en el servidor.

Si falla una versión, vuelve a desplegar la anterior en el mismo entorno. Si cambió el destino DNS, restaura los registros guardados y conserva el hosting anterior con HTTPS mientras vencen las cachés. Repite las comprobaciones en ambos nombres.

## Despliegue estático en Vercel (v15)

Esta versión también puede publicarse como sitio estático en Vercel, sin Express.

- `npm run build:public` compila `styles/build.css` y regenera `public/` desde las fuentes de verdad (`index.html`, `index.js`, `styles/build.css`, `data/imagenes.js`, `data/proyectos.js` y `views/proyectos/`).
- `public/` contiene la portada, `index.js`, el CSS, la sonda `healthz`, las 67 imágenes permitidas y una página `.html` por cada proyecto. Las fichas dinámicas se generan con `renderProyecto`; el Planificador se copia tal cual.
- `vercel.json` usa `outputDirectory: "public"` y `cleanUrls: true`, por eso `/planificador-eventos` sirve `public/planificador-eventos.html` sin exponer la extensión. Las rutas de destino en la configuración no llevan `.html`.
- Las cabeceras de seguridad y caché de `server.js` se replican en `vercel.json` (`no-cache` para HTML, `immutable` para CSS/JS versionados, `max-age=86400` para `/img/*`, `no-store` para `/healthz`).
- Se conservan las redirecciones 301 de `/proyectos` y `/proyectos/:slug`. `/api/:path*` redirige a `/` para que la función serverless heredada en `api/index.js` no se active en Vercel; si más adelante se borra ese archivo, la regla deja de ser necesaria.
- Hay un fallback a la portada para rutas desconocidas. A diferencia del servidor Express, esas rutas (y una imagen fuera de la allowlist) responden 200 con la portada en vez de 302 o 404; ningún archivo interno se publica porque `public/` solo contiene los archivos permitidos.

Comprobación rápida antes de publicar el preview: abrir `/`, `/healthz`, las 4 rutas de proyecto, una imagen de `/img/` y confirmar que CSS/JS cargan con `?v=15`, que `/healthz` entrega JSON y que no hay errores en consola.
