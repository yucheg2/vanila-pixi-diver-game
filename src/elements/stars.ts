import {
  Container,
  FederatedPointerEvent,
  Rectangle,
  Sprite,
  Ticker,
} from "pixi.js";

const STAR_ALIASES = [
  "tf-star1",
  "tf-star2",
  "tf-star3",
  "tf-star4",
  "tf-star5",
  "tf-star6",
  "tf-star7",
  "tf-star8",
  "tf-star9",
  "tf-star10",
];

export interface StarSprite extends Sprite {
  isFall?: boolean;
  nominal: number;
  isDiverTarget?: true;
}

const FALL_SPEED = 80;

export function addStarClickHandler(
  backgroundContainer: Container,
  gameArea: Rectangle,
  starsSpritesArr: StarSprite[],
) {
  backgroundContainer.eventMode = "static";

  backgroundContainer.on("mousedown", (event: FederatedPointerEvent) => {
    const localPoint = backgroundContainer.toLocal(event.global);
    if (!gameArea.contains(localPoint.x, localPoint.y)) return;

    const randomInd = Math.floor(Math.random() * STAR_ALIASES.length);
    const randomStarAlias = STAR_ALIASES[randomInd];

    const star = Sprite.from(randomStarAlias) as StarSprite;

    star.anchor.set(0.5);

    star.x = localPoint.x;
    star.y = localPoint.y;

    star.nominal = randomInd + 1;

    backgroundContainer.addChild(star);
    starsSpritesArr.push(star);
  });
}

export function animateStars(
  time: Ticker,
  hitArea: Rectangle,
  starsSpritesArr: StarSprite[],
) {
  for (let i = 0; i < starsSpritesArr.length; i++) {
    const star = starsSpritesArr[i] as StarSprite;

    if (star.isFall) continue;

    if (hitArea) {
      const bottomBoundary = hitArea.y + hitArea.height;

      if (star.y < bottomBoundary - 40) {
        star.y += (FALL_SPEED * time.deltaMS) / 1000;
      } else {
        star.isFall = true;
      }
    }
  }
}
