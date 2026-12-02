import { conditions } from './simulation.js';
import { marketOpen } from './trade.js';
import { tuning } from './definitions.js';

const lines = {
  agriculture: {
    en: ['Empty lunch baskets make for slow feet. Wake Sunmeadow and help the farm grow!', 'Even the busiest hands stop for lunch. Give Sunmeadow a little attention.'],
    ms: ['Bakul bekal dah kosong. Mari ke Sunmeadow dan bantu ladang berkembang!', 'Pekerja perlukan bekal juga. Jom bantu ladang di Sunmeadow!'],
    zh: ['午餐篮空空的，大家走路都慢了。去叫醒阳光田吧！', '忙碌的小手也需要吃午饭。去看看阳光田吧！'],
  },
  residential: {
    en: ['Our workshop has more jobs than hands. Help Hearthside make room for more neighbours.', 'Timberworks is busy! Hearthside could use another pair of helping hands.'],
    ms: ['Bengkel perlukan lebih ramai pekerja. Bantu Hearthside sediakan ruang untuk jiran baharu.', 'Timberworks sedang sibuk! Mari bantu Hearthside menyambut jiran baharu.'],
    zh: ['工坊活儿多，人手少。帮炉火村给新邻居腾个地方吧。', '木工坊忙得转圈了！去炉火村帮帮忙吧。'],
  },
  entertainment: {
    en: ['Even the hammers need a holiday! Give the village a place to play at Lantern Green.', 'Our workers look tired. A little fun at Lantern Green would do wonders.'],
    ms: ['Tukul pun perlukan cuti! Jom sediakan tempat bermain di Lantern Green.', 'Pekerja nampak letih. Mari bergembira seketika di Lantern Green.'],
    zh: ['连小锤子也想放假啦！去灯笼草地给大家找点乐子吧。', '大家有点累了。在灯笼草地玩一会儿，精神就回来啦！'],
  },
  healthcare: {
    en: ['Some neighbours are feeling under the weather. Sage has a warm drink waiting at Willowrest.', 'Busy workshops mean more people need rest. Growing Willowrest helps the whole village stay well.'],
    ms: ['Ada jiran yang kurang sihat. Sage sudah sediakan minuman hangat di Willowrest.', 'Apabila bengkel sibuk, lebih ramai jiran perlu berehat. Mari majukan Willowrest untuk menjaga kesihatan kampung.'],
    zh: ['有些邻居不太舒服。塞奇在柳荫诊所准备了热饮。', '工坊越忙，需要休息的邻居就越多。发展柳荫诊所，让大家保持健康。'],
  },
  commerce: {
    en: ['There are goods waiting at Coppercross. Tap the market badge so the cart can take them away.', 'The market has gone quiet. Wake Coppercross to send out the next shipment.'],
    ms: ['Barang sudah menunggu di Coppercross. Ketik lencana pasar supaya pedati boleh membawanya pergi.', 'Pasar sudah sunyi. Aktifkan Coppercross untuk menghantar barang seterusnya.'],
    zh: ['铜十字集市有货物在等着。点一下集市徽标，让货车把货物运走。', '集市安静下来了。唤醒铜十字集市，就能继续发货。'],
  },
  welcome: {
    en: ['Hello, I’m Rowan! Tap a district to wake its citizens and watch them work.', 'Try watching the woodcutters at Timberworks. Follow the logs to see where they go!'],
    ms: ['Hai, saya Rowan! Ketik sebuah kawasan untuk membangunkan penduduk dan lihat mereka bekerja.', 'Lihat penebang kayu di Timberworks. Ke mana agaknya mereka bawa kayu itu?'],
    zh: ['你好，我是罗文！点一点村里的片区，叫醒居民，看看他们在忙什么。', '去看看木工坊吧。猜猜砍下来的木头会送到哪里？'],
  },
};

export function adviceTopic(state, patients = 0) {
  const { food, workers } = conditions(state);
  if (state.trade.staffed && !marketOpen(state) && (state.trade.cart || state.trade.stock.length >= tuning.trade.minStock)) return 'commerce';
  if (patients) return 'healthcare';
  if (food < .75) return 'agriculture';
  if (workers < .68) return 'residential';
  if (state.stress > .28) return 'entertainment';
  return null;
}

export function advise(topic, preference, previous, random = Math.random) {
  const choices = ['en','ms','zh'].filter(id => id !== previous?.language);
  const language = preference === 'mixed' ? choices[Math.floor(random() * choices.length)] : preference;
  const messages = lines[topic][language];
  const choice = previous?.topic === topic && previous.language === language
    ? (previous.choice + 1) % messages.length : Math.floor(random() * messages.length);
  return { language, choice, topic, message: messages[choice] };
}
