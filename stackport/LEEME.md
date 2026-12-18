# StackPort con formularios para crear recursos

El laboratorio usa [StackPort](https://github.com/DaviReisVieira/stackport) 0.4.16 con
algunos agregados. StackPort muestra los recursos de los emuladores, pero en la mayoría
de los servicios no permite crearlos. Esta versión le agrega a la página de cada servicio
un botón **Create** con los formularios que piden los laboratorios del curso.

## Qué cambia

- Cada servicio con formularios tiene un botón **Create**. Las acciones que modifican
  algo que ya existe, como agregar una regla o cambiar una capacidad, están en el mismo
  menú, bajo **Other actions**.
- Budgets, Config y Organizations, que StackPort no lista, tienen una página propia con
  sus recursos.
- Cada formulario hace sus llamadas a AWS a través del API Explorer de StackPort, así que
  el servidor de StackPort no cambia. Funcionan con cualquier conexión: Floci,
  AWS Emulator o las que agregues en Settings.

Los servicios con formularios son EC2 (con VPC y Auto Scaling), IAM, KMS, S3, Lambda, RDS,
Secrets Manager, Elastic Load Balancing, Route 53, EventBridge, Step Functions,
CloudWatch Logs, CloudWatch, Systems Manager, CloudTrail, Organizations, Config,
CloudFormation y Budgets.

## Cómo se construye

`lab.sh iniciar` construye la imagen `aws-lab/stackport:local` la primera vez y cada vez
que cambia esta carpeta. El `Dockerfile` descarga el código de StackPort de la versión
indicada, copia encima la carpeta `cambios` y vuelve a compilar la interfaz. La imagen
final es la oficial de StackPort con esa interfaz.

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
| `components/cloudscape/create/CreateMenu.tsx` | El botón Create y la ventana de cada formulario. |
| `components/cloudscape/create/catalog/` | Los formularios de cada servicio. |
| `components/cloudscape/create/ExplorerViews.tsx` | Las páginas de Budgets, Config y Organizations. |
| `components/cloudscape/create/zip.ts` | Arma el ZIP con el código de una función Lambda. |
| `components/cloudscape/views/index.ts` | Original de StackPort, con las tres páginas nuevas registradas. |
| `pages/CloudscapeResourceBrowser.tsx` | Original de StackPort, con el botón Create en la cabecera. |

Los dos últimos son archivos de StackPort con cambios marcados con el comentario
`Nube desde cero`. Al subir de versión StackPort, hay que revisar que sigan calzando.

## Licencia

StackPort es de DaviReisVieira y se distribuye con licencia MIT; su texto está en
`LICENCIA-STACKPORT`. Los archivos de `cambios` siguen esa misma licencia.
