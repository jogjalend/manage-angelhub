const { Telegraf, Markup } = require('telegraf');
const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_ID = parseInt(process.env.ADMIN_ID);

const UB = { A:"𝖠",B:"𝖡",C:"𝖢",D:"𝖣",E:"𝖤",F:"𝖥",G:"𝖦",H:"𝖧",I:"𝖨",J:"𝖩",K:"𝖪",L:"𝖫",M:"𝖬",N:"𝖭",O:"𝖮",P:"𝖯",Q:"𝖰",R:"𝖱",S:"𝖲",T:"𝖳",U:"𝖴",V:"𝖵",W:"𝖶",X:"𝖷",Y:"𝖸",Z:"𝖹", a:"𝖺",b:"𝖻",c:"𝖼",d:"𝖽",e:"𝖾",f:"𝖿",g:"𝗀",h:"𝗁",i:"𝗂",j:"𝗃",k:"𝗄",l:"𝗅",m:"𝗆",n:"𝗇",o:"𝗈",p:"𝗉",q:"𝗊",r:"𝗋",s:"𝗌",t:"𝗍",u:"𝗎",v:"𝗏",w:"𝗐",x:"𝗑",y:"𝗒",z:"𝗓", 0:"𝟬",1:"𝟭",2:"𝟮",3:"𝟯",4:"𝟰",5:"𝟱",6:"𝟲",7:"𝟳",8:"𝟴",9:"𝟵" };
function ubu(s){ return String(s||"").split("").map(ch=>UB[ch]||ch).join(""); }

const botsKelola = new Map();
const adminMode = new Map();
const bot = new Telegraf(BOT_TOKEN);

async function apiBot(token, method, body={}){
  try{ const r=await fetch(`https://api.telegram.org/bot${token}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}); return await r.json(); }catch(e){ return {ok:false,description:e.message}; }
}
async function getBotInfo(token){ const j=await apiBot(token,'getMe'); return j.ok?j.result:null; }

// EDIT TEXT BIAR GAK NUMPUK
async function edit(ctx,text,kb){ try{ await ctx.editMessageText(text,{parse_mode:'HTML',disable_web_page_preview:true,...kb}); }catch{ try{ await ctx.deleteMessage(); await ctx.reply(text,{parse_mode:'HTML',disable_web_page_preview:true,...kb}); }catch{ await ctx.reply(text,{parse_mode:'HTML',disable_web_page_preview:true,...kb}); } } }
function say(ctx,text,kb){ return ctx.reply(text,{parse_mode:'HTML',disable_web_page_preview:true,...(kb||{})}); }

function menuUtama(){
  let rows=[];
  let list=[...botsKelola.values()];
  for(let i=0;i<list.length;i+=2){
    let row=[Markup.button.callback(`${list[i].nama}`, 'bot_'+list[i].id)];
    if(list[i+1]) row.push(Markup.button.callback(`${list[i+1].nama}`, 'bot_'+list[i+1].id));
    rows.push(row);
  }
  rows.push([Markup.button.callback('➕ Tambah Bot','tambah_bot')]);
  rows.push([Markup.button.callback('📊 Ringkasan Semua','semua')]);
  rows.push([Markup.button.callback('🔄 Refresh Semua','refresh')]);
  return Markup.inlineKeyboard(rows);
}
function menuBot(botId, page=1){
  if(page===1) return Markup.inlineKeyboard([
    [Markup.button.callback('👥 Member Grup Target','member_'+botId), Markup.button.callback('👑 Admin Grup','admingrup_'+botId)],
    [Markup.button.callback('📊 Statistik','stat_'+botId), Markup.button.callback('🟢 Status Bot','status_'+botId)],
    [Markup.button.callback('➡️ Halaman 2','botpage_'+botId+'_2')],
    [Markup.button.callback('⬅️ Kembali','menu')]
  ]);
  if(page===2) return Markup.inlineKeyboard([
    [Markup.button.callback('🔗 Set Target Grup','settarget_'+botId), Markup.button.callback('📝 Catatan','catatan_'+botId)],
    [Markup.button.callback('ℹ️ Info Bot','info_'+botId)],
    [Markup.button.callback('⬅️ Hal 1','botpage_'+botId+'_1'), Markup.button.callback('➡️ Hal 3','botpage_'+botId+'_3')],
    [Markup.button.callback('⬅️ Kembali','menu')]
  ]);
  return Markup.inlineKeyboard([
    [Markup.button.callback('🔄 Refresh','bot_'+botId), Markup.button.callback('🗑️ Hapus','hapus_'+botId)],
    [Markup.button.callback('⬅️ Hal 2','botpage_'+botId+'_2')],
    [Markup.button.callback('⬅️ Kembali','menu')]
  ]);
}
function teksBot(b){ return `${ubu(b.nama)}\n@${b.username}\n${ubu('Target:')} ${b.targetNama||b.target||'-'}\n${ubu('Catatan:')} ${b.catatan||'-'}`; }

bot.use(async(ctx,next)=>{ if(ctx.chat?.type==='private' && ctx.from?.id!==ADMIN_ID){ if(ctx.message?.text==='/start') await ctx.reply('⛔ Khusus Admin.'); return; } return next(); });
bot.start(async(ctx)=>{ await say(ctx, `${ubu('👀 MANAGER - MODE PANTAU')}\n${ubu('Total bot:')} ${botsKelola.size}\n${ubu('Bot anak tidak diganggu sama sekali.')}`, menuUtama()); });
bot.action('menu', async(ctx)=>{ await ctx.answerCbQuery(); await edit(ctx, `${ubu('👀 MANAGER - MODE PANTAU')}\n${ubu('Pilih bot:')}`, menuUtama()); });
bot.action('tambah_bot', async(ctx)=>{ await ctx.answerCbQuery(); adminMode.set(ctx.from.id,{mode:'TAMBAH'}); await say(ctx, ubu(`➕ TAMBAH BOT\nKetik token bot dari @BotFather.`)); });
bot.command('batal', async(ctx)=>{ adminMode.delete(ctx.from.id); await say(ctx, ubu(`Dibatalkan.`), menuUtama()); });
bot.action(/bot_(.+)/, async(ctx)=>{ const b=botsKelola.get(ctx.match[1]); if(!b) return ctx.answerCbQuery('Tidak ditemukan'); await ctx.answerCbQuery(); await edit(ctx, teksBot(b), menuBot(b.id,1)); });
bot.action(/botpage_(.+)_(\d+)/, async(ctx)=>{ const b=botsKelola.get(ctx.match[1]); await ctx.answerCbQuery(); await edit(ctx, teksBot(b), menuBot(b.id, parseInt(ctx.match[2]))); });
bot.action('semua', async(ctx)=>{ await ctx.answerCbQuery(); if(botsKelola.size===0) return edit(ctx, ubu(`Belum ada bot.`), menuUtama()); let t=ubu(`📊 RINGKASAN`)+'\n\n'; for(let b of botsKelola.values()){ t+=`${b.nama} (@${b.username})\n${ubu('Target:')} ${b.targetNama||b.target||'-'}\n${ubu('Catatan:')} ${b.catatan||'-'}\n\n`; } await edit(ctx,t, menuUtama()); });
bot.action('refresh', async(ctx)=>{ await ctx.answerCbQuery('Merefresh...'); let t=ubu(`🔄 REFRESH`)+'\n\n'; for(let b of botsKelola.values()){ const info=await getBotInfo(b.token); t+=`• ${b.nama} - ${info?ubu('🟢 AKTIF'):ubu('🔴 MATI')}\n`; } await edit(ctx,t, menuUtama()); });
bot.action(/member_(.+)/, async(ctx)=>{ const b=botsKelola.get(ctx.match[1]); await ctx.answerCbQuery('Mengambil...'); if(!b.target) return edit(ctx, ubu(`Target belum di-set untuk ${b.nama}\nKlik Set Target Grup dulu.`), menuBot(b.id,1)); const cj=await apiBot(b.token,'getChat',{chat_id:b.target}); const countJ=await apiBot(b.token,'getChatMemberCount',{chat_id:b.target}); let t=`${ubu(`👥 MEMBER GRUP - ${b.nama}`)}\n${ubu('Grup:')} ${cj.ok?cj.result.title:b.target}\n${ubu('ID:')} ${b.target}\n${ubu('Tipe:')} ${cj.ok?cj.result.type:'-'}\n${ubu('Total Member:')} ${countJ.ok?countJ.result:'?'}\n\n${ubu('Ini member grup target, bukan user yang chat ke bot.')}`; await edit(ctx,t, menuBot(b.id,1)); });
bot.action(/admingrup_(.+)/, async(ctx)=>{ const b=botsKelola.get(ctx.match[1]); await ctx.answerCbQuery(); if(!b.target) return edit(ctx, ubu(`Target belum di-set.`), menuBot(b.id,1)); const j=await apiBot(b.token,'getChatAdministrators',{chat_id:b.target}); if(!j.ok) return edit(ctx, `${ubu('Gagal ambil admin.')}\n${j.description}`, menuBot(b.id,1)); let t=ubu(`👑 ADMIN GRUP - ${b.nama}`)+'\n\n'; j.result.forEach((a,i)=>{ t+=`${i+1}. @${a.user.username||'-'} - ${a.user.first_name} (${a.status})\n`; }); await edit(ctx,t, menuBot(b.id,1)); });
bot.action(/stat_(.+)/, async(ctx)=>{ const b=botsKelola.get(ctx.match[1]); await ctx.answerCbQuery(); const wh=await apiBot(b.token,'getWebhookInfo'); let whText='-'; if(wh.ok) whText=`${ubu('Webhook:')} ${wh.result.url||'Tidak ada (polling)'}\n${ubu('Pending:')} ${wh.result.pending_update_count||0}\n${ubu('Error:')} ${wh.result.last_error_message||'Tidak ada'}`; let member='-'; if(b.target){ const c=await apiBot(b.token,'getChatMemberCount',{chat_id:b.target}); if(c.ok) member=c.result; } await edit(ctx, `${ubu(`📊 STATISTIK - ${b.nama}`)}\n@${b.username}\n${ubu('Member Target:')} ${member}\n\n${whText}`, menuBot(b.id,1)); });
bot.action(/status_(.+)/, async(ctx)=>{ const b=botsKelola.get(ctx.match[1]); await ctx.answerCbQuery(); const info=await getBotInfo(b.token); await edit(ctx, info?`${ubu(`🟢 AKTIF - ${b.nama}`)}\n@${info.username}\n${ubu('Bot asli tetap jalan normal.')}`:ubu(`🔴 MATI - ${b.nama}`), menuBot(b.id,1)); });
bot.action(/info_(.+)/, async(ctx)=>{ const b=botsKelola.get(ctx.match[1]); await ctx.answerCbQuery(); await edit(ctx, `${ubu(b.nama)}\n@${b.username}\nID: ${b.botId}\nTarget: ${b.targetNama||b.target||'-'}\nCatatan: ${b.catatan||'-'}`, menuBot(b.id,2)); });
bot.action(/settarget_(.+)/, async(ctx)=>{ await ctx.answerCbQuery(); adminMode.set(ctx.from.id,{mode:'SET_TARGET',botId:ctx.match[1]}); await say(ctx, ubu(`🔗 SET TARGET - ${botsKelola.get(ctx.match[1]).nama}\nKetik ID grup / @username channel. Contoh: -100123 atau @menfessangel`)); });
bot.action(/catatan_(.+)/, async(ctx)=>{ await ctx.answerCbQuery(); adminMode.set(ctx.from.id,{mode:'CATATAN',botId:ctx.match[1]}); await say(ctx, ubu(`📝 CATATAN - ${botsKelola.get(ctx.match[1]).nama}\nKetik catatan:`)); });
bot.action(/hapus_(.+)/, async(ctx)=>{ const id=ctx.match[1]; const nama=botsKelola.get(id)?.nama; botsKelola.delete(id); await ctx.answerCbQuery(); await edit(ctx, ubu(`Bot ${nama} dihapus dari pantauan. Bot asli tetap jalan.`), menuUtama()); });

bot.on('text', async(ctx)=>{
  if(ctx.from.id!==ADMIN_ID) return; if(ctx.chat.type!=='private') return; const text=ctx.message.text; if(text.startsWith('/')) return;
  const mode=adminMode.get(ctx.from.id); if(!mode) return say(ctx, ubu(`Pilih bot dulu.`), menuUtama());
  if(mode.mode==='TAMBAH'){ adminMode.delete(ctx.from.id); await say(ctx, ubu(`Mengecek token...`)); const info=await getBotInfo(text.trim()); if(!info) return say(ctx, ubu(`Token salah.`), menuUtama()); const id='bot'+(botsKelola.size+1); botsKelola.set(id,{id,nama:info.first_name,token:text.trim(),username:info.username,first_name:info.first_name,botId:info.id,target:'',targetNama:'',catatan:''}); await say(ctx, `${ubu('✅ DITAMBAH!')}\n${ubu('Nama:')} ${info.first_name}\n@${info.username}`, menuUtama()); return; }
  if(mode.mode==='SET_TARGET'){ adminMode.delete(ctx.from.id); const b=botsKelola.get(mode.botId); b.target=text.trim(); const cj=await apiBot(b.token,'getChat',{chat_id:text.trim()}); if(cj.ok) b.targetNama=cj.result.title||''; await say(ctx, ubu(`Target ${b.nama} = ${b.targetNama||text}`), menuBot(mode.botId,2)); return; }
  if(mode.mode==='CATATAN'){ adminMode.delete(ctx.from.id); const b=botsKelola.get(mode.botId); b.catatan=text.trim(); await say(ctx, ubu(`Catatan disimpan.`), menuBot(mode.botId,2)); return; }
});

module.exports = async(req,res)=>{ try{ if(req.method==='POST') await bot.handleUpdate(req.body); return res.status(200).send('OK'); }catch(e){ console.error(e); return res.status(200).send('OK'); } };
