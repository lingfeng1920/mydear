const mailboxes = ["1", "2", "3", "4"];
const pickupTask = ["P", "先找到信封，再按邮筒上的编号送信。", "air-collect-order"];

export function isMailbox(tile) {
  return mailboxes.includes(tile);
}

export function isBlocked(tile) {
  return tile === "#" || tile === "~";
}

function orderedStops(rows) {
  const map = rows.join("");
  const stops = mailboxes.filter((number) => map.includes(number)).map((number) => [
    number, `${number === "1" ? "先" : "接下来，"}飞到 ${number} 号邮筒。`, `air-next-${number}`,
  ]);
  return map.includes("P") ? [pickupTask, ...stops] : stops;
}

function route(title, rows, tasks = orderedStops(rows)) {
  const tiles = rows.join("").split("");
  return {
    title,
    size: rows.length,
    tiles,
    start: tiles.indexOf("S"),
    stops: tasks.map(([marker, hint, clip]) => ({ tile: tiles.indexOf(marker), hint, clip })),
  };
}

export const demoRoute = route("跟着小飞机飞一格", [
  "####",
  "#S1#",
  "####",
  "####",
], [["1", "点小飞机旁边亮起来的一格，飞到邮筒。", "air-demo"]]);

export const routes = [
  route("转个弯，把信送到", [
    "##1#",
    "##.#",
    "S..#",
    "####",
  ], [["1", "每次飞一格，把信送到邮筒。", "air-turn"]]),
  route("绕过树林", [
    "....",
    "S##1",
    "..##",
    "...#",
  ], [["1", "树林挡住路了。绕过树林，把信送到邮筒。", "air-woods"]]),
  route("先取信，再投递", [
    "##P#",
    "#..#",
    "S..1",
    "###.",
  ], [
    ["P", "飞到信封那里取信，再飞去邮筒。", "air-pickup"],
    ["1", "取到信啦！现在飞去邮筒。", "air-picked"],
  ]),
  route("按顺序送两站", [
    "...1",
    "...#",
    ".#..",
    "S.2.",
  ], [
    ["1", "先去 1 号邮筒，再去 2 号邮筒。", "air-order"],
    ["2", "1 号送到啦！现在飞去 2 号邮筒。", "air-second"],
  ]),
  route("飞到林子的另一边", ["1..##", "#..S#", ".##..", ".....", "...2."]),
  route("从林间取信", ["#.2#.", "P#.#.", "..S..", "..#1#", "..#.#"]),
  route("沿着池塘绕飞", ["###.#", "..2S#", "#...1", "#.~~.", "#P..."]),
  route("认识第三个邮筒", ["#..3.", "#..1.", ".#...", "2.S..", "##.#."]),
  route("绕过水湾送三站", ["##..#", "#~~.2", "#...#", "1.3.#", "....S"]),
  route("先取信，再飞三站", ["..P1.", "#...S", "#.~.#", "3.~.2", ".###."]),
  route("飞进大森林", [".....3", ".#.#.#", "......", "......", ".1##S2", "#..#.."]),
  route("从小溪两侧找路", ["...#..", "..S.3#", "P.1#..", "..~#.#", ".#~.2#", "......"]),
  route("穿过交叉的林间小路", ["#..#.3", "..##..", "#.P...", "..1#.#", "...#S.", "2....."]),
  route("飞到河湾对岸", [".#..~.", "....~.", "2##1.3", ".#S.#.", "..#..#", ".##.P."]),
  route("绕过长池塘取信", [".P.#..", ".~~~~.", "....1.", ".##S#.", "#3...#", "#..2.."]),
  route("第一次送四站", ["..1#..", ".#.4..", "#....#", "#...#3", "S.#...", "....2#"]),
  route("贴着河岸送四站", ["..S...", "##....", "#...#.", "4##...", ".2~~1#", ".....3"]),
  route("取信后飞遍四站", ["..S..#", "#..42#", "......", "#.....", "...1.3", "P#.###"]),
  route("绕过树林和小溪", [".....#", ".2#...", "S#.~##", "P.4~..", "#..~#.", "..1.3."]),
  route("森林邮差的最后一趟", ["......", ".##..#", "1S###.", "#.2~~3", ".....P", ".#4.#."]),
];

export function adjacent(from, to, boardSize) {
  const columns = Math.abs(from % boardSize - to % boardSize);
  const rows = Math.abs(Math.floor(from / boardSize) - Math.floor(to / boardSize));
  return columns + rows === 1;
}

export function tileName(tile, route, index) {
  if (isMailbox(tile)) return route.tiles.includes("2") ? `${tile} 号邮筒` : "邮筒";
  if (tile === "#") return "树林";
  if (tile === "~") return "池塘";
  if (tile === "P") return "取信";
  return index === route.start ? "起飞点" : "航点";
}
