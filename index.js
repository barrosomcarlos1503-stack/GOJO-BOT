import 'dotenv/config';
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore
} from '@whiskeysockets/baileys';
import pino from 'pino';
import readline from 'node:readline';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const OWNER_NUMBER = (process.env.OWNER_NUMBER || '').replace(/\D/g, '');
let EXTRA_OWNERS = (process.env.OWNER_NUMBERS || '').split(',').map(x => x.replace(/\D/g, '')).filter(Boolean);
const OWNER_NAME = process.env.OWNER_NAME || '𝑼𝒎𝒃𝒓𝒂ᵒᶠᶜ';
const BOT_NAME = process.env.BOT_NAME || 'GOJO BOT';
let PREFIX = String(process.env.PREFIX || '.').replace(/[\\u200B-\\u200D\\uFEFF]/g, '').trim() || '.';
const REPO = 'https://github.com/barrosomcarlos1503-stack/GOJO-BOT';
const startedAt = Date.now();

if (!OWNER_NUMBER) {
  console.error('Falta OWNER_NUMBER. Copia .env.example a .env y configura el número del owner principal.');
  process.exit(1);
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = q => new Promise(resolve => rl.question(q, resolve));
const logger = pino({ level: 'silent' });

function jidNumber(jid = '') {
  return String(jid).split('@')[0].split(':')[0].replace(/\D/g, '');
}
function isPrimaryOwner(...jids) { return jids.some(jid => jid && jidNumber(jid) === OWNER_NUMBER); }
function isOwner(jid) { return isPrimaryOwner(jid) || EXTRA_OWNERS.includes(jidNumber(jid)); }
async function saveOwners() {
  await mkdir(new URL('./data/', import.meta.url), { recursive: true });
  await writeFile(new URL('./data/owners.json', import.meta.url), JSON.stringify(EXTRA_OWNERS, null, 2));
}
async function loadOwners() {
  try {
    const saved = JSON.parse(await readFile(new URL('./data/owners.json', import.meta.url), 'utf8'));
    if (Array.isArray(saved)) EXTRA_OWNERS = [...new Set([...EXTRA_OWNERS, ...saved.map(x => String(x).replace(/\D/g, '')).filter(Boolean)])];
  } catch {}
}
function formatDuration(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return [h && h + 'h', m && m + 'm', sec + 's'].filter(Boolean).join(' ');
}
function unwrapMessageContent(content = {}) {
  let current = content;
  for (let i = 0; i < 5; i++) {
    const wrapped = current.ephemeralMessage?.message
      || current.viewOnceMessage?.message
      || current.viewOnceMessageV2?.message
      || current.viewOnceMessageV2Extension?.message
      || current.documentWithCaptionMessage?.message;
    if (!wrapped) break;
    current = wrapped;
  }
  return current;
}
function getText(message) {
  const m = unwrapMessageContent(message.message || {});
  const value = m.conversation
    || m.extendedTextMessage?.text
    || m.imageMessage?.caption
    || m.videoMessage?.caption
    || m.documentMessage?.caption
    || m.buttonsResponseMessage?.selectedDisplayText
    || m.listResponseMessage?.title
    || m.templateButtonReplyMessage?.selectedDisplayText
    || '';
  return String(value).trim();
}
function getTargets(message) {
  const m = message.message || {};
  const quoted = m.extendedTextMessage?.contextInfo?.participant;
  const mentioned = m.extendedTextMessage?.contextInfo?.mentionedJid || [];
  return [...new Set([...mentioned, ...(quoted ? [quoted] : [])])];
}
function menu() {
  return `╭━━━〔 ✦ ${BOT_NAME} ✦ 〕━━━╮
┃ *El más fuerte está en línea*
┃ Prefijo: ${PREFIX}
┃ Owner: ${OWNER_NAME}
╰━━━━━━━━━━━━━━━━━━━━╯

┏━━〔 GENERAL 〕
┃ ${PREFIX}menu · ${PREFIX}ping · ${PREFIX}runtime
┃ ${PREFIX}info · ${PREFIX}owner · ${PREFIX}repo
┗━━━━━━━━━━━━━━━━━━

┏━━〔 GRUPOS · ADMIN 〕
┃ ${PREFIX}admins · ${PREFIX}tagall
┃ ${PREFIX}warn · ${PREFIX}warnings · ${PREFIX}resetwarn
┃ ${PREFIX}delete · ${PREFIX}kick
┃ ${PREFIX}promote · ${PREFIX}demote
┃ ${PREFIX}groupinfo · ${PREFIX}link · ${PREFIX}revoke
┃ ${PREFIX}open · ${PREFIX}close
┃ ${PREFIX}setsubject · ${PREFIX}setdesc
┗━━━━━━━━━━━━━━━━━━

┏━━〔 OWNER PRINCIPAL · EXCLUSIVO 〕
┃ ${PREFIX}ownerinfo · ${PREFIX}broadcast
┃ ${PREFIX}addowner · ${PREFIX}delowner · ${PREFIX}owners
┃ ${PREFIX}setprefix · ${PREFIX}groups
┃ ${PREFIX}setname · ${PREFIX}leave
┗━━━━━━━━━━━━━━━━━━

_Desarrollado por ${OWNER_NAME}_`;
}
async function startBot() {
  await loadOwners();
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const sock = makeWASocket({
    logger,
    printQRInTerminal: false,
    auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) },
    browser: [BOT_NAME, 'Chrome', '1.0.0'],
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 30000,
    defaultQueryTimeoutMs: undefined,
    markOnlineOnConnect: false,
    syncFullHistory: false
  });
  sock.ev.on('creds.update', saveCreds);

  let pairingRequested = false;
  let reconnecting = false;
  sock.ev.on('connection.update', async update => {
    const { qr, connection, lastDisconnect } = update;

    // La documentación actual de Baileys indica pedir el código al recibir el evento qr.
    if (qr && !state.creds.registered && !pairingRequested) {
      pairingRequested = true;
      try {
        const number = await ask('Número de WhatsApp para vincular (código de país + número, solo dígitos): ');
        const clean = number.replace(/\D/g, '');
        if (!/^\d{8,15}$/.test(clean)) {
          pairingRequested = false;
          throw new Error('Número inválido. Usa entre 8 y 15 dígitos con código de país.');
        }

        const code = await sock.requestPairingCode(clean);
        console.log('\n╔════════════════════════════╗');
        console.log('  CÓDIGO DE VINCULACIÓN: ' + code);
        console.log('╚════════════════════════════╝\n');
        console.log('En WhatsApp: Dispositivos vinculados → Vincular dispositivo → Vincular con número de teléfono.');
        console.log('Deja Termux abierto mientras confirmas la vinculación.');
      } catch (error) {
        pairingRequested = false;
        const status = error?.output?.statusCode || error?.statusCode;
        console.error('No se pudo generar el código:', status ? 'HTTP ' + status : '', error?.message || error);
        console.error('No solicites muchos códigos seguidos. Comprueba el número y vuelve a intentar más tarde.');
        try { sock.end(error); } catch {}
      } finally {
        rl.close();
      }
    }

    if (connection === 'open') {
      console.log('✓ ' + BOT_NAME + ' conectado correctamente.');
      if (rl) rl.close();
    }

    if (connection === 'close' && !reconnecting) {
      const status = lastDisconnect?.error?.output?.statusCode;
      if (status === DisconnectReason.loggedOut) {
        console.log('WhatsApp cerró la sesión. Elimina session/ solo si quieres volver a vincular.');
      } else if (status === 515) {
        console.log('WhatsApp solicita reiniciar la conexión después de vincular. Reiniciando...');
        reconnecting = true;
        setTimeout(() => startBot().catch(console.error), 1000);
      } else {
        console.log('Conexión cerrada (código ' + (status ?? 'desconocido') + '). Reiniciando en 5 segundos...');
        reconnecting = true;
        setTimeout(() => startBot().catch(console.error), 5000);
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    console.log('[MENSAJES] Evento recibido:', type, '| cantidad:', messages?.length || 0);
    if (type !== 'notify') return;
    for (const msg of messages) {
      try {
        if (!msg.message || msg.key.fromMe) continue;
        const chat = msg.key.remoteJid;
        if (!chat || chat === 'status@broadcast') continue;
        const sender = msg.key.participantAlt || msg.key.participant || msg.key.remoteJidAlt || chat;
        const text = getText(msg).normalize('NFKC').replace(/[\\u200B-\\u200D\\uFEFF]/g, '').trim();
        console.log('[MENSAJES] Entrante:', chat, '| texto:', text ? JSON.stringify(text.slice(0, 100)) : '(sin texto reconocido)', '| prefijo activo:', JSON.stringify(PREFIX));
        if (!text.startsWith(PREFIX)) {
          console.log('[COMANDO] Ignorado: el mensaje no empieza con el prefijo activo.');
          continue;
        }
        console.log('[COMANDO] Detectado:', text);
        const [rawCommand, ...args] = text.slice(PREFIX.length).trim().split(/\s+/);
        const command = (rawCommand || '').toLowerCase();
        const body = args.join(' ');
        const primary = isPrimaryOwner(sender, msg.key.participant, msg.key.participantAlt, msg.key.remoteJidAlt);
        const owner = isOwner(sender);
        const isGroup = chat.endsWith('@g.us');
        const reply = (value, options = {}) => sock.sendMessage(chat, { text: value, ...options }, { quoted: msg });
        let metadata = null, participants = [];
        const groupCommands = ['warn','warnings','resetwarn','delete','admins','tagall','kick','promote','demote','groupinfo','setsubject','setdesc','link','revoke','open','close'];
        if (isGroup && groupCommands.includes(command)) {
          metadata = await sock.groupMetadata(chat);
          participants = metadata.participants || [];
        }
        const senderData = participants.find(p => p.id === sender || jidNumber(p.id) === jidNumber(sender));
        const botData = participants.find(p => jidNumber(p.id) === jidNumber(sock.user.id));
        const isAdmin = Boolean(senderData?.admin || owner);
        const botAdmin = Boolean(botData?.admin);
        const targets = getTargets(msg);
        const target = targets[0] || (args[0]?.replace(/\D/g, '') ? args[0].replace(/\D/g, '') + '@s.whatsapp.net' : null);

        if (['menu','help'].includes(command)) {
          try {
            const animation = await readFile(new URL('./assets/gojo-menu.gif', import.meta.url));
            await sock.sendMessage(chat, { video: animation, gifPlayback: true, caption: menu() }, { quoted: msg });
          } catch {
            await reply(menu() + '\n\n⚠️ GIF no encontrado: coloca assets/gojo-menu.gif en el proyecto.');
          }
        }
        else if (command === 'ping') await reply('⚡ Pong! ' + BOT_NAME + ' está activo.');
        else if (command === 'runtime') await reply('⏱️ Activo durante: ' + formatDuration(Date.now() - startedAt));
        else if (command === 'info') await reply(`✦ ${BOT_NAME}\nCreador: ${OWNER_NAME}\nPrefijo: ${PREFIX}\nPlataforma: WhatsApp\nMotor: Baileys\nRepositorio: ${REPO}`);
        else if (command === 'owner') await reply('👑 Owner principal: ' + OWNER_NAME + '\nWhatsApp: https://wa.me/' + OWNER_NUMBER);
        else if (command === 'repo') await reply('📦 Código y documentación: ' + REPO);
        else if (['ownerinfo','owners','addowner','delowner','setprefix','groups','setname','leave'].includes(command) && !primary) return reply('⛔ Comando exclusivo del owner principal.');
        else if (command === 'owners') await reply('👑 OWNER PRINCIPAL\n+' + OWNER_NUMBER + '\n\nOwners adicionales:\n' + (EXTRA_OWNERS.length ? EXTRA_OWNERS.map(n => '• +' + n).join('\n') : 'Ninguno'));
        else if (command === 'addowner') {
          const number = (args[0] || '').replace(/\D/g, '');
          if (!number) return reply('Uso: ' + PREFIX + 'addowner <número internacional>');
          if (number === OWNER_NUMBER) return reply('Ese número ya es el owner principal.');
          if (EXTRA_OWNERS.includes(number)) return reply('Ese número ya es owner.');
          EXTRA_OWNERS.push(number); await saveOwners();
          await reply('✓ Owner adicional agregado: +' + number);
        }
        else if (command === 'delowner') {
          const number = (args[0] || '').replace(/\D/g, '');
          if (!number) return reply('Uso: ' + PREFIX + 'delowner <número>');
          if (number === OWNER_NUMBER) return reply('El owner principal no se puede quitar.');
          if (!EXTRA_OWNERS.includes(number)) return reply('Ese número no está en la lista de owners.');
          EXTRA_OWNERS = EXTRA_OWNERS.filter(n => n !== number); await saveOwners();
          await reply('✓ Owner adicional eliminado: +' + number);
        }
        else if (command === 'setprefix') {
          const next = args[0];
          if (!next || next.length > 3 || /\s/.test(next)) return reply('Uso: ' + PREFIX + 'setprefix <símbolo de 1 a 3 caracteres>');
          PREFIX = next; await reply('✓ Prefijo cambiado a: ' + PREFIX + '\nEl cambio dura hasta reiniciar el bot.');
        }
        else if (command === 'groups') {
          const groups = await sock.groupFetchAllParticipating();
          const entries = Object.values(groups);
          await reply('📚 GRUPOS (' + entries.length + ')\n' + (entries.map((g,i) => (i+1) + '. ' + (g.subject || 'Sin nombre')).join('\n') || 'No estoy en grupos.'));
        }
        else if (command === 'setname') {
          const name = body.trim();
          if (!name || name.length > 30) return reply('Uso: ' + PREFIX + 'setname <nombre de hasta 30 caracteres>');
          await sock.updateProfileName(name);
          await reply('✓ Nombre del perfil actualizado.');
        }
        else if (command === 'leave') {
          if (!isGroup) return reply('Usa este comando dentro del grupo que quieres abandonar.');
          await reply('Saliendo del grupo...');
          await sock.groupLeave(chat);
        }
        else if (command === 'ownerinfo') {
          if (!primary) return reply('⛔ Solo el owner principal puede usar este comando.');
          await reply(`👑 OWNER PRINCIPAL\nNombre: ${OWNER_NAME}\nNúmero configurado: +${OWNER_NUMBER}\nPrioridad: máxima`);
        }
        else if (command === 'broadcast') {
          if (!primary) return reply('⛔ Solo el owner principal puede usar broadcast.');
          if (!body) return reply('Uso: ' + PREFIX + 'broadcast <texto>');
          const groups = await sock.groupFetchAllParticipating();
          for (const groupId of Object.keys(groups)) {
            await sock.sendMessage(groupId, { text: '📢 AVISO DEL OWNER PRINCIPAL\n\n' + body });
          }
          await reply('✓ Aviso enviado a ' + Object.keys(groups).length + ' grupos.');
        }
        else if (['warn','warnings','resetwarn'].includes(command)) {
          if (!isGroup) return reply('Este comando solo funciona en grupos.');
          if (!isAdmin) return reply('⛔ Solo administradores pueden usarlo.');
          const who = targets[0] || (args[0]?.replace(/\D/g, '') ? args[0].replace(/\D/g, '') + '@s.whatsapp.net' : null);
          if (!who) return reply('Menciona al usuario o responde a uno de sus mensajes.');
          const key = jidNumber(who);
          const file = new URL('./data/warnings.json', import.meta.url);
          let records = {};
          try { records = JSON.parse(await readFile(file, 'utf8')); } catch {}
          records[chat] ||= {};
          records[chat][key] ||= 0;
          if (command === 'warn') {
            records[chat][key] += 1;
            await mkdir(new URL('./data/', import.meta.url), { recursive: true });
            await writeFile(file, JSON.stringify(records, null, 2));
            await reply('⚠️ Advertencia para @' + key + '. Total: ' + records[chat][key], { mentions: [who] });
          } else if (command === 'warnings') {
            await reply('⚠️ @' + key + ' tiene ' + records[chat][key] + ' advertencia(s).', { mentions: [who] });
          } else {
            records[chat][key] = 0;
            await mkdir(new URL('./data/', import.meta.url), { recursive: true });
            await writeFile(file, JSON.stringify(records, null, 2));
            await reply('✓ Advertencias reiniciadas para @' + key + '.', { mentions: [who] });
          }
        }
        else if (command === 'delete') {
          if (!isGroup) return reply('Este comando solo funciona en grupos.');
          if (!isAdmin) return reply('⛔ Solo administradores pueden usarlo.');
          if (!botAdmin) return reply('Necesito ser administrador para borrar mensajes.');
          const quoted = msg.message?.extendedTextMessage?.contextInfo;
          if (!quoted?.stanzaId || !quoted?.participant) return reply('Responde al mensaje del bot que quieres borrar.');
          if (jidNumber(quoted.participant) !== jidNumber(sock.user.id)) return reply('Solo puedo borrar mis propios mensajes con este comando.');
          await sock.sendMessage(chat, { delete: { remoteJid: chat, fromMe: true, id: quoted.stanzaId, participant: quoted.participant } });
        }
        else if (command === 'admins') {
          if (!isGroup) return reply('Este comando solo funciona en grupos.');
          const admins = participants.filter(p => p.admin);
          await reply('👑 ADMINISTRADORES\n' + admins.map(p => '• @' + jidNumber(p.id)).join('\n'), { mentions: admins.map(p => p.id) });
        }
        else if (command === 'tagall') {
          if (!isGroup) return reply('Este comando solo funciona en grupos.');
          if (!isAdmin) return reply('⛔ Solo administradores pueden usarlo.');
          const ids = participants.map(p => p.id);
          const message = (body ? body + '\n\n' : '') + ids.map(id => '◈ @' + jidNumber(id)).join(' ');
          await sock.sendMessage(chat, { text: message, mentions: ids }, { quoted: msg });
        }
        else if (['kick','promote','demote'].includes(command)) {
          if (!isGroup) return reply('Este comando solo funciona en grupos.');
          if (!isAdmin) return reply('⛔ Solo administradores pueden usarlo.');
          if (!botAdmin) return reply('Necesito ser administrador para realizar esa acción.');
          if (!target) return reply('Menciona o responde al mensaje del usuario.');
          if (isPrimaryOwner(target) && !primary) return reply('No puedes modificar al owner principal.');
          if (command !== 'kick' && isPrimaryOwner(target)) return reply('El owner principal no necesita cambios de rango.');
          const action = command === 'kick' ? 'remove' : command;
          await sock.groupParticipantsUpdate(chat, [target], action);
          await reply('✓ Acción realizada: ' + command + ' → @' + jidNumber(target));
        }
        else if (command === 'groupinfo') {
          if (!isGroup) return reply('Este comando solo funciona en grupos.');
          await reply(`✦ ${metadata.subject}\nID: ${chat}\nMiembros: ${participants.length}\nAdmins: ${participants.filter(p => p.admin).length}\nCreador del bot: ${OWNER_NAME}`);
        }
        else if (['setsubject','setdesc'].includes(command)) {
          if (!isGroup) return reply('Este comando solo funciona en grupos.');
          if (!isAdmin) return reply('⛔ Solo administradores pueden usarlo.');
          if (!botAdmin) return reply('Necesito ser administrador para realizar esa acción.');
          if (!body) return reply('Escribe el nuevo texto.');
          if (command === 'setsubject') await sock.groupUpdateSubject(chat, body.slice(0, 100));
          else await sock.groupUpdateDescription(chat, body.slice(0, 2048));
          await reply('✓ Información del grupo actualizada.');
        }
        else if (['link','revoke','open','close'].includes(command)) {
          if (!isGroup) return reply('Este comando solo funciona en grupos.');
          if (!isAdmin) return reply('⛔ Solo administradores pueden usarlo.');
          if (!botAdmin) return reply('Necesito ser administrador para realizar esa acción.');
          if (command === 'link') {
            const code = await sock.groupInviteCode(chat);
            await reply('🔗 https://chat.whatsapp.com/' + code);
          } else if (command === 'revoke') {
            await sock.groupRevokeInvite(chat);
            await reply('✓ Enlace de invitación restablecido.');
          } else {
            await sock.groupSettingUpdate(chat, command === 'close' ? 'announcement' : 'not_announcement');
            await reply(command === 'close' ? '🔒 Grupo cerrado para miembros.' : '🔓 Grupo abierto para todos.');
          }
        }
      } catch (error) {
        console.error('Error procesando mensaje/comando:', error?.stack || error?.message || error);
        try { await sock.sendMessage(msg.key.remoteJid, { text: '⚠️ No pude completar el comando. Revisa mis permisos y vuelve a intentarlo.' }, { quoted: msg }); } catch {}
      }
    }
  });
}

startBot().catch(error => { console.error('No se pudo iniciar GOJO BOT:', error); process.exit(1); });
