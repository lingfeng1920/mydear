import puzzleSvg from "/assets/meteor-postcard/puzzle.svg?raw";
import answerSvg from "/assets/meteor-postcard/answer.svg?raw";

function coordinates(element, attributes) {
  return Object.fromEntries(attributes.map((name) => [name, Number(element.getAttribute(name))]));
}

function imageSource(markup) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

export function readPostcard() {
  const parser = new DOMParser();
  const puzzle = parser.parseFromString(puzzleSvg, "image/svg+xml");
  const answer = parser.parseFromString(answerSvg, "image/svg+xml");
  const intersection = coordinates(answer.getElementById("intersection"), ["cx", "cy"]);
  const correct = [...answer.querySelectorAll("#backward-extensions > line")]
    .filter((line) => {
      const endpoint = coordinates(line, ["x2", "y2"]);
      return endpoint.x2 === intersection.cx && endpoint.y2 === intersection.cy;
    })
    .map((line) => line.id.slice("extension-".length))
    .sort();

  const tracks = [...puzzle.querySelectorAll("#meteor-tracks > g")].map((group) => ({
    number: group.querySelector(".number").textContent.trim(),
    line: coordinates(group.querySelector(".trajectory"), ["x1", "y1", "x2", "y2"]),
    badge: coordinates(group.querySelector("rect"), ["x", "y", "width", "height"]),
  })).sort((left, right) => Number(left.number) - Number(right.number));

  const viewBox = puzzle.documentElement.getAttribute("viewBox");
  const [, , width, height] = viewBox.split(/\s+/).map(Number);
  return {
    tracks,
    correct,
    distractors: tracks.map((track) => track.number).filter((number) => !correct.includes(number)),
    viewBox,
    width,
    height,
    puzzle: imageSource(puzzleSvg),
    answer: imageSource(answerSvg),
  };
}
