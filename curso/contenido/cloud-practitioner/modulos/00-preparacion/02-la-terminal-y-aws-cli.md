---
titulo: La terminal y AWS CLI
minutos: 9
---
AWS se maneja de tres formas, y las tres terminan llamando a la misma API:

- La ==Consola de administración de AWS==, una página web para trabajar con clics.
- La ==AWS CLI==, una herramienta de línea de comandos.
- Los ==SDK==, bibliotecas para llamar a AWS desde tu código en JavaScript, Python, Java, Go y otros lenguajes.

::: examen
Una pregunta típica describe una necesidad y pide el método de acceso. Automatizar tareas repetitivas con scripts apunta a la CLI. Integrar AWS dentro de una aplicación apunta a un SDK. El acceso por CLI y SDK se llama acceso programático y usa llaves de acceso, no contraseña.
:::

## Abrir la consola del laboratorio

En la carpeta del laboratorio ejecuta:

```bash
bash lab.sh consola
```

Se abre una terminal con AWS CLI ya configurada contra Floci. No necesitas instalar nada en tu equipo. La carpeta `trabajo/` del laboratorio aparece dentro como `/trabajo`.

## Anatomía de un comando

Todos los comandos siguen la misma forma:

```bash
aws <servicio> <operación> --parámetro valor
```

Por ejemplo, para saber con qué identidad estás trabajando:

```bash
aws sts get-caller-identity
```

La respuesta llega en JSON. Dos opciones te van a servir todo el curso:

```bash
aws sts get-caller-identity --output table
aws sts get-caller-identity --query Arn --output text
```

`--output` cambia el formato y `--query` extrae solo la parte que te interesa. Para ver qué operaciones tiene un servicio, agrega `help`:

```bash
aws s3 help
```

## La cuenta raíz del laboratorio

La consola del laboratorio parte con las llaves `test` / `test`, que actúan como la ==cuenta raíz==: pueden hacer cualquier cosa. La respuesta del comando anterior lo muestra con un ARN terminado en `:root`.

::: real
En una cuenta real el usuario raíz es el dueño de la cuenta y no se puede restringir. La recomendación de AWS es protegerlo con MFA, no crearle llaves de acceso y usarlo solo para las pocas tareas que lo exigen. El trabajo diario se hace con usuarios o roles de IAM.
:::

En el módulo 3 vas a crear tu propio usuario administrador y dejarás de usar la cuenta raíz, igual que se hace en una cuenta de verdad.

## Qué es un ARN

Casi todos los recursos de AWS tienen un nombre único llamado ==ARN==, de Amazon Resource Name. Su forma es:

```
arn:aws:servicio:región:cuenta:recurso
```

En el laboratorio la cuenta siempre es `000000000000`. Los servicios globales, como IAM, dejan la región vacía.
