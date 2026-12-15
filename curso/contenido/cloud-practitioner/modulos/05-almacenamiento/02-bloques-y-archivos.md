---
titulo: Discos, archivos y respaldos
minutos: 9
---
S3 guarda objetos. Hay otros dos tipos de almacenamiento, y cada servicio responde a uno.

| Tipo | Cómo se usa | Servicio |
|---|---|---|
| Objetos | Por una API, objeto completo | Amazon S3 |
| ==Bloques== | Como un disco conectado a un servidor | Amazon EBS |
| ==Archivos== | Como una carpeta compartida en red | Amazon EFS, Amazon FSx |

## Amazon EBS

==Amazon EBS== entrega volúmenes: discos que se conectan a una instancia de EC2.

- Un volumen vive en ==una zona de disponibilidad== y se conecta a instancias de esa misma zona.
- Los datos persisten aunque la instancia se detenga.
- Una ==instantánea== es una copia del volumen en un momento dado. Se guarda en S3, es incremental y permite crear volúmenes nuevos, incluso en otra zona o región.

El ==almacén de instancias== es distinto: es un disco físico del servidor anfitrión, muy rápido pero temporal. Sus datos se pierden cuando la instancia se detiene o termina.

::: examen
«Almacenamiento persistente para una instancia» es EBS. «Almacenamiento temporal de alto rendimiento» es el almacén de instancias. «Respaldar un volumen» es una instantánea de EBS.
:::

## Amazon EFS y Amazon FSx

==Amazon EFS== es un sistema de archivos compartido para Linux. Muchas instancias, en varias zonas, lo montan al mismo tiempo, y crece y se reduce solo.

==Amazon FSx== ofrece sistemas de archivos de terceros administrados, entre ellos FSx para Windows File Server y FSx para Lustre, usado en cómputo de alto rendimiento.

::: examen
«Varias instancias Linux comparten los mismos archivos» es EFS. «Recurso compartido de Windows» es FSx para Windows File Server.
:::

## Conectar con lo que está fuera

| Servicio | Para qué |
|---|---|
| ==AWS Storage Gateway== | Que aplicaciones locales usen almacenamiento de AWS como si fuera local. Es almacenamiento híbrido |
| ==Familia AWS Snow== | Mover grandes volúmenes de datos con dispositivos físicos, cuando la red no alcanza |
| AWS DataSync | Transferir datos por red entre almacenamiento local y AWS |

AWS ya no ofrece dispositivos Snow a clientes nuevos. Hoy recomienda DataSync para transferir por red y AWS Data Transfer Terminal, un lugar físico donde se llevan los discos, para lo que no cabe por la red. El examen sigue preguntando por la familia Snow.

## Respaldos

==AWS Backup== centraliza y automatiza los respaldos de varios servicios, como EBS, RDS, DynamoDB y EFS, con planes y políticas de retención en un solo lugar.

Un respaldo permite recuperar datos; no deja funcionando un servidor caído. Para eso está ==AWS Elastic Disaster Recovery==: replica de forma continua servidores, propios o de AWS, hacia una zona de bajo costo en AWS. Si el sitio original falla, levanta los servidores replicados en minutos.

::: examen
«Recuperar un archivo borrado o una base de datos de la semana pasada» es AWS Backup. «Volver a operar en pocos minutos si cae el centro de datos completo» es Elastic Disaster Recovery.
:::

## Cómo elegir

| Necesito | Uso |
|---|---|
| Guardar archivos, respaldos o contenido estático | S3 |
| El disco de una instancia | EBS |
| Una carpeta compartida entre instancias Linux | EFS |
| Una carpeta compartida de Windows | FSx |
| Archivar por años al menor costo | S3 Glacier Deep Archive |
| Respaldar varios servicios con una sola política | AWS Backup |
| Recuperar servidores completos tras un desastre | Elastic Disaster Recovery |
