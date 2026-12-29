# ⚡ GOJO BOT

> Bot multiuso para WhatsApp, inspirado en Satoru Gojo. Creado por **𝑼𝒎𝒃𝒓𝒂ᵒᶠᶜ**.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js)
![Baileys](https://img.shields.io/badge/WhatsApp-Baileys-25D366?logo=whatsapp)

## Características
- Vinculación con código de 8 dígitos.
- Sesión persistente en la carpeta local `session/`.
- Menú con GIF animado de Satoru Gojo (`assets/gojo-menu.gif`).
- Comandos generales y herramientas para grupos.
- Jerarquía: **owner principal → owners adicionales → admins de grupo → usuarios**.
- Prefijo configurable (por defecto `.`).

## Owner principal
El nombre público del creador es **𝑼𝒎𝒃𝒓𝒂ᵒᶠᶜ**. La autorización real se verifica mediante el número de WhatsApp configurado en `OWNER_NUMBER`, no por el nombre de perfil. WhatsApp permite cambiar nombres, así que no son una identidad segura.

En el archivo `.env` configura el número internacional sin `+`, espacios ni guiones. Ejemplo ficticio: `59170000000`. No compartas el archivo `.env` ni la carpeta `session/`.

## Requisitos
- Termux actualizado en Android.
- Node.js 20 o superior (`node -v`).
- Una cuenta de WhatsApp disponible para vincular.
- Conexión a internet; Termux debe permanecer activo para que el bot funcione.

## Instalación
1. Instala Termux desde una fuente confiable y abre la terminal.
2. Actualiza paquetes: `pkg update && pkg upgrade`.
3. Instala Git y Node.js: `pkg install git nodejs-lts`.
4. Clona el repositorio: `git clone https://github.com/barrosomcarlos1503-stack/GOJO-BOT.git`.
5. Entra a la carpeta: `cd GOJO-BOT`.
6. Instala dependencias: `npm install`.
7. Crea la configuración: `cp .env.example .env`.
8. Edita `.env` con `nano .env` y coloca el número del owner principal en `OWNER_NUMBER` (internacional, solo dígitos). Guarda con Ctrl+O, Enter y sal con Ctrl+X.
9. Inicia: `npm start`.
10. En WhatsApp abre **Dispositivos vinculados → Vincular dispositivo → Vincular con número de teléfono** e introduce el código de 8 dígitos mostrado en Termux.

La sesión queda guardada en `session/` y el bot intentará reconectarse cuando se reinicie. Para que el menú muestre la animación, guarda el archivo `gojo-menu.gif` dentro de la carpeta `assets/`.

## Configuración (.env)
| Variable | Descripción |
|---|---|
| `OWNER_NUMBER` | Número del owner principal, internacional y solo dígitos (obligatorio) |
| `OWNER_NUMBERS` | Owners adicionales separados por coma |
| `OWNER_NAME` | Nombre mostrado del creador |
| `BOT_NAME` | Nombre del bot |
| `PREFIX` | Prefijo de comandos |

## Comandos

### Generales
| Comando | Función |
|---|---|
| `.menu`, `.help` | Menú de comandos |
| `.ping` | Comprueba que el bot responde |
| `.runtime` | Tiempo activo |
| `.info` | Información del bot |
| `.owner` | Contacto del owner principal |
| `.repo` | Enlace al repositorio |


### Grupos (requieren permisos de administrador)
| Comando | Función |
|---|---|
| `.admins` | Lista administradores |
| `.tagall` | Menciona a todos |
| `.warn @usuario` | Registra una advertencia |
| `.warnings @usuario` | Consulta advertencias |
| `.resetwarn @usuario` | Reinicia advertencias |
| `.delete` | Borra un mensaje del bot citado (bot admin) |
| `.kick @usuario` | Retira a un miembro |
| `.promote @usuario` | Promueve a administrador |
| `.demote @usuario` | Quita el rol de administrador |
| `.groupinfo` | Información del grupo |
| `.link` | Obtiene enlace de invitación |
| `.revoke` | Restablece enlace de invitación |
| `.open` | Abre el grupo a todos |
| `.close` | Limita mensajes a administradores |
| `.setsubject texto` | Cambia el nombre del grupo |
| `.setdesc texto` | Cambia la descripción del grupo |

### Owner principal
| Comando | Función |
|---|---|
| `.ownerinfo` | Datos de configuración del owner principal |
| `.broadcast texto` | Envía un aviso a los grupos donde está el bot |
| `.addowner número` | Agrega un owner adicional |
| `.delowner número` | Quita un owner adicional |
| `.owners` | Lista owner principal y adicionales |
| `.setprefix símbolo` | Cambia el prefijo durante la sesión actual |
| `.groups` | Lista los grupos donde está el bot |
| `.setname nombre` | Cambia el nombre del perfil de WhatsApp |
| `.leave` | Hace que el bot salga del grupo actual |

El bot debe ser administrador para ejecutar acciones administrativas. Los comandos `.ownerinfo`, `.broadcast`, `.addowner`, `.delowner`, `.owners`, `.setprefix`, `.groups`, `.setname` y `.leave` son exclusivos del owner principal. Los owners adicionales no pueden ejecutar esos comandos. La lista de owners adicionales se guarda localmente en `data/owners.json` (excluido de Git); el owner principal no puede ser eliminado. El cambio de prefijo dura hasta reiniciar el proceso. El owner principal tiene prioridad en los permisos propios del bot, pero no puede ignorar restricciones técnicas de WhatsApp.

## Uso en Termux
Mantén Termux abierto mientras el bot esté funcionando. Para evitar que Android suspenda el proceso, desactiva la optimización de batería para Termux y, si hace falta, usa `termux-wake-lock`. Para detener el bot, pulsa `Ctrl+C`. No publiques `session/`, `.env` ni códigos de vinculación.

## Seguridad
- Nunca publiques códigos de vinculación, `.env` o `session/`.
- No uses la sesión en dispositivos o servidores que no controles.
- El owner se verifica por número/JID configurado, nunca por nombre de perfil.
- Usa los comandos de grupo solo con autorización y respeta las normas de WhatsApp.
- Proyecto independiente, no afiliado a WhatsApp ni a Jujutsu Kaisen.

## Solución de problemas
- **No sale el código:** verifica `OWNER_NUMBER` y que el número de vinculación esté en formato internacional solo con dígitos.
- **Owner no reconocido:** confirma que `OWNER_NUMBER` coincide con el número de la cuenta que ejecuta los comandos.
- **Comando de grupo falla:** revisa que el bot sea administrador y que el ejecutor tenga permiso.
- **Sesión inválida:** cierra el proceso, elimina `session/` y vuelve a vincular.

## Licencia
MIT. Consulta [LICENSE](LICENSE).

---
<div align="center">**GOJO BOT** · The strongest assistant · **𝑼𝒎𝒃𝒓𝒂ᵒᶠᶜ**</div>
