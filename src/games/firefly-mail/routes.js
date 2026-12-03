const add = (start, change) => ({ start, change, operation: "add", answer: start + change });
const subtract = (start, change) => ({ start, change, operation: "subtract", answer: start - change });

export const routes = [
  {
    name: "草丛小径", skill: "5 以内加法", recipient: "小兔", animal: "🐇", picture: "game-scene/firefly-trail.webp",
    stops: ["草丛", "木桥", "小兔家"],
    questions: [add(1, 1), add(2, 1), add(2, 3)],
  },
  {
    name: "石桥边", skill: "5 以内减法", recipient: "小鸭", animal: "🦆", picture: "stories/moonlit-bridge.jpg",
    stops: ["石阶", "桥头", "鸭子池塘"],
    questions: [subtract(3, 1), subtract(5, 2), subtract(4, 3)],
  },
  {
    name: "树洞邮站", skill: "5 以内加减混合", recipient: "松鼠", animal: "🐿️", picture: "stories/lantern-path.jpg",
    stops: ["蘑菇丛", "老橡树", "树洞邮站"],
    questions: [add(2, 2), subtract(4, 1), [add(3, 2), subtract(5, 3)]],
  },
  {
    name: "月光河湾", skill: "10 以内加减", recipient: "青蛙", animal: "🐸", picture: "stories/moonlit-bridge.jpg",
    stops: ["芦苇滩", "月牙桥", "河湾小屋"],
    questions: [add(5, 2), subtract(10, 2), add(4, 6)],
  },
  {
    name: "山顶邮局", skill: "10 以内加减混合 · 认识 0", recipient: "小熊", animal: "🐻", picture: "stories/post-office-night.jpg",
    stops: ["山脚", "月光坡", "山顶邮局"],
    questions: [subtract(7, 4), add(6, 0), subtract(6, 6)],
  },
];

export const numbers = ["firefly-zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

export function taskClip(question) {
  return `firefly-${question.operation}-${question.start}-${question.change}`;
}

export function startRound(routeIndex, stop = 0, questions) {
  const route = routes[routeIndex];
  const deck = questions ?? route.questions.map((entry) => (
    Array.isArray(entry) ? entry[Math.floor(Math.random() * entry.length)] : entry
  ));
  const question = deck[stop];
  const limit = routeIndex < 3 ? 5 : 10;
  const low = Math.min(Math.max(question.answer - 1, 0), limit - 2);
  const answers = [low, low + 1, low + 2];
  for (let index = answers.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [answers[index], answers[swap]] = [answers[swap], answers[index]];
  }
  return { routeIndex, stop, deck, question, answers, limit, moved: [], counted: [], phase: "playing" };
}

const progressKey = "forest-post-office.firefly-mail.completed";

export function readProgress() {
  try {
    const value = Number(localStorage.getItem(progressKey));
    if (Number.isInteger(value) && value >= 0 && value <= routes.length) return value;
  } catch {
    // The current session can still play when storage is unavailable.
  }
  return 0;
}

export function saveProgress(count) {
  const progress = Math.max(count, readProgress());
  try {
    localStorage.setItem(progressKey, String(progress));
  } catch {
    // Keep the progress for the current game session.
  }
  return progress;
}
