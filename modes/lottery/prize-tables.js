const newYearNotice = 'https://api.js-lottery.com/tzgg/tzgg/cms/post-146169.html';
const snakeNotice = 'https://api.js-lottery.com/tzgg/tzgg/cms/post-143351.html';
const regionalNotice = 'https://new.js-lottery.com/tzgg/tzgg/cms/post-144880.html';
const cultureNotice = 'https://api.js-lottery.com/tzgg/tzgg/cms/post-147731.html';

function prizeTable(copies, source, winners) {
  const losing = copies - winners.reduce((total, [, count]) => total + count, 0);
  return {
    copies,
    source,
    prizes: [[0, losing], ...winners],
  };
}

export const PRIZE_TABLES = {
  // 每行是 [单张总奖金, 同一奖组中这个奖级的张数]，从小奖排到头奖。
  'bird-slip': prizeTable(1_800_000, { name: '午马', price: 5, url: newYearNotice }, [
    [5, 577_500], [10, 82_500], [20, 37_500], [30, 18_750], [50, 6_500], [100, 1_500],
    [200, 500], [500, 100], [1_000, 50], [10_000, 5], [100_000, 1],
  ]),
  birds: prizeTable(1_800_000, { name: '骏马贺岁', price: 10, url: newYearNotice }, [
    [10, 525_000], [20, 105_000], [30, 37_500], [50, 25_500], [100, 7_500], [200, 2_000],
    [500, 400], [1_000, 100], [5_000, 20], [10_000, 10], [300_000, 1],
  ]),
  'snake-ten': prizeTable(1_800_000, { name: '灵蛇贺岁', price: 10, url: snakeNotice }, [
    [10, 435_000], [20, 120_000], [30, 45_000], [50, 30_000], [100, 9_000], [200, 2_000],
    [500, 400], [1_000, 100], [5_000, 20], [10_000, 10], [300_000, 1],
  ]),
  'alley-numbers': prizeTable(1_200_000, { name: '亮丽内蒙古·北疆文化', price: 20, url: regionalNotice }, [
    [20, 260_000], [30, 120_000], [50, 60_000], [100, 4_200], [400, 3_000],
    [600, 2_000], [1_000, 100], [10_000, 10], [780_000, 1],
  ]),
  'snow-twenty': prizeTable(9_000_000, { name: '为中国力量加油 雪舞龙腾', price: 20, url: newYearNotice }, [
    [20, 2_137_500], [30, 450_000], [50, 225_000], [100, 375_000], [200, 12_000], [500, 15_000],
    [1_000, 500], [10_000, 50], [100_000, 1], [1_000_000, 1],
  ]),
  lantern: prizeTable(9_000_000, { name: '中国风', price: 30, url: cultureNotice }, [
    [30, 2_250_000], [60, 506_250], [90, 450_000], [150, 47_500], [500, 47_000],
    [1_000, 3_000], [3_000, 500], [10_000, 50], [100_000, 5], [1_000_000, 1],
  ]),
  'festive-thirty': prizeTable(9_000_000, { name: '抢头彩2026', price: 30, url: newYearNotice }, [
    [30, 2_250_000], [50, 900_000], [100, 225_000], [200, 12_500], [500, 38_000], [800, 15_000],
    [1_000, 3_000], [10_000, 100], [100_000, 10], [500_000, 2], [1_000_000, 1],
  ]),
  tide: prizeTable(9_000_000, { name: '华夏寻宝 唐', price: 50, url: cultureNotice }, [
    [50, 2_025_000], [100, 675_000], [150, 337_500], [600, 43_000], [800, 40_000],
    [1_000, 11_825], [10_000, 50], [100_000, 10], [500_000, 2], [1_000_000, 1],
  ]),
  'festive-fifty': prizeTable(7_200_000, { name: '新春大吉2026', price: 50, url: newYearNotice }, [
    [50, 1_800_000], [100, 630_000], [150, 90_000], [200, 90_000], [500, 13_400], [800, 36_000],
    [1_000, 7_400], [10_000, 160], [100_000, 20], [500_000, 4], [1_000_000, 1],
  ]),
};
