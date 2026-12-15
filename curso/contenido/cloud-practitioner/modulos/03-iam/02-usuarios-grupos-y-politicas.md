---
titulo: Usuarios, grupos y políticas
minutos: 10
---
IAM tiene cuatro piezas. Tres son identidades y la cuarta es el permiso.

| Pieza | Qué es | Credenciales |
|---|---|---|
| ==Usuario== | Una persona o una aplicación | Permanentes: contraseña, llaves de acceso |
| ==Grupo== | Un conjunto de usuarios | No tiene; solo agrupa |
| ==Rol== | Una identidad que se asume por un tiempo | Temporales |
| ==Política== | Un documento que dice qué se permite o se niega | No aplica |

## Usuarios y grupos

Un usuario nuevo no puede hacer nada. Los permisos se le dan con políticas, y lo recomendado es no dárselas una por una, sino a través de grupos: se crea un grupo por función, se le adjuntan las políticas y se agregan los usuarios.

Dos detalles que aparecen en preguntas: un usuario puede estar en varios grupos, y un grupo no puede contener otros grupos.

## Dos formas de entrar

| Acceso | Para qué | Credencial |
|---|---|---|
| A la consola web | Personas | Usuario, contraseña y MFA |
| ==Programático== | AWS CLI, SDK y aplicaciones | ==Llave de acceso==: un identificador y una llave secreta |

La llave secreta se muestra una sola vez, al crearla. Si se pierde, se crea otra.

## Cómo se lee una política

Una política es un documento JSON con una o más declaraciones:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::curso-entregas/*"
    }
  ]
}
```

- `Effect`: `Allow` para permitir o `Deny` para negar.
- `Action`: la operación, con el formato `servicio:operación`.
- `Resource`: sobre qué recurso, por su ARN.

Esta política permite leer los objetos del bucket `curso-entregas` y nada más.

## Clases de políticas

| Clase | Quién la mantiene | Ejemplo |
|---|---|---|
| Administrada por AWS | AWS | `AdministratorAccess`, `AmazonS3ReadOnlyAccess` |
| Administrada por el cliente | Tú | Una política propia que reutilizas en varios grupos |
| En línea | Tú | Pegada a una sola identidad, no se reutiliza |

Además de estas, que se adjuntan a identidades, existen las políticas ==basadas en recursos==, que se adjuntan al recurso mismo. La más conocida es la política de un bucket de S3.

## Cómo decide IAM

Ante cada petición, IAM aplica tres reglas en este orden:

1. Todo está negado por defecto. Es la ==denegación implícita==.
2. Un `Allow` en alguna política permite la acción.
3. Un `Deny` explícito gana siempre, aunque otra política permita.

::: examen
Si una pregunta muestra un usuario con una política que permite y otra que niega la misma acción, el resultado es denegado. La denegación explícita siempre gana.
:::

## Mínimo privilegio

El ==principio de mínimo privilegio== es dar solo los permisos necesarios para la tarea, y nada más. Se parte de cero y se agrega lo que haga falta, en vez de partir de todo e ir quitando.
