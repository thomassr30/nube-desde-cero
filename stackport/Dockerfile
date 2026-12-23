# StackPort con los formularios de Nube desde cero.
#
# Parte del código de StackPort en la versión indicada, le pone encima los archivos
# de la carpeta "cambios" y vuelve a compilar su interfaz. El código del servidor de
# StackPort no cambia: la imagen final es la oficial con la interfaz nueva y con la
# definición de Athena que Floci entiende (ver athena.py).
ARG STACKPORT_VERSION=0.4.16

# La interfaz son archivos estáticos, iguales en todas las arquitecturas: se compilan
# una vez en la arquitectura del equipo que construye.
FROM --platform=$BUILDPLATFORM public.ecr.aws/docker/library/node:20-alpine AS interfaz
ARG STACKPORT_VERSION
RUN apk add --no-cache git
WORKDIR /stackport
RUN git clone --depth 1 --branch "v${STACKPORT_VERSION}" https://github.com/DaviReisVieira/stackport.git .
WORKDIR /stackport/ui
RUN npm ci --no-audit --no-fund
COPY cambios/ ./src/
RUN npm run build

FROM davireis/stackport:${STACKPORT_VERSION}
# Huella de la carpeta "cambios": lab.sh la compara para saber si hay que reconstruir.
ARG HUELLA=""
LABEL nube-desde-cero.huella="${HUELLA}"
COPY athena.py /tmp/athena.py
RUN python /tmp/athena.py && rm /tmp/athena.py
RUN rm -rf /app/ui/dist
COPY --from=interfaz /stackport/ui/dist /app/ui/dist
