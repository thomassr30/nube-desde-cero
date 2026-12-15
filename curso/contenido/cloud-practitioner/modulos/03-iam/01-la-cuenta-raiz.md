---
titulo: La cuenta raíz y el primer administrador
minutos: 7
---
==AWS Identity and Access Management==, o IAM, decide quién puede entrar a una cuenta y qué puede hacer dentro. Es un servicio global, no pertenece a ninguna región, y no tiene costo.

IAM responde dos preguntas distintas:

- ==Autenticación==: ¿quién eres? Se resuelve con una contraseña, una llave de acceso o un código de MFA.
- ==Autorización==: ¿qué puedes hacer? Se resuelve con políticas.

## El usuario raíz

Al crear una cuenta de AWS nace un único usuario, el ==usuario raíz==, asociado al correo con que se abrió la cuenta. Tiene acceso total y no se le puede restringir con políticas de IAM.

Por eso las recomendaciones para él son siempre las mismas:

1. Activarle MFA.
2. No crearle llaves de acceso; si existen, eliminarlas.
3. No usarlo para el trabajo diario.
4. Crear un usuario o rol administrador y trabajar con ese.

::: examen
«¿Cuál es la primera medida para proteger una cuenta nueva?» casi siempre se responde con activar MFA en el usuario raíz. «¿Qué no se debe hacer?» se responde con compartir sus credenciales o usarlo a diario.
:::

## Lo que solo puede hacer el usuario raíz

Unas pocas tareas no se pueden delegar. Las que conviene reconocer:

- Cambiar el correo, el nombre o la contraseña de la cuenta raíz.
- Cerrar la cuenta.
- Activar el acceso de los usuarios de IAM a la consola de facturación.
- Restablecer los permisos de IAM cuando el único administrador los perdió.

Todo lo demás, incluso administrar a los demás usuarios, se hace con una identidad de IAM.

## MFA

La ==autenticación multifactor== agrega un segundo factor a la contraseña: algo que tienes, además de algo que sabes. Puede ser una aplicación de códigos en el teléfono, una llave de seguridad física o una *passkey* guardada en el dispositivo. Si alguien roba la contraseña, no le alcanza para entrar.

::: real
El laboratorio no tiene pantalla de inicio de sesión, así que la contraseña y el MFA no se pueden practicar aquí. Las llaves `test` de la consola del laboratorio hacen el papel del usuario raíz: pueden todo. En el laboratorio de este módulo vas a crear tu administrador y dejar de usarlas, igual que en una cuenta real.
:::
