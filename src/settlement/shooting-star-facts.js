// Original educational copy, checked against NASA Science. Each fact is
// complete on its own so skipping a visit never leaves a lesson unfinished.
const nasaMeteorFacts = 'https://science.nasa.gov/solar-system/meteors-meteorites/facts/';
const nasaAtmosphere = 'https://science.nasa.gov/learn/basics-of-space-flight/chapter1-3/';

export const shootingStarFacts = Object.freeze([
  Object.freeze({
    title: 'Is it really a star?',
    text: 'A shooting star isn’t a star. It’s the streak of light we see when a tiny piece of rock or dust races into Earth’s air.',
    source: nasaMeteorFacts,
  }),
  Object.freeze({
    title: 'Why does it glow?',
    text: 'A fast space rock squeezes the air in front of it. The air gets hot enough to glow, making a bright streak called a meteor.',
    source: nasaAtmosphere,
  }),
  Object.freeze({
    title: 'A shower without rain',
    text: 'A comet can leave a dusty trail. When Earth passes through it, many tiny bits can make glowing streaks called a meteor shower.',
    source: nasaMeteorFacts,
  }),
]);

const translations = {
  ms: [
    ['Betulkah itu bintang?', 'Bintang jatuh sebenarnya bukan bintang. Ia ialah jalur cahaya yang kelihatan apabila cebisan batu atau debu dari angkasa meluru masuk ke atmosfera Bumi.'],
    ['Mengapa ia bercahaya?', 'Batu angkasa yang bergerak laju memampatkan udara di hadapannya. Udara menjadi sangat panas lalu bercahaya. Jalur cahaya itu dipanggil meteor.'],
    ['Hujan tanpa air', 'Komet boleh meninggalkan jejak debu. Apabila Bumi melalui jejak itu, banyak cebisan halus boleh menghasilkan jalur cahaya. Inilah yang dipanggil hujan meteor.'],
  ],
  zh: [
    ['那真的是星星吗？', '流星其实不是星星。小小的太空岩石或尘埃飞快地进入地球的大气层时，我们会看到一道亮光。'],
    ['它为什么会发光？', '飞快的太空岩石挤压前方的空气。空气变得很热，发出一道亮光。这道亮光叫作流星。'],
    ['没有雨水的雨', '彗星可以留下一条尘埃带。地球经过时，许多小颗粒会在天空中留下亮光。这就是流星雨。'],
  ],
};

export function shootingStarFact(index,language='en'){
  const slot=Number.isSafeInteger(index) && index>=0 ? index%shootingStarFacts.length : 0;
  const fact=shootingStarFacts[slot];
  const copy=translations[language]?.[slot];
  return copy ? {title:copy[0],text:copy[1],source:fact.source} : fact;
}
