# Nube desde cero

Una plataforma de cursos para preparar las certificaciones de AWS practicando en un
laboratorio que corre en tu propio equipo, sin cuenta de AWS y sin costo. Por ahora tiene
el curso de AWS Certified Cloud Practitioner; los siguientes se suman al mismo portal y
usan el mismo laboratorio. Incluye:

- **Floci 2.6.0**: emulador principal. Guarda el estado en disco y exige permisos IAM.
- **AWS Emulator**: emulador oficial de AWS. Todo en memoria; sirve para contrastar.
- **StackPort**: la consola web de los dos emuladores, con formularios para crear recursos
  y un API Explorer. Se construye en tu equipo con los agregados del curso; ver
  [stackport/LEEME.md](stackport/LEEME.md).
- **Consola web de Floci**: la consola propia de Floci, para mirar sus recursos.
- **Portal de cursos**: el catálogo de cursos y, en cada uno, lecciones, laboratorios que
  se verifican contra los emuladores, cuestionarios y simulacro de examen.

Es un proyecto independiente. No está afiliado a Amazon Web Services ni cuenta con su
respaldo. AWS, Amazon Web Services y AWS Certified Cloud Practitioner son marcas de
Amazon.com, Inc. o sus filiales, y aquí se nombran solo para describir el contenido.

## Requisitos

- macOS o Linux. En Windows, WSL 2 con Docker Desktop.
- Docker Desktop u OrbStack instalado y abierto, con al menos 6 GB de memoria
  asignada.
- Unos 7 GB libres en disco.
- Conexión a internet la primera vez, para descargar las imágenes.

## Puesta en marcha

1. Descarga el proyecto y entra en la carpeta:

       git clone <dirección-del-repositorio> nube-desde-cero
       cd nube-desde-cero

2. Revisa que Docker responda. El comando debe mostrar dos versiones:

       docker version --format '{{.Client.Version}} {{.Server.Version}}'

3. Ejecuta el diagnóstico completo. La primera vez descarga unos 5 GB y construye
   AWS Emulator, así que el tiempo depende de tu conexión:

       bash fase0.sh --completo

   El resultado queda en `resultados/matriz.md`.

4. Deja el laboratorio limpio para empezar el curso. Pide escribir `BORRAR`:

       bash lab.sh borrar-todo

5. Inícialo:

       bash lab.sh iniciar

6. Abre http://localhost:8090 y empieza por el módulo 0.

Desde ahí, el uso diario es `bash lab.sh iniciar` al empezar y `bash lab.sh detener`
al terminar.

## Uso diario

Abre Terminal en esta carpeta.

| Comando | Qué hace |
|---|---|
| `bash lab.sh iniciar` | Levanta el laboratorio y el portal de cursos |
| `bash lab.sh detener` | Lo detiene; el estado de Floci queda guardado |
| `bash lab.sh estado` | Muestra qué está encendido y las direcciones |
| `bash lab.sh consola` | Terminal con AWS CLI contra Floci, como cuenta raíz |
| `bash lab.sh consola oficial` | Terminal con AWS CLI contra AWS Emulator |
| `bash lab.sh como ana` | Terminal con AWS CLI usando el perfil `ana` (un usuario IAM) |
| `bash lab.sh aws s3 ls` | Ejecuta un comando suelto contra Floci |
| `bash lab.sh oficial aws s3 ls` | Ejecuta un comando suelto contra AWS Emulator |
| `bash lab.sh entorno` | Variables para usar un AWS CLI o SDK instalado en tu equipo |
| `bash lab.sh reiniciar-oficial` | Reinicia AWS Emulator y aplica los puntos de control |
| `bash lab.sh borrar-todo` | Borra todo el estado; pide confirmación |
| `bash lab.sh exportar` | Guarda el laboratorio completo en un archivo para llevarlo a otro equipo |
| `bash lab.sh importar` | Restaura en otro equipo un laboratorio exportado |

No necesitas instalar AWS CLI: viene dentro del laboratorio.

## Direcciones

| Qué | Dirección |
|---|---|
| Portal de cursos | http://localhost:8090 |
| StackPort | http://localhost:8080 |
| Consola web de Floci | http://localhost:4566/_floci/ui (se abre en el puerto 4500) |
| API de Floci | http://localhost:4566 |
| API de AWS Emulator | https://127.0.0.1:9297 |
| Bases de datos de RDS | `localhost`, puertos 7001 a 7020 |

**StackPort** es la consola del laboratorio. La página de cada servicio tiene un botón
**Create** con los formularios para crear recursos: instancias, redes, buckets, tablas,
usuarios, roles, llaves, funciones, bases de datos, contenedores, pilas y presupuestos, entre
otros. Con el botón **Delete** se eliminan, siempre con una confirmación. También trae el **API Explorer**, para ejecutar cualquier operación desde un formulario, y las
conexiones para trabajar como un usuario de IAM o en AWS Emulator. La **consola web de
Floci** muestra los mismos recursos de Floci, organizados como en la consola de AWS; es
opcional y ningún laboratorio la necesita. La barra superior del portal enlaza a StackPort.

En StackPort, el selector de arriba a la derecha cambia entre `floci`, `aws-emulator` y las
conexiones que agregues en **Settings** con las llaves de un usuario de IAM.

## El portal de cursos

Abre http://localhost:8090 con el laboratorio encendido. La portada muestra los cursos
disponibles; cada uno tiene su temario, su simulacro y su propio avance.

### AWS Certified Cloud Practitioner

Son 13 módulos, del 0 al 12, que cubren los cuatro dominios del examen CLF-C02 y terminan
con un proyecto integrador.

| | |
|---|---|
| Lecciones | 35 |
| Laboratorios verificados | 14, con 65 pasos |
| Preguntas | 281, con explicación de la respuesta correcta |

Cada laboratorio se puede hacer con comandos o en la consola web: el selector de arriba
de cada laboratorio cambia las instrucciones. En modo consola todo se hace en StackPort:
los recursos se crean con su botón Create y se eliminan con Delete, las consultas se hacen en su API Explorer y
las conexiones guardan las llaves de cada usuario de IAM.

Cada módulo trae lecciones, al menos un laboratorio y un cuestionario. En los laboratorios,
el botón de verificar le pregunta al emulador si el recurso existe y muestra lo que respondió.
El simulacro reproduce las condiciones del examen real: 65 preguntas en 90 minutos con el
peso de cada dominio, 15 de ellas sin puntaje y sin identificar, preguntas en blanco que
cuentan como incorrectas, marcas para revisar, una pantalla de revisión antes de enviar y un
resultado con puntaje estimado de 100 a 1000 y la clasificación de cada dominio. El orden de
las opciones cambia en cada intento.

Las lecciones cubren todos los servicios de la lista oficial de servicios del examen
CLF-C02 y todas las tareas de su guía. Las preguntas fueron escritas para este curso
siguiendo ese temario. No son preguntas del examen real: antes de rendir, conviene
complementar con las preguntas de práctica oficiales de AWS Skill Builder.

### Avance, contenido y materiales

Los archivos que usan los laboratorios (el código de las funciones Lambda, por ejemplo)
están en `curso/materiales/`, los comparten todos los cursos y aparecen en la consola como
`/materiales`.

Tu progreso se guarda en `estado/curso/progreso.json`, separado por curso. El contenido
está en `curso/contenido/` como archivos de texto, con una carpeta por curso;
`curso/contenido/LEEME.md` explica el formato y cómo agregar un curso. Los cambios en el
contenido se ven al recargar la página, sin reiniciar nada.

## Cuenta raíz y usuarios IAM

Las llaves `test` / `test` actúan como la cuenta raíz del laboratorio: pueden hacer
todo, igual que el usuario raíz de una cuenta AWS real. Cualquier usuario IAM que
crees queda limitado por sus políticas, y Floci rechaza lo que no tenga permitido.

Para trabajar como un usuario IAM:

1. En `bash lab.sh consola`, crea el usuario y su llave de acceso.
2. Guarda la llave con `aws configure --profile <nombre>`.
3. Entra con `bash lab.sh como <nombre>`.

Los perfiles quedan en `estado/aws-cli/`.

## Qué se conserva y qué no

- **Floci**: usuarios, políticas, buckets, tablas, colas, funciones y demás recursos
  sobreviven a `detener` e `iniciar`. Las bases de datos de RDS conservan sus datos.
- **Instancias EC2**: quedan en estado `stopped` después de detener el laboratorio;
  hay que iniciarlas con `aws ec2 start-instances`.
- **Portal de cursos**: el progreso se conserva. `borrar-todo` también lo elimina.
- **AWS Emulator**: parte vacío en cada arranque y cambia sus llaves. Lo que quieras
  tener siempre ahí va en `puntos-de-control/` (ver el LEEME de esa carpeta).

## Llevar el laboratorio a otro equipo

En este equipo:

    bash lab.sh exportar

Crea un archivo `nube-desde-cero-<fecha>.tar` junto a la carpeta del laboratorio. Lleva dentro
el curso, tu avance, los usuarios y recursos de Floci, las bases de datos de RDS, los
discos de EC2, tu carpeta `trabajo/` y las imágenes de Docker. Para elegir otro destino:
`bash lab.sh exportar /ruta/archivo.tar`. El laboratorio se detiene mientras se copia.

En el otro equipo, con Docker instalado y abierto:

    tar -xf nube-desde-cero-<fecha>.tar
    cd nube-desde-cero
    bash lab.sh importar
    bash lab.sh iniciar

Con las imágenes incluidas, el otro equipo no necesita internet. El archivo pesa
alrededor de 1,5 GB más los datos que hayas creado.

- `bash lab.sh exportar --sin-imagenes` deja un archivo de pocos megabytes. El otro
  equipo descarga las imágenes al iniciar, así que necesita internet.
- **Procesador distinto.** Las imágenes de un Mac con Apple Silicon no sirven en un PC
  con Intel o AMD, ni al revés. `importar` lo detecta, omite las imágenes y avisa que
  se descargarán al iniciar. Los recursos y el avance se restauran igual. Las bases de
  datos de RDS normalmente abren sin problema en el otro procesador, pero es el único
  punto que no está garantizado: si una no arranca, recréala.
- `importar` no pisa un laboratorio que ya tenga datos. Para reemplazarlo, ejecuta antes
  `bash lab.sh borrar-todo`.
- Solo se incluyen las imágenes que el laboratorio ya usó. Si en el otro equipo usas por
  primera vez un servicio que crea contenedores, como RDS, esa imagen se descarga ahí.
- Cada disco de EBS ocupa su tamaño completo al restaurarse: uno de 1 GiB ocupa 1 GiB.
- AWS Emulator no se exporta porque no guarda nada: parte vacío y aplica los puntos
  de control, igual que siempre.
- En Windows, usa una terminal de WSL 2 con Docker Desktop.

## Carpetas

    lab.sh               comando del laboratorio
    compose.yaml         definición de los contenedores
    aws-emulator/        Dockerfile del emulador oficial
    curso/               portal de los cursos: servidor, página web, contenido y materiales
    trabajo/             tus archivos; en la consola aparece como /trabajo (git no los sube)
    puntos-de-control/   scripts que reconstruyen AWS Emulator al arrancar
    estado/              datos de los emuladores; no la edites a mano (git no la sube)
    fase0.sh y lab/      diagnóstico de compatibilidad (ver más abajo)

## Cosas que conviene saber

- Floci recibe acceso al Docker de tu equipo (`/var/run/docker.sock`). Lo necesita
  para crear los contenedores de Lambda, EC2, RDS y su consola web.
- Las consolas, las APIs y los puertos de RDS se publican solo en `127.0.0.1`.
  La excepción son las instancias EC2 lanzadas con un par de llaves: Floci publica
  su puerto SSH (2200 a 2299) en todas las interfaces de red del equipo. El acceso
  exige la llave privada, pero si estás en una red que no controlas, no lances
  instancias con par de llaves o activa el firewall.
- La base de cada instancia de RDS vive en un volumen de Docker, no en `estado/`.
- Si Docker responde `toomanyrequests`, inicia sesión con `docker login` o espera
  una hora y repite.
- `borrar-todo` elimina `estado/`, `resultados/` y los contenedores y volúmenes de
  Docker que creó Floci (etiqueta `floci=true` o nombre `floci-aws-…`). No toca
  `trabajo/` ni `puntos-de-control/`.
- Floci elimina algunos de sus contenedores al detenerse y los vuelve a crear al
  iniciar. Los datos no se pierden: están en `estado/` y en los volúmenes.

## Qué se descarga

| Imagen | Origen | Tamaño aproximado en disco |
|---|---|---|
| `floci/floci:2.6.0` | Docker Hub, proyecto Floci | 460 MB |
| `floci/floci-ui` (consola de Floci) | Docker Hub, proyecto Floci | 190 MB |
| `davireis/stackport:0.4.16` | Docker Hub, proyecto StackPort | 150 MB |
| StackPort con formularios (se construye aquí) | GitHub, npm y `public.ecr.aws` | 155 MB, más 300 MB de la construcción |
| `amazon/aws-cli:2.43.0` | Docker Hub, imagen oficial de AWS | 670 MB |
| AWS Emulator (se construye aquí) | `downloads.aws.com` y `public.ecr.aws` | 2,4 GB |
| `public.ecr.aws/lambda/python:3.12` (portal de cursos y funciones Lambda) | `public.ecr.aws`, imagen oficial de AWS | 760 MB |
| Al usar EC2 o RDS: Amazon Linux, PostgreSQL | `public.ecr.aws` y Docker Hub | 600 MB |

Las versiones están fijas para que el laboratorio funcione igual en cualquier equipo, salvo
AWS Emulator: AWS publica solo su última versión, así que se construye con la que esté
disponible al iniciar por primera vez. El kit se probó con AWS Emulator 1.0.1172, publicada
el 9 de diciembre de 2026. Si una versión posterior cambia algo, `bash fase0.sh --completo`
lo muestra en el diagnóstico. Para ver la versión que tienes:

    docker run --rm --entrypoint aws-emulator aws-lab/aws-emulator:local -v

Varios servicios cambiaron después de publicarse la guía del examen CLF-C02. Las lecciones
lo indican donde corresponde, pero las preguntas usan los nombres de la guía, que son los
que aparecen en el examen.

## Diagnóstico de compatibilidad

`bash fase0.sh` crea un recurso por cada servicio del examen Cloud Practitioner en
ambos emuladores, reinicia Floci para probar la persistencia, ejecuta pruebas de
permisos IAM y deja el resultado en `resultados/matriz.md`.

Necesita partir con el laboratorio vacío. Úsalo antes de empezar a trabajar o después
de `borrar-todo`.

| Comando | Qué hace |
|---|---|
| `bash fase0.sh` | Chequeos livianos, unos minutos |
| `bash fase0.sh --completo` | Agrega Lambda, EC2 y RDS con contenedores reales |
| `bash fase0.sh --limpio` | Borra el estado del laboratorio antes de partir; pide confirmación |

El chequeo de VPC crea la red `10.213.0.0/24`. Si usas ese rango en tu red local,
cámbialo en `lab/servicios.sh` antes de ejecutar.

## Repositorio

`.gitignore` deja fuera `estado/`, `resultados/`, el contenido de `trabajo/` y los
archivos exportados. Esas carpetas guardan tu avance y las llaves de los usuarios IAM
que crees, así que no deben subirse. Para llevar tu avance a otro equipo, usa
`bash lab.sh exportar`, no git.

## Licencia

El código se publica bajo la licencia MIT, en el archivo `LICENSE`. El contenido de los
cursos, en `curso/contenido/`, se publica bajo Creative Commons Atribución 4.0
Internacional (CC BY 4.0): puedes compartirlo y adaptarlo, también con fines comerciales,
dando crédito al autor. El detalle está en `curso/contenido/LICENCIA.md`.

Las licencias del software de terceros incluido están en `curso/LICENCIAS.txt`.
