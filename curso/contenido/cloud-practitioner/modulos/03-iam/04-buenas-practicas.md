---
titulo: Buenas prácticas y herramientas de IAM
minutos: 6
---
Las buenas prácticas de IAM son materia directa de examen. Cada una suele aparecer como la opción correcta de alguna pregunta.

## La lista

1. Proteger el usuario raíz con MFA y no usarlo a diario.
2. Aplicar el mínimo privilegio.
3. Dar permisos a través de grupos, no usuario por usuario.
4. Preferir roles y credenciales temporales antes que llaves de acceso permanentes.
5. Exigir MFA también a los usuarios con privilegios.
6. Definir una política de contraseñas: largo mínimo, complejidad y vencimiento.
7. Rotar las llaves de acceso y eliminar las que no se usan.
8. No compartir credenciales: una identidad por persona.
9. No dejar llaves de acceso en el código ni en repositorios.

## Herramientas para revisar

| Herramienta | Qué entrega |
|---|---|
| ==Informe de credenciales== | Una planilla con todos los usuarios de la cuenta y el estado de sus contraseñas, llaves y MFA |
| ==IAM Access Analyzer== | Los recursos que están compartidos con alguien externo a la cuenta, y políticas con permisos de más |
| Último acceso | Qué servicios usó de verdad cada identidad, para recortar los permisos que sobran |
| Simulador de políticas | Si una identidad puede o no ejecutar una acción, sin ejecutarla |

::: examen
«Listar todos los usuarios y si tienen MFA activado» es el informe de credenciales. «Saber si un bucket o un rol está compartido fuera de la cuenta» es IAM Access Analyzer.
:::

## IAM en el modelo de responsabilidad compartida

AWS mantiene funcionando el servicio de IAM. Todo lo que se configura dentro es del cliente: qué usuarios existen, qué permisos tienen, si usan MFA y si las llaves se rotan.
