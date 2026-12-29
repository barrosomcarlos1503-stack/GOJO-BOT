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
- Node.js 20 o superior.
- Una cuenta de WhatsApp disponible para vincular.
- PC o servidor con conexión a internet y proceso Node.js activo.

## Instalación
1. Clona o descarga este repositorio.
2. Abre una terminal dentro de la carpeta.
3. Instala dependencias con `npm install`.
4. Copia `.env.example` como `.env`.
5. Edita `.env` y coloca el número del owner principal en `OWNER_NUMBER`.
6. Inicia con `npm start`.
7. En WhatsApp abre **Dispositivos vinculados → Vincular dispositivo → Vincular con número de teléfono** e introduce el código de 8 dígitos mostrado en la terminal.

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
| `.echo texto` | Repite el texto |
| `.id` | ID del chat |
| `.choose a \\| b` | Elige entre varias opciones |
| `.8ball pregunta` | Respuesta aleatoria estilo bola mágica |
| `.reverse texto` | Invierte un texto |
| `.upper texto` | Convierte a mayúsculas |
| `.lower texto` | Convierte a minúsculas |
| `.count texto` | Cuenta caracteres y palabras |

### Grupos (requieren permisos de administrador)
| Comando | Función |
|---|---|
| `.admins` | Lista administradores |
| `.tagall` | Menciona a todos |
| `.hidetag` | Menciona a todos sin desplegar una lista |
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

El bot debe ser administrador para ejecutar acciones administrativas. Los comandos `.ownerinfo`, `.broadcast`, `.addowner`, `.delowner`, `.owners`, `.setprefix`, `.groups`, `.setname` y `.leave` son exclusivos del owner principal. Los owners adicionales no pueden ejecutar esos comandos. La lista de owners adicionales se guarda en `data/owners.json`; el owner principal no puede ser eliminado. El cambio de prefijo dura hasta reiniciar el proceso. El owner principal tiene prioridad en los permisos propios del bot, pero no puede ignorar restricciones técnicas de WhatsApp.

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
