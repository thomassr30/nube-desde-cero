---
titulo: La infraestructura global de AWS
minutos: 9
---
Las ventajas de la lección anterior se apoyan en una red física repartida por el mundo. Tres piezas la componen.

## Regiones

Una ==región== es una zona geográfica donde AWS agrupa centros de datos, por ejemplo `us-east-1` en el norte de Virginia o `sa-east-1` en São Paulo. Las regiones están aisladas entre sí: lo que creas en una no aparece en otra, y los datos no salen de la región a menos que tú los muevas.

Para elegir región se miran cuatro cosas:

1. **Cumplimiento**: si una norma exige que los datos queden en un país, eso decide primero.
2. **Cercanía a los usuarios**: menos distancia, menos latencia.
3. **Servicios disponibles**: no todos los servicios están en todas las regiones.
4. **Precio**: el mismo servicio cuesta distinto según la región.

## Zonas de disponibilidad

Cada región tiene varias ==zonas de disponibilidad==, llamadas AZ. Una zona es uno o más centros de datos con energía, red y refrigeración propias, separados físicamente de las otras zonas y conectados a ellas con enlaces de baja latencia. Su nombre es el de la región más una letra: `us-east-1a`, `us-east-1b`.

La idea central es que un incendio o un corte de energía afecte a una zona y no a las demás. Por eso la ==alta disponibilidad== en AWS se logra repartiendo los recursos en al menos dos zonas.

::: examen
«Desplegar en varias zonas de disponibilidad» responde a alta disponibilidad dentro de una región. «Desplegar en varias regiones» responde a recuperación ante desastres o a acercarse a usuarios de otros continentes.
:::

## Puntos de borde

Los ==puntos de borde== son instalaciones más pequeñas y mucho más numerosas que las regiones, ubicadas cerca de los usuarios. Guardan copias del contenido para entregarlo con menos latencia. Los usan Amazon CloudFront, que es la red de entrega de contenido, y Amazon Route 53, que es el servicio de DNS.

## Otras formas de acercar AWS

| Opción | Qué es | Para qué sirve |
|---|---|---|
| ==Zonas locales== | Extensiones de una región instaladas en una ciudad grande, lejos de la región | Latencia de milisegundos para usuarios de esa ciudad, por ejemplo en edición de video o juegos |
| ==AWS Outposts== | Equipos de AWS instalados en tu propio centro de datos | Usar los mismos servicios y herramientas cuando los datos deben quedarse en tus instalaciones |
| ==AWS Wavelength== | Infraestructura de AWS dentro de las redes 5G de los operadores de telefonía | Aplicaciones para dispositivos móviles que necesitan latencia mínima, como vehículos conectados o realidad aumentada |

::: examen
Las tres se distinguen por dónde quedan los equipos. En una ciudad cercana a los usuarios: zonas locales. En tu propio centro de datos: Outposts. En la red 5G del operador: Wavelength.
:::

## En el laboratorio

Los emuladores no tienen infraestructura física, pero responden con los mismos nombres. En la terminal del laboratorio:

```bash
aws ec2 describe-regions --query "Regions[].RegionName" --output table
aws ec2 describe-availability-zones --query "AvailabilityZones[].ZoneName" --output text
```

::: real
La lista que muestra el emulador es fija y más corta que la real. AWS agrega regiones con el tiempo, así que el examen no pregunta cuántas hay: pregunta para qué sirve cada pieza.
:::
