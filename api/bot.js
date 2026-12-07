const { Telegraf, Markup } = require('telegraf');
const BOT_TOKEN = process.env.BOT_TOKEN; // Token Bot Management
const ADMIN_ID = parseInt(process.env.ADMIN_ID);

const UB = { A:"𝖠",B:"𝖡",C:"𝖢",D:"𝖣",E:"𝖤",F:"𝖥",G:"𝖦",H:"𝖧",I:"𝖨",J:"𝖩",K:"𝖪",L:"𝖫",M:"𝖬",N:"𝖭",O:"𝖮",P:"𝖯",Q:"𝖰",R:"𝖱",S:"𝖲",T:"𝖳",U:"𝖴",V:"𝖵",W:"𝖶",X:"𝖷",Y:"𝖸",Z:"𝖹", a:"𝖺",b:"𝖻",c:"𝖼",d:"𝖽",e:"𝖾",f:"𝖿",g:"𝗀",h:"𝗁",i:"𝗂",j:"𝗃",k:"𝗄",l:"𝗅",m:"𝗆",n:"𝗇",o:"𝗈",p:"𝗉",q:"𝗊",r:"𝗋",s:"𝗌",t:"𝗍",u:"𝗎",v:"𝗏",w:"𝗐",x:"𝗑",y:"𝗒",z:"𝗓", 0:"𝟬",1:"𝟭",2:"𝟮",3:"𝟯",4:"𝟰",5:"𝟱",6:"𝟲",7:"𝟳",8:"𝟴",9:"𝟵" };
function ubu(s){ return String(s||"").split("").map(ch=>UB[ch]||ch).join(""); }

// Data bot yang dipantau - cuma simpen token & info, BUKAN ngambil alih
const botsKelola = new Map(); // id -> {id, nama, token, username, target, targetNama, catatan}
const adminMode = new Map();

const bot = new Telegraf(BOT_TOKEN);

async function apiBot(token, method, body={}){
  try{
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
    const j = await res.json();
    return j;
  }catch(e){ return { ok:false, description: e.message }; }
}
async function getBotInfo(token){
  const j = await apiBot(token, 'getMe');
  return j.ok ? j.result : null;
}
async function autoEdit(ctx,text,kb){ try{ await ctx.editMessageText(text,{parse_mode:'HTML', disable_web_page_preview:false, ...kb}); }catch{ try{ await ctx.deleteMessage(); await ctx.reply(text,{parse_mode:'HTML', disable_web_page_preview:false, ...kb}); }catch{ await ctx.reply(text,{parse_mode:'HTML', disable_web_page_preview:false, ...kb}); } } }
function replyHtml(ctx,text,kb){ return ctx.reply(text,{parse_mode:'HTML', disable_web_page_preview:false, ...(kb||{})}); }

function mainKb(){
  let rows = [];
  let list = [...botsKelola.values()];
  for(let i=0; i<list.length; i+=2){
    let row = [Markup.button.callback(`🤖 ${list[i].nama}`, 'lihat_'+list[i].id)];
    if(list[i+1]) row.push(Markup.button.callback(`🤖 ${list[i+1].nama}`, 'lihat_'+list[i+1].id));
    rows.push(row);
  }
  rows.push([Markup.button.callback('➕ Tambah Bot Buat Dipantau','tambah_bot')]);
  rows.push([Markup.button.callback('📊 Semua Bot (Ringkasan)','semua_bot')]);
  rows.push([Markup.button.callback('🔄 Refresh Semua','refresh_semua')]);
  return Markup.inlineKeyboard(rows);
}
function detailKb(botId){
  return Markup.inlineKeyboard([
    [Markup.button.callback('👥 Lihat User / Member','user_'+botId), Markup.button.callback('📊 Statistik Bot','stat_'+botId)],
    [Markup.button.callback('🟢 Cek Status Bot','status_'+botId), Markup.button.callback('👑 Lihat Admin Grup','admin_grup_'+botId)],
    [Markup.button.callback('🔗 Set / Ganti Target Grup','set_target_'+botId), Markup.button.callback('📝 Edit Catatan','catatan_'+botId)],
    [Markup.button.callback('🗑️ Hapus Dari Pantauan','hapus_'+botId)],
    [Markup.button.callback('⬅️ Kembali','menu_utama')]
  ]);
}

bot.use(async(ctx, next)=>{
  if(ctx.chat?.type === 'private' && ctx.from?.id !== ADMIN_ID){
    if(ctx.message?.text === '/start') await ctx.reply('⛔ Bot ini khusus Admin.');
    return;
  }
  return next();
});

bot.start((ctx)=>{
  return replyHtml(ctx, `${ubu('👀 MANAGER - MODE PANTAU')}\n${ubu('Bot ini CUMA buat lihat, tidak mengganggu bot aslinya.')}\n\n${ubu('Total bot dipantau:')} ${botsKelola.size}\n${ubu('Klik bot untuk lihat user & statistiknya.')}`, mainKb());
});
bot.action('menu_utama', async(ctx)=>{ await ctx.answerCbQuery(); await autoEdit(ctx, `${ubu('👀 MANAGER - MODE PANTAU')}\n${ubu('Pilih bot:')}`, mainKb()); });

// === RINGKASAN SEMUA BOT ===
bot.action('semua_bot', async(ctx)=>{
  await ctx.answerCbQuery();
  if(botsKelola.size===0) return autoEdit(ctx, ubu(`Belum ada bot dipantau. Klik Tambah Bot.`), mainKb());
  let teks = ubu(`📊 RINGKASAN SEMUA BOT`) + '\n\n';
  for(let b of botsKelola.values()){
    let member = '-';
    if(b.target){
      const j = await apiBot(b.token, 'getChatMemberCount', { chat_id: b.target });
      if(j.ok) member = j.result.toString();
    }
    teks += `🤖 ${b.nama} (@${b.username})\n${ubu('Target:')} ${b.targetNama||b.target||'-'}\n${ubu('Member di target:')} ${member}\n${ubu('Catatan:')} ${b.catatan||'-'}\n\n`;
  }
  teks += ubu(`Mode: Hanya memantau, tidak mengganggu bot asli.`);
  await autoEdit(ctx, teks, mainKb());
});
bot.action('refresh_semua', async(ctx)=>{
  await ctx.answerCbQuery('Merefresh...');
  let teks = ubu(`🔄 REFRESH SEMUA BOT`) + '\n\n';
  for(let b of botsKelola.values()){
    const info = await getBotInfo(b.token);
    const status = info ? ubu(`🟢 AKTIF`) : ubu(`🔴 TOKEN MATI / BOT DIHAPUS`);
    teks += `• ${b.nama} - ${status}\n`;
  }
  await autoEdit(ctx, teks, mainKb());
});

// === TAMBAH BOT - CUMA MASUKIN TOKEN BUAT DIPANTAU ===
bot.action('tambah_bot', async(ctx)=>{
  await ctx.answerCbQuery();
  adminMode.set(ctx.from.id, { mode:'TAMBAH_TOKEN' });
  await replyHtml(ctx, `${ubu('➕ TAMBAH BOT BUAT DIPANTAU')}\n${ubu('Ketik TOKEN bot yang mau lu pantau.')}\n${ubu('Token dari @BotFather.')}\n${ubu('Tenang, bot asli lu TIDAK akan diambil alih, webhook-nya tidak diubah.')}\n${ubu('Ketik /batal untuk batal.')}`);
});
bot.command('batal', async(ctx)=>{ adminMode.delete(ctx.from.id); await replyHtml(ctx, ubu(`Dibatalkan.`), mainKb()); });

// === LIHAT DETAIL BOT ===
bot.action(/lihat_(.+)/, async(ctx)=>{
  const id = ctx.match[1]; const b = botsKelola.get(id);
  if(!b) return ctx.answerCbQuery('Bot tidak ditemukan');
  await ctx.answerCbQuery();
  await autoEdit(ctx, `${ubu(`🤖 ${b.nama}`)}\n${ubu('Username:')} @${b.username}\n${ubu('ID Bot:')} ${b.botId}\n${ubu('Target Grup/Channel:')} ${b.targetNama||b.target||'Belum di-set'}\n${ubu('Catatan:')} ${b.catatan||'-'}\n\n${ubu('Pilih yang mau dilihat:')}`, detailKb(id));
});

// === LIHAT USER / MEMBER PER BOT ===
bot.action(/user_(.+)/, async(ctx)=>{
  const id = ctx.match[1]; const b = botsKelola.get(id);
  await ctx.answerCbQuery('Mengambil data...');
  if(!b.target) return autoEdit(ctx, `${ubu(`Target belum di-set untuk ${b.nama}`)}\n${ubu('Klik Set Target Grup dulu, isi ID grup / channel yang dipegang bot ini.')}`, detailKb(id));

  // 1. Jumlah member di target
  const countJ = await apiBot(b.token, 'getChatMemberCount', { chat_id: b.target });
  const count = countJ.ok ? countJ.result : '?';
  // 2. Info grup/channel
  const chatJ = await apiBot(b.token, 'getChat', { chat_id: b.target });
  const chatInfo = chatJ.ok ? chatJ.result : null;
  // 3. Admin grup
  const adminJ = await apiBot(b.token, 'getChatAdministrators', { chat_id: b.target });
  let adminList = '';
  if(adminJ.ok){
    adminJ.result.slice(0,10).forEach((a,i)=>{
      const u = a.user;
      adminList += `${i+1}. @${u.username||'-'} (${u.first_name}) - ${a.status}\n`;
    });
  }

  let teks = `${ubu(`👥 USER / MEMBER - ${b.nama}`)}\n${ubu('Username Bot:')} @${b.username}\n\n`;
  teks += `${ubu('Grup/Channel:')} ${chatInfo?.title||b.target}\n${ubu('ID:')} ${b.target}\n${ubu('Tipe:')} ${chatInfo?.type||'-'}\n${ubu('Total Member:')} ${count}\n`;
  if(chatInfo?.description) teks += `${ubu('Deskripsi:')} ${chatInfo.description.slice(0,100)}\n`;
  teks += `\n${ubu('👑 ADMIN GRUP (10 teratas):')}\n${adminList||'-'}\n\n`;
  teks += `${ubu('Catatan: Telegram tidak mengizinkan lihat semua member grup secara detail (privasi). Yang bisa dilihat: total member + daftar admin + info grup. Untuk lihat user yang chat ke bot, bot aslinya harus forward daftar user-nya ke sini (opsional).')}`;
  await autoEdit(ctx, teks, detailKb(id));
});

// === STATISTIK BOT ===
bot.action(/stat_(.+)/, async(ctx)=>{
  const id = ctx.match[1]; const b = botsKelola.get(id);
  await ctx.answerCbQuery();
  const meJ = await apiBot(b.token, 'getMe');
  const whJ = await apiBot(b.token, 'getWebhookInfo');
  let whText = '-';
  if(whJ.ok){
    whText = `${ubu('Webhook URL:')} ${whJ.result.url||'Tidak ada (mode polling)'}\n${ubu('Pending Update:')} ${whJ.result.pending_update_count||0}\n${ubu('Terakhir Error:')} ${whJ.result.last_error_message||'Tidak ada'}`;
  }
  let member = '-';
  if(b.target){
    const c = await apiBot(b.token, 'getChatMemberCount', { chat_id: b.target });
    if(c.ok) member = c.result;
  }
  await autoEdit(ctx, `${ubu(`📊 STATISTIK - ${b.nama}`)}\n${ubu('Username:')} @${b.username}\n${ubu('Nama Bot:')} ${meJ.ok ? meJ.result.first_name : '-'}\n${ubu('Bisa nerima pesan:')} ${meJ.ok ? ubu('Ya') : ubu('Tidak')}\n${ubu('Member di Target:')} ${member}\n\n${whText}`, detailKb(id));
});

// === CEK STATUS BOT ===
bot.action(/status_(.+)/, async(ctx)=>{
  const id = ctx.match[1]; const b = botsKelola.get(id);
  await ctx.answerCbQuery();
  const info = await getBotInfo(b.token);
  if(!info) return autoEdit(ctx, ubu(`🔴 BOT MATI / TOKEN SALAH - ${b.nama}\nCek token di BotFather, mungkin bot dihapus / token di-revoke.`), detailKb(id));
  await autoEdit(ctx, `${ubu(`🟢 BOT AKTIF - ${b.nama}`)}\n${ubu('Username:')} @${info.username}\n${ubu('Nama:')} ${info.first_name}\n${ubu('ID:')} ${info.id}\n${ubu('Status: Bot hidup & token valid. Bot asli tetap jalan normal, tidak diganggu.')}`, detailKb(id));
});

// === LIHAT ADMIN GRUP ===
bot.action(/admin_grup_(.+)/, async(ctx)=>{
  const id = ctx.match[1]; const b = botsKelola.get(id);
  await ctx.answerCbQuery();
  if(!b.target) return autoEdit(ctx, ubu(`Target belum di-set.`), detailKb(id));
  const j = await apiBot(b.token, 'getChatAdministrators', { chat_id: b.target });
  if(!j.ok) return autoEdit(ctx, `${ubu('Gagal ambil admin.')}\n${j.description}\n${ubu('Pastikan bot anak udah jadi admin di grup itu.')}`, detailKb(id));
  let teks = ubu(`👑 ADMIN - ${b.targetNama||b.target}`) + '\n\n';
  j.result.forEach((a,i)=>{ teks += `${i+1}. @${a.user.username||'-'} - ${a.user.first_name} (${a.status})\n`; });
  await autoEdit(ctx, teks, detailKb(id));
});

// === SET TARGET / CATATAN ===
bot.action(/set_target_(.+)/, async(ctx)=>{ const id=ctx.match[1]; await ctx.answerCbQuery(); adminMode.set(ctx.from.id,{mode:'SET_TARGET', botId:id}); await replyHtml(ctx, ubu(`🔗 SET TARGET - ${botsKelola.get(id).nama}\nKetik ID grup / channel yang dipegang bot ini.\nContoh: -100123456789 atau @menfessangel`)); });
bot.action(/catatan_(.+)/, async(ctx)=>{ const id=ctx.match[1]; await ctx.answerCbQuery(); adminMode.set(ctx.from.id,{mode:'CATATAN', botId:id}); await replyHtml(ctx, ubu(`📝 CATATAN - ${botsKelola.get(id).nama}\nKetik catatan, contoh: Bot Menfes 1 - Grup Menfes Angel`)); });
bot.action(/hapus_(.+)/, async(ctx)=>{ const id=ctx.match[1]; const nama=botsKelola.get(id)?.nama; botsKelola.delete(id); await ctx.answerCbQuery(); await autoEdit(ctx, ubu(`Bot ${nama} dihapus dari pantauan. Bot aslinya tetap jalan, tidak dihapus.`), mainKb()); });

// === HANDLE TEXT ADMIN ===
bot.on('text', async(ctx)=>{
  if(ctx.from.id !== ADMIN_ID) return;
  if(ctx.chat.type !== 'private') return;
  const text = ctx.message.text;
  if(text.startsWith('/')) return;
  const mode = adminMode.get(ctx.from.id);
  if(!mode) return replyHtml(ctx, ubu(`Pilih bot dulu.`), mainKb());

  if(mode.mode==='TAMBAH_TOKEN'){
    adminMode.delete(ctx.from.id);
    await replyHtml(ctx, ubu(`Mengecek token...`));
    const info = await getBotInfo(text.trim());
    if(!info) return replyHtml(ctx, ubu(`Token salah / bot tidak ditemukan.`), mainKb());
    const id = 'bot'+(botsKelola.size+1);
    botsKelola.set(id, { id, nama: `BOT ${botsKelola.size+1} - ${info.first_name}`, token: text.trim(), username: info.username, first_name: info.first_name, botId: info.id, target:'', targetNama:'', catatan:'' });
    await replyHtml(ctx, `${ubu('✅ BOT DITAMBAH KE PANTAUAN!')}\n${ubu('Nama:')} ${info.first_name}\n${ubu('Username:')} @${info.username}\n${ubu('Bot asli TIDAK diganggu, webhook-nya tetap sama.')}\n${ubu('Sekarang klik bot ini -> Set Target Grup biar bisa lihat member-nya.')}`, mainKb());
    return;
  }
  if(mode.mode==='SET_TARGET'){
    adminMode.delete(ctx.from.id);
    const b = botsKelola.get(mode.botId);
    b.target = text.trim();
    // Coba ambil nama grupnya
    const chatJ = await apiBot(b.token, 'getChat', { chat_id: text.trim() });
    if(chatJ.ok) b.targetNama = chatJ.result.title||'';
    await replyHtml(ctx, ubu(`Target ${b.nama} = ${b.targetNama||text}`), detailKb(mode.botId));
    return;
  }
  if(mode.mode==='CATATAN'){
    adminMode.delete(ctx.from.id);
    const b = botsKelola.get(mode.botId);
    b.catatan = text.trim();
    await replyHtml(ctx, ubu(`Catatan disimpan.`), detailKb(mode.botId));
    return;
  }
});

module.exports = async(req,res)=>{
  try{
    if(req.method==='POST') await bot.handleUpdate(req.body);
    return res.status(200).send('OK');
  }catch(e){ console.error(e); return res.status(200).send('OK'); }
};
