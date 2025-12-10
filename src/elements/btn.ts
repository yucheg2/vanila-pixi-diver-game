import { Container, Sprite } from "pixi.js";

type spriteFunc = (sprite: Sprite) => number;

export function addButton(
  backgroundContainer: Container,
  alias: string,
  position: { xFunc: spriteFunc; yFunc: spriteFunc },
) {
  const btn = Sprite.from(alias);

  btn.anchor.set(0.5);

  btn.x = position.xFunc(btn);
  btn.y = position.yFunc(btn);

  backgroundContainer.addChild(btn);
  return btn;
}
