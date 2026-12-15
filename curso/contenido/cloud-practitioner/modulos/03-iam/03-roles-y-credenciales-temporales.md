---
titulo: Roles y credenciales temporales
minutos: 8
---
Un ==rol== es una identidad con permisos, pero sin contraseña ni llaves propias. Alguien lo asume y recibe credenciales ==temporales== que vencen solas. Quien entrega esas credenciales es ==AWS STS==, el servicio de tokens de seguridad.

Un rol tiene dos políticas:

- La ==política de confianza==: quién puede asumirlo.
- La política de permisos: qué puede hacer quien lo asume.

## Para qué se usan los roles

| Caso | Quién asume el rol | Ejemplo |
|---|---|---|
| Un servicio de AWS que actúa en tu nombre | El servicio | Una instancia EC2 que lee de S3, o una función Lambda que escribe en DynamoDB |
| Acceso entre cuentas | Un usuario o rol de otra cuenta | El equipo de auditoría entra a la cuenta de producción |
| Federación | Usuarios de un directorio externo | Empleados que entran con las credenciales de la empresa |
| Permisos elevados por un rato | Un usuario de la misma cuenta | Un desarrollador que asume un rol de administrador para una tarea |

::: examen
«Una aplicación en EC2 necesita acceder a S3. ¿Cuál es la forma más segura?» se responde con un rol de IAM asociado a la instancia. Guardar llaves de acceso dentro de la instancia o en el código es la respuesta incorrecta que siempre aparece entre las opciones.
:::

## Federación de identidades

La ==federación== permite que personas autenticadas por otro sistema entren a AWS sin tener un usuario de IAM. La empresa ya tiene un directorio, como Active Directory, Okta o Google Workspace; AWS confía en ese directorio y, tras el inicio de sesión, le entrega a la persona un rol con credenciales temporales.

Los estándares más usados para esa confianza son SAML 2.0, común en directorios empresariales, y OpenID Connect, común en proveedores web.

La ventaja es que las cuentas se administran en un solo lugar: cuando alguien deja la empresa, se desactiva en el directorio y pierde el acceso a AWS al mismo tiempo.

## Por qué son más seguros que las llaves

Una llave de acceso de usuario dura hasta que alguien la borra. Si se filtra, sirve indefinidamente. Las credenciales de un rol vencen en minutos u horas, y no hay nada permanente que guardar ni que rotar.

## Personas: IAM Identity Center

Para personas, AWS recomienda ==AWS IAM Identity Center==, antes llamado AWS SSO. Ofrece un solo inicio de sesión para todas las cuentas de una organización, se conecta al directorio de la empresa y entrega credenciales temporales en vez de crear un usuario de IAM por persona en cada cuenta.

| Necesidad | Servicio |
|---|---|
| Inicio de sesión único para empleados en varias cuentas | IAM Identity Center |
| Registro e inicio de sesión para los clientes de una aplicación web o móvil | Amazon Cognito |
| Conectar AWS con un Active Directory | AWS Directory Service |

::: examen
Empleados que entran a AWS es IAM Identity Center. Usuarios finales de una aplicación es Cognito. Es una confusión frecuente entre las opciones.
:::
