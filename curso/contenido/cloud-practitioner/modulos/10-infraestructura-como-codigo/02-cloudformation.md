---
titulo: AWS CloudFormation y sus alternativas
minutos: 9
---
==AWS CloudFormation== es el servicio de infraestructura como código de AWS. No tiene costo propio: se paga solo por los recursos que crea.

## Plantillas y pilas

- Una ==plantilla== es un archivo YAML o JSON que declara los recursos.
- Una ==pila== es el conjunto de recursos creados a partir de una plantilla. Se crea, se actualiza y se elimina como una unidad.

```yaml
AWSTemplateFormatVersion: "2010-09-09"
Parameters:
  Entorno:
    Type: String
    Default: laboratorio
Resources:
  ColaTareas:
    Type: AWS::SQS::Queue
    Properties:
      QueueName: !Sub "curso-pila-${Entorno}-tareas"
Outputs:
  UrlDeLaCola:
    Value: !Ref ColaTareas
```

`Resources` es la única sección obligatoria. `Parameters` permite reutilizar la plantilla con otros valores y `Outputs` entrega datos de lo creado.

La plantilla es ==declarativa==: dice qué debe existir, no en qué orden crearlo. CloudFormation calcula el orden y, si algo falla, deshace lo que alcanzó a crear.

## Cambiar una pila

Para modificar la infraestructura se edita la plantilla y se actualiza la pila. Un ==conjunto de cambios== muestra antes qué se va a agregar, modificar o eliminar, sin aplicarlo.

Eliminar la pila elimina todos sus recursos. Es la forma más segura de no dejar nada olvidado generando cobro.

::: examen
«Aprovisionar infraestructura de forma repetible a partir de una plantilla» es CloudFormation. La palabra «plantilla» casi siempre lo delata.
:::

## Alternativas

| Herramienta | Qué la distingue |
|---|---|
| ==AWS CDK== | Se escribe la infraestructura en un lenguaje de programación, como TypeScript o Python, y genera plantillas de CloudFormation |
| ==AWS Elastic Beanstalk== | Despliega aplicaciones web y arma la infraestructura por ti |
| Terraform y OpenTofu | Herramientas de terceros que funcionan con AWS y con otros proveedores |
| AWS SAM | Extensión de CloudFormation para aplicaciones sin servidores |

## Un SDK en la práctica

Un SDK no arma infraestructura: la usa desde la aplicación. Así se listan los buckets del laboratorio con el SDK de JavaScript:

```javascript
import { S3Client, ListBucketsCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: "us-east-1",
  endpoint: "http://localhost:4566",
  forcePathStyle: true,
  credentials: { accessKeyId: "test", secretAccessKey: "test" },
});

const respuesta = await s3.send(new ListBucketsCommand({}));
console.log(respuesta.Buckets.map((b) => b.Name));
```

::: real
Las líneas `endpoint`, `forcePathStyle` y `credentials` existen solo para apuntar al laboratorio. Contra AWS se quitan, y el SDK toma la región y las credenciales del entorno.
:::
