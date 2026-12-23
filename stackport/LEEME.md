# StackPort con formularios para crear y eliminar recursos

El laboratorio usa [StackPort](https://github.com/DaviReisVieira/stackport) 0.4.16 con
algunos agregados. StackPort muestra los recursos de los emuladores, pero en la mayoría
de los servicios no permite crearlos ni eliminarlos. Esta versión le agrega a la página de
cada servicio los botones **Create** y **Delete**, para no tener que pasar a otra consola.

## Qué cambia

- Cada servicio con formularios tiene un botón **Create**. Las acciones que modifican
  algo que ya existe, como agregar una regla o cambiar una capacidad, están en el mismo
  menú, bajo **Other actions**.
- El botón **Delete** pide elegir el recurso y escribir `delete`. SQS, SNS, Secrets Manager
  y CloudWatch Logs no lo tienen: ya eliminan desde sus propias páginas.
- Bajo la página de EC2 hay tablas con lo que StackPort no muestra: subredes, puertas de
  enlace, tablas de rutas, volúmenes, instantáneas, plantillas de lanzamiento, llaves e IP
  elásticas. ECS suma sus servicios y tareas; Elastic Load Balancing, los grupos de destino;
  y Athena, las consultas recientes.
- Athena usa el protocolo JSON 1.1, el que Floci entiende. StackPort lo llamaría con uno más
  nuevo que Floci confunde con peticiones a S3. `athena.py` lo ajusta al construir la imagen.
- Budgets, Config, Organizations, SageMaker, Aurora DSQL y Payment Cryptography, que
  StackPort no lista, tienen una página propia con sus recursos.
- Cada formulario hace sus llamadas a AWS a través del API Explorer de StackPort, así que
  el servidor de StackPort no cambia. Funcionan con cualquier conexión: Floci,
  AWS Emulator o las que agregues en Settings.

Todos los servicios que StackPort lista y Floci implementa permiten crear y eliminar.

## Qué queda fuera

- **CodeCommit y X-Ray**: Floci 2.6.0 no implementa las operaciones que usa StackPort.
- **Bedrock**: solo tiene la página para probar modelos, sin recursos que crear.

## Cómo se construye

`lab.sh iniciar` construye la imagen `aws-lab/stackport:local` la primera vez y cada vez
que cambia esta carpeta. El `Dockerfile` descarga el código de StackPort de la versión
indicada, copia encima la carpeta `cambios` y vuelve a compilar la interfaz. La imagen
final es la oficial de StackPort con esa interfaz y el ajuste de Athena.

Para construirla a mano:

```bash
docker compose build stackport
```

Si la construcción falla, por ejemplo sin conexión a internet, `lab.sh` usa la imagen
oficial de StackPort, sin los formularios, para que el laboratorio siga funcionando.

## Archivos

La carpeta `cambios` tiene la misma estructura que `ui/src` en el código de StackPort:

| Archivo | Qué es |
|---|---|
| `components/cloudscape/create/CreateMenu.tsx` | Los botones Create y Delete y sus ventanas. |
| `components/cloudscape/create/catalog/` | Los formularios de cada servicio. `remove.ts` tiene lo que se puede eliminar. |
| `components/cloudscape/create/ExplorerViews.tsx` | Las páginas de los servicios que StackPort no lista y las tablas adicionales. |
| `components/cloudscape/create/useCall.ts` | Las llamadas a AWS a través del API Explorer. |
| `components/cloudscape/create/zip.ts` | Arma el ZIP con el código de una función Lambda. |
| `components/cloudscape/views/index.ts` | Original de StackPort, con las páginas nuevas registradas. |
| `pages/CloudscapeResourceBrowser.tsx` | Original de StackPort, con los botones Create y Delete en la cabecera y las tablas adicionales. |

Los dos últimos son archivos de StackPort con cambios marcados con el comentario
`Nube desde cero`. Al subir de versión StackPort, hay que revisar que sigan calzando.

## Licencia

StackPort es de DaviReisVieira y se distribuye con licencia MIT; su texto está en
`LICENCIA-STACKPORT`. Los archivos de `cambios` siguen esa misma licencia.
