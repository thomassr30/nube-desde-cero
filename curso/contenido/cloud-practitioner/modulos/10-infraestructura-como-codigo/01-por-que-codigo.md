---
titulo: Formas de desplegar y operar en AWS
minutos: 8
---
Todo lo que hiciste en los laboratorios fue escribir comandos uno por uno. Funciona para aprender, pero no para mantener un sistema: nadie recuerda el orden, y repetirlo en otra cuenta exige hacerlo todo de nuevo.

## Las formas de interactuar con AWS

| Forma | Sirve para | Límite |
|---|---|---|
| ==Consola de administración== | Explorar y hacer tareas puntuales | Manual; no se repite igual dos veces |
| ==AWS CLI== | Automatizar con scripts | El script dice cómo hacerlo, no qué debe existir |
| ==SDK== | Usar AWS desde el código de una aplicación | Es para la aplicación, no para armar la infraestructura |
| ==Infraestructura como código== | Describir en archivos todo lo que debe existir | Hay que aprender la herramienta |

Las cuatro llaman a la misma API de AWS.

::: examen
El dominio de tecnología pide reconocer estas formas. «Acceso programático» son la CLI, los SDK y la infraestructura como código. «Tareas únicas o exploración» es la consola.
:::

## Infraestructura como código

La ==infraestructura como código== consiste en describir los recursos en archivos de texto, que se guardan en control de versiones y se aplican de forma automática.

Lo que se gana:

- **Repetibilidad.** El mismo archivo crea el mismo entorno en pruebas, en producción o en otra región.
- **Menos errores.** No depende de que alguien recuerde cada paso.
- **Historial.** Cada cambio queda registrado y se puede revisar antes de aplicarlo.
- **Velocidad.** Un entorno completo se levanta o se elimina en minutos.

## Modelos de despliegue

El examen también pregunta dónde corre la carga:

| Modelo | Descripción |
|---|---|
| En la nube | Todo en AWS |
| Híbrido | Parte en AWS y parte en instalaciones propias, conectadas por VPN o Direct Connect |
| Local | Todo en instalaciones propias, a veces con AWS Outposts |

## Conectividad

| Opción | Qué es |
|---|---|
| Internet pública | El acceso por defecto a los servicios de AWS |
| AWS VPN | Túnel cifrado sobre internet |
| AWS Direct Connect | Enlace dedicado y privado |
