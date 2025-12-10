import { Application, Assets, Rectangle } from "pixi.js";
import { assets } from "./constants/assets";
import {
  addBackground,
  addButton,
  addDiverClickHandler,
  addStarClickHandler,
  animateDivers,
  animateStars,
  deleteDriverClickHandler,
  StarSprite,
} from "./elements/";

const app = new Application();

async function setup() {
  await app.init({ background: "#FFF", resizeTo: window });

  document.getElementById("pixi-container")!.appendChild(app.canvas);
}

async function preload() {
  await Assets.load(assets);
}

(async () => {
  await setup();
  await preload();

  const background = addBackground(app);

  const backgroundSprite = background.children[0];
  const bgSpriteWidth = backgroundSprite.width;
  const bgSpriteHeight = backgroundSprite.height;

  const gameArea = new Rectangle(
    -bgSpriteWidth / 2 + 20,
    -bgSpriteHeight / 2 + 65,
    bgSpriteWidth - 40,
    bgSpriteHeight - 85,
  );

  const starsSprites: StarSprite[] = [];
  function deleteStar(starUid: number) {
    const index = starsSprites.findIndex((star) => star.uid === starUid);
    if (index !== -1) {
      starsSprites.splice(index, 1);
    }
  }

  addStarClickHandler(background, gameArea, starsSprites);

  const addDriverBtn = addButton(background, "add-diver", {
    xFunc: (sprite) => bgSpriteWidth / 2 - sprite.width / 2 - 30,
    yFunc: (sprite) => -bgSpriteHeight / 2 + sprite.height / 2 + 15,
  });
  const deleteDriverBtn = addButton(background, "delete-diver", {
    xFunc: () => addDriverBtn.x - addDriverBtn.width - 15,
    yFunc: (sprite) => -bgSpriteHeight / 2 + sprite.height / 2 + 15,
  });

  addDiverClickHandler(addDriverBtn, background, gameArea);
  deleteDriverClickHandler(deleteDriverBtn);

  app.ticker.add((time) => {
    animateStars(time, gameArea, starsSprites);
    animateDivers(time, starsSprites, deleteStar);
  });
})();
