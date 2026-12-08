import { assetUrl } from "../assetUrl.js";

const updatedWordClips = new Set(["banana", "duck", "fish", "kite", "pear", "pig"]);

export function createNarrator({ onClipChange, onError }) {
  let player;
  let enabled = true;
  let sequence = 0;
  let countNarration = null;

  function stop() {
    sequence += 1;
    countNarration = null;
    if (player) {
      player.onended = null;
      player.onerror = null;
      player.pause();
    }
    onClipChange(null);
  }

  function speak(clips, onClip) {
    stop();
    if (!enabled) return;

    player ??= new Audio();
    const currentSequence = sequence;
    let index = 0;

    function playNext() {
      if (currentSequence !== sequence) return;
      const clip = clips[index++];
      onClipChange(clip ?? null);
      onClip?.(clip);
      if (!clip) return;

      let settled = false;
      function finish(error) {
        if (settled || currentSequence !== sequence) return;
        settled = true;
        if (error) onError("语音播放失败，请点「重听」再试。");
        playNext();
      }

      player.onended = () => finish(false);
      player.onerror = () => finish(true);
      const version = updatedWordClips.has(clip) ? 5 : 4;
      player.src = assetUrl(`audio/${clip}.wav?v=${version}`);
      player.play().catch(() => finish(true));
    }

    playNext();
  }

  function count(clip) {
    if (!enabled) return;
    if (countNarration) {
      countNarration.clips.push(clip);
      countNarration.feedback = null;
      return;
    }
    const narration = { clips: [clip], feedback: null };
    speak(narration.clips, (currentClip) => {
      if (currentClip) return;
      countNarration = null;
      if (narration.feedback) speak(narration.feedback);
    });
    countNarration = narration;
  }

  function afterCount(clips) {
    if (countNarration) {
      countNarration.feedback = clips;
    } else {
      speak(clips);
    }
  }

  function setEnabled(value) {
    enabled = value;
    if (!enabled) stop();
  }

  return { speak, count, afterCount, setEnabled, stop };
}
