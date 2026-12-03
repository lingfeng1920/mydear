import { Group, MathUtils, Vector3 } from "three";
import { beats } from "./story.js";
import { place } from "./storyModels.js";
import { makeBridge, makeHedgehog, makeHedgehogHome } from "./storyEnvironments.js";

const ease = (time, start, end) => MathUtils.smoothstep(time, start, end);
const bridgeCamera = new Vector3(1.4, 3.43, 9.37);
const bridgeFocus = new Vector3(0, 0.84, 0.1);
const deliveryCamera = new Vector3(0.82, 2.43, 7.13);
const deliveryFocus = new Vector3(0.37, 1.14, -0.22);
const finalCamera = new Vector3(1.6, 3.06, 8.9);
const finalFocus = new Vector3(-0.41, 1.23, -0.47);

export function createEveningScenes({ shape, scene, room, camera, focus, fox, bag, letter, lantern, lanternLight, lanternGlow, deskLamp }) {
  const bridge = place(scene, new Group(), 0, 0, 0);
  const yard = place(scene, new Group(), 0, 0, 0);
  const { reflection, ripple, windowGlow } = makeBridge(shape, bridge);
  const door = makeHedgehogHome(shape, yard);
  const hedgehog = makeHedgehog(shape, yard);
  const paper = place(yard, new Group(), 0, 0, 0);
  shape("box", paper, "#ffedca", 0, 0, 0, 0.56, 0.49, 0.022, true);
  for (const [index, width] of [0.36, 0.27, 0.32].entries()) {
    shape("box", paper, "#af877d", -0.05, 0.107 - index * 0.087, 0.016, width, 0.017, 0.009);
  }
  shape("disk", paper, "#c58b85", 0.142, -0.137, 0.016, 0.041, 0.04, 1, true);

  const hook = place(room, new Group(), 3.1, 0, -0.06);
  shape("box", hook, "#865e5c", 0, 0.9, 0, 0.115, 1.79, 0.14);
  shape("box", hook, "#865e5c", 0, 0.05, 0.042, 0.38, 0.10, 0.34);
  shape("box", hook, "#a98075", 0, 1.76, 0.15, 0.1, 0.09, 0.32);

  const hand = new Vector3();
  const outstretchedMail = new Vector3();
  const mailPocket = new Vector3();
  const heldMail = new Vector3();
  const hangingLantern = new Vector3(3.1, 1.752, 0.22);

  function poseFox(x, y, z, facing, stride, gait, armLift, headTilt) {
    fox.root.position.set(x, y, z);
    fox.root.rotation.y = facing;
    fox.body.position.y = Math.abs(stride) * gait * 0.043;
    fox.head.rotation.set(headTilt, -0.11, 0);
    fox.tail.rotation.z = 1.04 + stride * gait * 0.09;
    fox.legs[0].rotation.x = -stride * gait * 0.42;
    fox.legs[1].rotation.x = stride * gait * 0.42;
    fox.arms[0].rotation.x = stride * gait * 0.25;
    fox.arms[1].rotation.x = armLift + stride * gait * 0.12;
  }

  function carryLantern(arm = fox.arms[1]) {
    arm.localToWorld(hand.set(0, -0.35, 0.055));
    lantern.position.copy(hand);
  }

  function carryLetter() {
    bag.localToWorld(mailPocket.set(-0.015, 0.13, 0.14));
    letter.position.copy(mailPocket);
    letter.rotation.set(0, fox.root.rotation.y, 0.07);
    letter.scale.setScalar(0.58);
  }

  function showBridge(time) {
    const { start, step, pause, reflect, lightWindow, cross, end } = beats.bridge;
    const firstStep = ease(time, start, step + 0.5);
    const approach = ease(time, step + 0.34, pause);
    const leave = ease(time, cross - 0.65, end - 0.25);
    const x = -3.02 + firstStep * 0.83 + approach * 2.14 + leave * 4.22;
    const onDeck = ease(x, -2.9, -2.3) * (1 - ease(x, 2.28, 2.91));
    const gait = (1 - ease(time, pause - 0.72, pause)) + ease(time, cross - 0.65, cross + 0.35) * (1 - ease(time, end - 0.8, end));
    const stride = Math.sin((firstStep + approach * 3 + leave * 5) * Math.PI * 2);
    const lookDown = ease(time, pause, reflect) * (1 - ease(time, lightWindow, cross));
    poseFox(x, 0.315 * onDeck, 0.65, 1.08 - 0.48 * lookDown, stride, gait, -1.21, 0.38 * lookDown);
    carryLantern();
    lantern.rotation.z = stride * gait * 0.13;
    carryLetter();
    const wave = Math.sin(Math.max(0, time - reflect) * 2.2);
    const waterMotion = 0.25 + 0.75 * ease(time, reflect - 0.26, reflect + 0.6);
    reflection.position.x = 0.25 + wave * waterMotion * 0.19;
    reflection.rotation.z = wave * waterMotion * 0.13;
    ripple.scale.set(0.65 + wave * 0.10, 0.34 + wave * 0.077, 0.035);
    windowGlow.visible = time >= lightWindow;
    const leanIn = ease(time, step, reflect) * (1 - ease(time, cross, end));
    camera.position.copy(bridgeCamera);
    camera.position.z -= leanIn * 0.74;
    focus.copy(bridgeFocus);
    focus.x = -0.34 + leave * 1.27;
    focus.y -= leanIn * 0.12;
  }

  function showDelivery(time) {
    const { start, knock, reveal, letterOffer, hold, open, hug, smile } = beats.delivery;
    const arrive = ease(time, start, knock - 0.28);
    const stepBack = ease(time, knock + 0.7, reveal);
    const knockReach = ease(time, knock - 0.22, knock + 0.02) * (1 - ease(time, knock + 0.29, knock + 0.65));
    const handover = ease(time, letterOffer, hold);
    const offer = ease(time, letterOffer - 0.25, letterOffer + 0.5) * (1 - ease(time, hold - 0.2, hold + 0.45));
    const turnToDoor = arrive * (1 - stepBack);
    poseFox(-2.46 + arrive * 2.57 - stepBack * 0.41 + offer * 0.23, 0, 0.59 - arrive * 0.55 + stepBack * 0.35,
      0.94 + 1.09 * turnToDoor, Math.sin(arrive * Math.PI * 8), 1 - ease(time, knock - 0.55, knock),
      -1.77 * knockReach - 1.61 * offer, 0.12);
    fox.arms[0].rotation.x = -0.98;
    carryLantern(fox.arms[0]);
    lantern.rotation.z = 0;
    door.rotation.y = 1.9 * ease(time, reveal - 0.35, reveal + 1.0);
    const peek = ease(time, reveal - 0.08, reveal + 1.17);
    hedgehog.root.visible = peek > 0;
    hedgehog.root.position.set(1.05 + peek * 0.12 - offer * 0.13, 0.02, -0.44 + peek * 0.48);
    hedgehog.root.rotation.y = -0.39 + 0.29 * ease(time, open, open + 0.9);
    const cuddle = ease(time, hug, hug + 0.75);
    const happy = Math.sin(Math.PI * ease(time, smile - 0.12, smile + 1.23));
    hedgehog.head.rotation.set(0.16 * handover * (1 - cuddle) - 0.12 * happy, -0.13 * (1 - handover), 0.10 * happy);
    for (const eye of hedgehog.eyes) eye.scale.y = 0.043 - happy * 0.028;
    const receive = ease(time, hold - 0.8, hold) - 0.33 * cuddle;
    hedgehog.paws[0].rotation.x = -1.18 * receive;
    hedgehog.paws[1].rotation.x = -0.96 * receive;

    carryLetter();
    fox.arms[1].localToWorld(outstretchedMail.set(0, -0.34, 0.13));
    letter.position.lerp(outstretchedMail, ease(time, letterOffer - 0.14, letterOffer + 0.53));
    hedgehog.root.localToWorld(heldMail.set(0, 0.585, 0.48));
    letter.position.lerp(heldMail, ease(time, hold - 0.73, hold));
    letter.rotation.set(0.02, MathUtils.lerp(fox.root.rotation.y, hedgehog.root.rotation.y, handover), 0.07 - handover * 0.057);
    letter.scale.setScalar(0.58 + handover * 0.31);
    const unfold = ease(time, open, open + 0.56);
    paper.visible = unfold > 0;
    letter.visible = unfold < 0.55;
    letter.scale.y *= 1 - unfold * 0.87;
    paper.position.copy(heldMail);
    paper.position.y -= 0.105 + cuddle * 0.074;
    paper.position.z += 0.07 - cuddle * 0.035;
    paper.rotation.set(-0.08 + cuddle * 0.17, hedgehog.root.rotation.y, happy * 0.065);
    paper.scale.set(0.94, 0.16 + unfold * 0.63, 1);
    camera.position.copy(deliveryCamera);
    camera.position.z -= ease(time, letterOffer, hold + 0.7) * 0.72;
    focus.copy(deliveryFocus);
    focus.x += handover * 0.37;
  }

  function showHome(time) {
    const { start, arrive, hang, lights, nod } = beats.home;
    const walk = ease(time, start, arrive + 0.88);
    const hangUp = ease(time, hang, hang + 0.76);
    const reach = ease(time, hang - 0.68, hang + 0.29) * (1 - ease(time, hang + 0.58, hang + 1.18));
    const turn = ease(time, hang + 0.6, lights);
    const switchOff = Math.sin(Math.PI * ease(time, lights - 0.40, lights + 0.65));
    const nodPose = Math.sin(Math.PI * ease(time, nod, nod + 1.17));
    poseFox(3.76 - walk * 1.24, 0, 1.71 - walk * 1.23, -0.74 + 1.17 * reach + 0.50 * turn + switchOff * 1.36,
      Math.sin(walk * Math.PI * 8), 1 - ease(time, arrive, arrive + 0.88), -1.15 - reach * 0.82 - switchOff * 0.35,
      0.14 * nodPose);
    carryLantern();
    lantern.position.lerp(hangingLantern, hangUp);
    lantern.rotation.z = 0.11 * Math.sin(walk * Math.PI * 8) * (1 - hangUp);
    const darkness = ease(time, lights, lights + 1.07);
    deskLamp.light.intensity = 4.8 * (1 - darkness);
    deskLamp.flame.visible = darkness < 0.85;
    lanternLight.intensity = 1.8 * (1 - darkness);
    lanternGlow.visible = darkness < 0.85;
    camera.position.copy(finalCamera);
    focus.copy(finalFocus);
    return darkness;
  }

  // Each shot sets its complete pose so seeking and replay give the same picture.
  function render(time, sceneIndex) {
    const byBridge = sceneIndex === 2;
    const delivery = sceneIndex === 3;
    const atHome = sceneIndex === 4;
    bridge.visible = byBridge;
    yard.visible = delivery;
    hook.visible = atHome;
    if (!atHome) {
      deskLamp.light.intensity = 4.8;
      deskLamp.flame.visible = true;
    }
    lanternLight.intensity = 1.8;
    lanternGlow.visible = true;
    if (byBridge) showBridge(time);
    if (delivery) showDelivery(time);
    if (atHome) return showHome(time);
    return 0;
  }

  return { render };
}
