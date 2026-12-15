# Imagen de AWS Emulator, basada en el Dockerfile de la guia oficial:
# https://docs.aws.amazon.com/emulator/latest/userguide/getting-started-docker.html
# AWS no publica una imagen lista, por eso se construye aqui.
# RPM_ARCH: aarch64 en Apple Silicon y ARM; x86_64 en Intel o AMD.
FROM public.ecr.aws/amazonlinux/amazonlinux:2023-minimal
ARG RPM_ARCH=aarch64
ADD https://downloads.aws.com/aws-emulator/packages/aws-emulator/LTS/latest/aws-emulator-${RPM_ARCH}.rpm /tmp/aws-emulator.rpm
RUN rpm -i /tmp/aws-emulator.rpm && rm /tmp/aws-emulator.rpm \
 && mkdir -p /home/emulator/.aws/emulator && chown -R 1000 /home/emulator
USER 1000
ENV HOME=/home/emulator EMULATOR_BIND_ADDRESS=0.0.0.0 EMULATOR_TELEMETRY=off
EXPOSE 9297
ENTRYPOINT ["aws-emulator", "-b", "0.0.0.0"]
