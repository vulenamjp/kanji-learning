// Phần thưởng: mỗi quiz không sai câu nào được một bạn Pokémon, cất vào bộ sưu tập.
// Hình thuộc bản quyền The Pokémon Company nên không nằm trong app: máy của bé tải từng hình từ kho PokéAPI rồi giữ lại để xem khi mất mạng.
import { app, save } from './store.js';
import { nextGift } from './logic.js';
import { esc, I } from './ui.js';
export const BAN = `
  フシギダネ,Bulbasaur フシギソウ,Ivysaur フシギバナ,Venusaur ヒトカゲ,Charmander リザード,Charmeleon リザードン,Charizard
  ゼニガメ,Squirtle カメール,Wartortle カメックス,Blastoise キャタピー,Caterpie トランセル,Metapod バタフリー,Butterfree
  ビードル,Weedle コクーン,Kakuna スピアー,Beedrill ポッポ,Pidgey ピジョン,Pidgeotto ピジョット,Pidgeot
  コラッタ,Rattata ラッタ,Raticate オニスズメ,Spearow オニドリル,Fearow アーボ,Ekans アーボック,Arbok
  ピカチュウ,Pikachu ライチュウ,Raichu サンド,Sandshrew サンドパン,Sandslash ニドラン♀,Nidoran♀ ニドリーナ,Nidorina
  ニドクイン,Nidoqueen ニドラン♂,Nidoran♂ ニドリーノ,Nidorino ニドキング,Nidoking ピッピ,Clefairy ピクシー,Clefable
  ロコン,Vulpix キュウコン,Ninetales プリン,Jigglypuff プクリン,Wigglytuff ズバット,Zubat ゴルバット,Golbat
  ナゾノクサ,Oddish クサイハナ,Gloom ラフレシア,Vileplume パラス,Paras パラセクト,Parasect コンパン,Venonat
  モルフォン,Venomoth ディグダ,Diglett ダグトリオ,Dugtrio ニャース,Meowth ペルシアン,Persian コダック,Psyduck
  ゴルダック,Golduck マンキー,Mankey オコリザル,Primeape ガーディ,Growlithe ウインディ,Arcanine ニョロモ,Poliwag
  ニョロゾ,Poliwhirl ニョロボン,Poliwrath ケーシィ,Abra ユンゲラー,Kadabra フーディン,Alakazam ワンリキー,Machop
  ゴーリキー,Machoke カイリキー,Machamp マダツボミ,Bellsprout ウツドン,Weepinbell ウツボット,Victreebel メノクラゲ,Tentacool
  ドククラゲ,Tentacruel イシツブテ,Geodude ゴローン,Graveler ゴローニャ,Golem ポニータ,Ponyta ギャロップ,Rapidash
  ヤドン,Slowpoke ヤドラン,Slowbro コイル,Magnemite レアコイル,Magneton カモネギ,Farfetch’d ドードー,Doduo
  ドードリオ,Dodrio パウワウ,Seel ジュゴン,Dewgong ベトベター,Grimer ベトベトン,Muk シェルダー,Shellder
  パルシェン,Cloyster ゴース,Gastly ゴースト,Haunter ゲンガー,Gengar イワーク,Onix スリープ,Drowzee
  スリーパー,Hypno クラブ,Krabby キングラー,Kingler ビリリダマ,Voltorb マルマイン,Electrode タマタマ,Exeggcute
  ナッシー,Exeggutor カラカラ,Cubone ガラガラ,Marowak サワムラー,Hitmonlee エビワラー,Hitmonchan ベロリンガ,Lickitung
  ドガース,Koffing マタドガス,Weezing サイホーン,Rhyhorn サイドン,Rhydon ラッキー,Chansey モンジャラ,Tangela
  ガルーラ,Kangaskhan タッツー,Horsea シードラ,Seadra トサキント,Goldeen アズマオウ,Seaking ヒトデマン,Staryu
  スターミー,Starmie バリヤード,Mr._Mime ストライク,Scyther ルージュラ,Jynx エレブー,Electabuzz ブーバー,Magmar
  カイロス,Pinsir ケンタロス,Tauros コイキング,Magikarp ギャラドス,Gyarados ラプラス,Lapras メタモン,Ditto
  イーブイ,Eevee シャワーズ,Vaporeon サンダース,Jolteon ブースター,Flareon ポリゴン,Porygon オムナイト,Omanyte
  オムスター,Omastar カブト,Kabuto カブトプス,Kabutops プテラ,Aerodactyl カビゴン,Snorlax フリーザー,Articuno
  サンダー,Zapdos ファイヤー,Moltres ミニリュウ,Dratini ハクリュー,Dragonair カイリュー,Dragonite ミュウツー,Mewtwo
  ミュウ,Mew`.trim().split(/\s+/).map(x => { const [ja, en] = x.split(','); return { ja, en: en.replace('_', ' ') }; });
const LOI = ['Không sai câu nào! {ten} giỏi quá!', '{ten} nhớ chữ siêu thật!', 'Trả lời đúng hết luôn! Đập tay nào!', 'Khó vậy mà con vẫn làm được!', 'Mỗi ngày một chút, con đang giỏi lên từng ngày.', 'Con làm bài cẩn thận quá, tuyệt vời!', 'Mình muốn về đội của {ten}!', 'Cố gắng của con thật đáng tự hào.', 'Nhớ được nhiều thế này, con tài thật!', 'Điểm tuyệt đối! Con xứng đáng lắm.', 'Chữ khó đến mấy cũng không làm khó được {ten}!', 'Mình đã chờ để gặp một bạn giỏi như {ten}.', 'Hôm nay con tập trung lắm, mình phục con đấy!', 'Mình sẽ cổ vũ cho con mỗi ngày nhé!', '{ten} ơi, mình làm bạn với con nhé!', 'Bố mẹ mà thấy chắc vui lắm đây!'];
export const loi = g => LOI[g.c % LOI.length].replace('{ten}', app.s.name || 'Con');
const URL_ = id => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`, mem = new Map();
const load = async id => {
  if (!globalThis.caches) return URL_(id); // mở qua http trong nhà thì không lưu được, tải thẳng
  const c = await caches.open('thuong-hinh'), u = URL_(id); let r = await c.match(u);
  if (!r) { r = await fetch(u); if (!r.ok) throw Error('hình ' + r.status); await c.put(u, r.clone()).catch(() => {}); }
  return URL.createObjectURL(await r.blob());
};
const src = id => { if (!mem.has(id)) mem.set(id, load(id).catch(e => { mem.delete(id); throw e; })); return mem.get(id); };
export const anh = (id, cls = '') => `<span class="anh ${cls}" data-anh="${id}">${I.hoi(40)}</span>`;
// đặt hình vào các ô; không có mạng mà chưa có hình thì giữ dấu hỏi
export const fill = root => Promise.all([...root.querySelectorAll('[data-anh]')].map(async e => { const id = +e.dataset.anh; try { const i = new Image(); i.alt = BAN[id - 1].ja; i.decoding = 'async'; i.src = await src(id); await i.decode?.().catch(() => { if (!i.naturalWidth) throw Error('hình'); }); e.replaceChildren(i); return true; } catch { e.title = 'Hình sẽ hiện khi có mạng'; return false; } }));
// chọn và tải sẵn hình của bạn kế tiếp, để nhận quà được cả lúc mất mạng
export const prep = () => { const { s } = app; if (!s) return; if (!s.next) { s.next = nextGift(s, BAN.length); save(); } src(s.next).catch(() => {}); };
export const card = g => { const b = BAN[g.id - 1]; return `${anh(g.id, 'to')}<div><h1 lang="ja" class="ten">${esc(b.ja)}</h1><p class="mut">${esc(b.en)}</p></div><p class="loi">${esc(loi(g))}</p>`; };
