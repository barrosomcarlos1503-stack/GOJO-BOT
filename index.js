import 'dotenv/config';
import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  getContentType
} from '@whiskeysockets/baileys';
import pino from 'pino';
import readline from 'node:readline';
import { readFile } from 'node:fs/promises';

const OWNER_NUMBER = (process.env.OWNER_NUMBER || '').replace(/\D/g, '');
const EXTRA_OWNERS = (process.env.OWNER_NUMBERS || '').split(',').map(x => x.replace(/\D/g, '')).filter(Boolean);
const OWNER_NAME = process.env.OWNER_NAME || '𝑼𝒎𝒃𝒓𝒂ᵒᶠᶜ';
const BOT_NAME = process.env.BOT_NAME || 'GOJO BOT';
const PREFIX = process.env.PREFIX || '.';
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
function formatDuration(ms) {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return [h && h + 'h', m && m + 'm', sec + 's'].filter(Boolean).join(' ');
}
function getText(message) {
  const m = message.message || {};
  const type = getContentType(m);
  const value = m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || m.documentMessage?.caption || '';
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
┃  *El más fuerte está en línea*
┃  Prefix: ${PREFIX}
┃  Owner: ${OWNER_NAME}
╰━━━━━━━━━━━━━━━━━━━━╯

┏━━〔 GENERAL 〕
┃ ${PREFIX}menu
┃ ${PREFIX}ping
┃ ${PREFIX}runtime
┃ ${PREFIX}info
┃ ${PREFIX}owner
┃ ${PREFIX}repo
┃ ${PREFIX}echo <texto>
┃ ${PREFIX}id
┗━━━━━━━━━━━━━━━━━━

┏━━〔 GRUPOS · ADMIN 〕
┃ ${PREFIX}admins
┃ ${PREFIX}tagall
┃ ${PREFIX}hidetag
┃ ${PREFIX}kick @usuario
┃ ${PREFIX}promote @usuario
┃ ${PREFIX}demote @usuario
┃ ${PREFIX}groupinfo
┃ ${PREFIX}link
┃ ${PREFIX}revoke
┃ ${PREFIX}open
┃ ${PREFIX}close
┗━━━━━━━━━━━━━━━━━━

┏━━〔 OWNER PRINCIPAL 〕
┃ ${PREFIX}ownerinfo
┃ ${PREFIX}broadcast <texto>
┗━━━━━━━━━━━━━━━━━━

_Desarrollado por ${OWNER_NAME}_`;
}
async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('session');
  const { version } = await fetchLatestBaileysVersion();
  const sock = makeWASocket({
    version,
    logger,
    printQRInTerminal: false,
    auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) },
    browser: [BOT_NAME, 'Chrome', '1.0.0'],
    markOnlineOnConnect: false,
    syncFullHistory: false
  });
  sock.ev.on('creds.update', saveCreds);

  if (!sock.authState.creds.registered) {
    const number = await ask('Número de WhatsApp para vincular (formato internacional, solo dígitos): ');
    const clean = number.replace(/\D/g, '');
    if (!clean) throw new Error('Número inválido.');
    await new Promise(r => setTimeout(r, 1500));
    const code = await sock.requestPairingCode(clean);
    console.log('\n╔════════════════════════════╗');
    console.log('  CÓDIGO DE VINCULACIÓN: ' + code);
    console.log('╚════════════════════════════╝\n');
    console.log('WhatsApp → Dispositivos vinculados → Vincular con número de teléfono.');
    rl.close();
  }

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') console.log('✓ ' + BOT_NAME + ' conectado correctamente.');
    if (connection === 'close') {
      const status = lastDisconnect?.error?.output?.statusCode;
      if (status !== DisconnectReason.loggedOut) {
        console.log('Conexión cerrada. Reintentando...');
        startBot().catch(console.error);
      } else {
        console.log('Sesión cerrada desde WhatsApp. Elimina session/ y vuelve a vincular.');
      }
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    for (const msg of messages) {
      try {
        if (!msg.message || msg.key.fromMe) continue;
        const chat = msg.key.remoteJid;
        if (!chat || chat === 'status@broadcast') continue;
        const sender = msg.key.participantAlt || msg.key.participant || msg.key.remoteJidAlt || chat;
        const text = getText(msg);
        if (!text.startsWith(PREFIX)) continue;
        const [rawCommand, ...args] = text.slice(PREFIX.length).trim().split(/\s+/);
        const command = (rawCommand || '').toLowerCase();
        const body = args.join(' ');
        const primary = isPrimaryOwner(sender, msg.key.participant, msg.key.participantAlt, msg.key.remoteJidAlt);
        const owner = isOwner(sender);
        const isGroup = chat.endsWith('@g.us');
        const reply = (value, options = {}) => sock.sendMessage(chat, { text: value, ...options }, { quoted: msg });
        let metadata = null, participants = [];
        if (isGroup) {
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
            await reply(menu() + '\\n\\n⚠️ GIF no encontrado: coloca assets/gojo-menu.gif en el proyecto.');
          }
        }
        else if (command === 'ping') await reply('⚡ Pong! ' + BOT_NAME + ' está activo.');
        else if (command === 'runtime') await reply('⏱️ Activo durante: ' + formatDuration(Date.now() - startedAt));
        else if (command === 'info') await reply(`✦ ${BOT_NAME}\nCreador: ${OWNER_NAME}\nPrefijo: ${PREFIX}\nPlataforma: WhatsApp\nMotor: Baileys\nRepositorio: ${REPO}`);
        else if (command === 'owner') await reply('👑 Owner principal: ' + OWNER_NAME + '\nWhatsApp: https://wa.me/' + OWNER_NUMBER);
        else if (command === 'repo') await reply('📦 Código y documentación: ' + REPO);
        else if (command === 'echo') await reply(body || 'Escribe un texto después del comando.');
        else if (command === 'id') await reply('🆔 ID del chat: ' + chat);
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
        else if (command === 'admins') {
          if (!isGroup) return reply('Este comando solo funciona en grupos.');
          const admins = participants.filter(p => p.admin);
          await reply('👑 ADMINISTRADORES\n' + admins.map(p => '• @' + jidNumber(p.id)).join('\n'), { mentions: admins.map(p => p.id) });
        }
        else if (['tagall','hidetag'].includes(command)) {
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
        console.error('Error procesando comando:', error?.message || error);
        try { await sock.sendMessage(msg.key.remoteJid, { text: '⚠️ No pude completar el comando. Revisa mis permisos y vuelve a intentarlo.' }, { quoted: msg }); } catch {}
      }
    }
  });
}

startBot().catch(error => { console.error('No se pudo iniciar GOJO BOT:', error); process.exit(1); });
