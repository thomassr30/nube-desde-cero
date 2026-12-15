---
titulo: DNS y entrega de contenido
minutos: 8
---
Estos servicios funcionan desde los puntos de borde de AWS, cerca de los usuarios, y no dentro de una región.

## Amazon Route 53

==Amazon Route 53== es el servicio de DNS: traduce nombres como `www.ejemplo.cl` a direcciones IP. Además registra dominios y vigila el estado de los destinos.

Sus políticas de enrutamiento deciden qué respuesta dar:

| Política | Envía al usuario a |
|---|---|
| Simple | Un único destino |
| Ponderada | Varios destinos, en la proporción que indiques |
| Por latencia | La región que le responde más rápido |
| De conmutación por error | Un destino de respaldo cuando el principal falla su comprobación de estado |
| Por geolocalización | Un destino según el país o continente del usuario |

## Amazon CloudFront

==Amazon CloudFront== es la red de entrega de contenido, o CDN. Guarda copias del contenido en los puntos de borde y responde desde el más cercano a cada usuario.

- Reduce la latencia para usuarios de todo el mundo.
- Sirve contenido estático y dinámico, y suele ponerse delante de un bucket de S3 o de un balanceador.
- Se integra con AWS Shield y AWS WAF para proteger el origen.

::: examen
«Entregar contenido con baja latencia a usuarios globales» y «almacenar en caché en los puntos de borde» son CloudFront. «Traducir nombres de dominio» y «registrar un dominio» son Route 53.
:::

## AWS Global Accelerator

==AWS Global Accelerator== mejora la disponibilidad y el rendimiento de aplicaciones usando la red global de AWS en vez de internet pública. Entrega direcciones IP fijas que dirigen el tráfico al punto de enlace sano más cercano.

La diferencia con CloudFront: CloudFront guarda copias del contenido; Global Accelerator no guarda nada, solo encuentra el mejor camino.

## Amazon API Gateway

==Amazon API Gateway== publica, protege y administra API. Recibe las peticiones HTTP y las entrega a un servicio de fondo, con frecuencia una función Lambda. Es la puerta de entrada habitual de una aplicación sin servidores.

## Cómo encajan

Un usuario escribe la dirección de una aplicación. Route 53 resuelve el nombre. CloudFront entrega desde el borde lo que tiene en caché y pide el resto al origen. El origen es un balanceador en subredes públicas, que reparte el tráfico entre instancias en subredes privadas.
