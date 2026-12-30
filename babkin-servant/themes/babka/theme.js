// Everything that belongs to the look: change this folder and the slot becomes a different game. The maths and the code stay the same.
export default {
  c: { ink: '#1d2440', acc: '#ffd23a', acc2: '#ff7a3a', spark: '#ffd23a', pale: '#ffe9a0', panel: '#1d2440', line: '#ffd23a', shade: '16,10,36', night: '#7a1f6a', pip: '#3a4468', pipS: '#6a749a', hot: '255,220,110', tease: '255,210,60', crack: '#fff0d0', debris: '#c98248', boom: ['#c8f09a', '#ffd23a', '#ff6a4a', '#7ed957'], jars: ['#c8f09a', '#ffd23a', '#ff6a4a'], sky: '#2a1a3a' },
  id: 'babka', symbols: 9, scatter: 's9', jars: ['jar0', 'jar1', 'jar2'], jarTier: (v) => (v >= 50 ? 2 : v >= 10 ? 1 : 0), hero: ['hero0', 'hero1', 'hero2', 'hero3'],
  images: ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's11', 'jar0', 'jar1', 'jar2', 'hero0', 'hero1', 'hero2', 'hero3', 'frame', 'back', 'bg', 'bgBonus', 'coin', 'shelf'],
  shelf: 'shelf', thrown: 's8',
  burst: ['#7ab8ff', '#ff9ecb', '#ffd23a', '#e0584a', '#cfe0f4', '#fff0cc', '#7ed957', '#ffa030', '#e8604a'],
  text: {
    ru: { shelfName: 'ПОГРЕБ', slipName: 'Бабкин тапок', goldName: 'Золотой батя', title: ['БАБКИН', 'СЕРВАНТ'], name: 'Бабкин сервант', scatter: 'БОНУС', scatterName: 'бабушка', jarOn: 'На каждой банке с закаткой',
      names: ['Батя', 'Мама', 'Самовар', 'Ковёр', 'Чай', 'Пельмень', 'Огурец', 'Мандарин', 'Тапок'],
      big: ['ВКУСНЯТИНА!', 'ОБЪЕДЕНИЕ!', 'ПОЛНЫЙ СЕРВАНТ!'],
      say: { hello: ['Заходи, не разувайся!', 'Ну, крути давай!'], win: ['Ишь ты!', 'Ай да молодец!', 'Кушай, кушай!', 'Ложи в карман!'], chain: ['И ещё, и ещё!', 'Посыпалось!', 'Держи сервант!'], jar: ['Банка рванула!', 'Закатки пошли!', 'Крышку держи!'], dry: ['Щас, щас...', 'Дай-ка протру...', 'Не спеши, милок!'], tease: ['Ой, что будет!'], miss: ['Эх, чуть-чуть!', 'Не пришла, зараза!'], bonus: ['Все бабки в сборе!'], slipper: ['Кыш, мелочь!', 'Получай!'], aim: ['Щас как дам тапком!', 'Где мой тапок?'], spare: ['Ладно, живите!', 'Рука устала...'], boom: ['Погреб рванул!', 'Ложись!'], crash: ['Ой, полка!', 'Все закатки! Ой!'], crack: ['Полка трещит...', 'Держись, родимая!'], nojar: ['Эх, банки не хватило!', 'Банку бы сюда!'], gold: ['Золотой ты мой!', 'Батя засиял!'], gone: ['Дешёвку долой!', 'Этого больше не надо!'], big: ['Мать честная!', 'Вот это да!'] } },
    en: { shelfName: 'CELLAR', slipName: "Granny's slipper", goldName: 'Golden Dad', title: ["GRANNY'S", 'CABINET'], name: "Granny's Cabinet", scatter: 'BONUS', scatterName: 'granny', jarOn: 'Each pickle jar',
      names: ['Dad', 'Mom', 'Samovar', 'Rug', 'Tea', 'Dumpling', 'Pickle', 'Mandarin', 'Slipper'],
      big: ['TASTY!', 'DELICIOUS!', 'FULL CABINET!'],
      say: { hello: ['Come in, dear!', 'Go on, spin!'], win: ['Well, well!', 'Good job!', 'Eat, eat!', 'Take it all!'], chain: ['More, more!', 'Down they go!', 'Hold the shelves!'], jar: ['Jar goes boom!', 'Pickles away!'], dry: ['Wait, wait...', 'Let me dust it...'], tease: ['Ooh, what now?'], miss: ['So close, dear!', 'She did not come!'], bonus: ['All grannies in!'], slipper: ['Shoo, small stuff!', 'Take that!'], aim: ['Slipper incoming!', 'Where is my slipper?'], spare: ['Fine, live on!', 'My arm is tired...'], boom: ['Cellar goes boom!', 'Duck!'], crash: ['Oh no, the shelf!', 'My pickles! Oh!'], crack: ['The shelf is creaking...', 'Hold on, dear!'], nojar: ['If only we had a jar!', 'One jar short!'], gold: ['My golden boy!', 'Dad is shining!'], gone: ['Cheap stuff out!', 'No more of that!'], big: ['Oh my goodness!', 'Look at that!'] } },
  },
};
