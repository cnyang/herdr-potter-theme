// 沒命名的分頁（Herdr 以位置數字命名，舊版為 tbN）給一個隨機單字。
export const WORDS = [
  "amber", "badger", "cedar", "comet", "coral", "ember", "falcon", "fern", "fjord", "harbor",
  "hazel", "indigo", "juniper", "lantern", "lotus", "maple", "meadow", "nebula", "onyx", "otter",
  "pebble", "quartz", "raven", "river", "saffron", "summit", "thistle", "tundra", "willow", "zephyr",
];

// 回傳要改名的清單；避開現有名稱，單字全用完才允許重複。
export function namesFor(tabs, random = Math.random) {
  const used = new Set(tabs.map(tab => tab.name));
  return tabs.filter(tab => /^(tb)?\d+$/.test(tab.name)).map(({ id }) => {
    const free = WORDS.filter(word => !used.has(word));
    const pool = free.length ? free : WORDS;
    const name = pool[Math.floor(random() * pool.length)];
    used.add(name);
    return { id, name };
  });
}
