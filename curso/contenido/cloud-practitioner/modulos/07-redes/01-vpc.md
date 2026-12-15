---
titulo: Redes privadas con Amazon VPC
minutos: 10
---
Una ==Amazon VPC== es una red privada y aislada dentro de una región de AWS. Tú defines su rango de direcciones, cómo se divide y qué entra y sale.

## Las piezas

| Pieza | Qué es |
|---|---|
| ==Subred== | Un tramo del rango de la VPC, ubicado en una sola zona de disponibilidad |
| ==Tabla de rutas== | Las reglas que dicen hacia dónde va el tráfico de una subred |
| ==Puerta de enlace de internet== | La conexión de la VPC con internet, en ambos sentidos |
| ==Puerta de enlace NAT== | Deja que las instancias de una subred privada salgan a internet sin que internet pueda iniciar conexiones hacia ellas |

## Subred pública y subred privada

No es una casilla que se marca. La diferencia está en la tabla de rutas:

- Una subred es ==pública== si su tabla de rutas envía el tráfico hacia una puerta de enlace de internet.
- Una subred es ==privada== si no tiene esa ruta.

El diseño habitual pone en subredes públicas lo que debe recibir tráfico de internet, como los balanceadores, y en subredes privadas lo que no, como las bases de datos.

::: examen
«Instancias en una subred privada necesitan descargar actualizaciones de internet» se responde con una puerta de enlace NAT. «Permitir que la VPC se comunique con internet» se responde con una puerta de enlace de internet.
:::

## Dos cortafuegos

| | ==Grupo de seguridad== | ==Lista de control de acceso de red== |
|---|---|---|
| Protege | Una instancia | Una subred completa |
| Reglas | Solo de permiso | De permiso y de denegación |
| Estado | Con estado: si la petición entra, la respuesta sale sola | Sin estado: la respuesta necesita su propia regla |
| Por defecto | Niega todo lo que entra | La predeterminada permite todo |

::: examen
«Bloquear una dirección IP específica» exige una regla de denegación, y eso solo existe en las listas de control de acceso de red. «Cortafuegos a nivel de instancia» es el grupo de seguridad.
:::

## Conectar la VPC con otras redes

| Necesidad | Servicio |
|---|---|
| Conectar dos VPC entre sí | ==Emparejamiento de VPC== |
| Conectar muchas VPC y redes locales en un punto central | ==AWS Transit Gateway== |
| Conexión cifrada con el centro de datos a través de internet | ==AWS Site-to-Site VPN== |
| Conexión privada y dedicada con el centro de datos, sin pasar por internet | ==AWS Direct Connect== |
| Acceder a servicios de AWS desde la VPC sin salir a internet | ==Puntos de enlace de VPC==, con AWS PrivateLink |
| Que una persona se conecte a la VPC desde su computador | AWS Client VPN |

::: examen
VPN y Direct Connect conectan con el centro de datos. La VPN viaja por internet, cifrada, y se instala rápido. Direct Connect es un enlace físico dedicado, con rendimiento más estable, y tarda semanas en instalarse.
:::
