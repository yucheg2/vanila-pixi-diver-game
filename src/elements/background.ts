import { Application, Container, Renderer, Sprite } from "pixi.js";

export function addBackground(app: Application<Renderer>) {
  const backgroundSprite = Sprite.from("background");
  backgroundSprite.anchor.set(0.5);

  const backgroundContainer = new Container();
  backgroundContainer.x = app.screen.width / 2;
  backgroundContainer.y = app.screen.height / 2;
  backgroundContainer.addChild(backgroundSprite);

  app.stage.addChild(backgroundContainer);

  return backgroundContainer;
}
