import { Container, Rectangle, Sprite, Ticker } from "pixi.js";
import { StarSprite } from "./stars";

interface DiverSprite extends Sprite {
  diverId?: number;
  movementPhase?: "drop" | "toStar" | "toEndX" | "ascend" | "toStart";
  targetStar?: StarSprite;
  attachedStar?: StarSprite;
  startX: number;
}

const diversSprites: DiverSprite[] = [];
let startRopeCoordinate: { x: number; y: number } | null = null;
let endRopeCoordinate: { x: number; y: number } | null = null;

export function addDiverClickHandler(
  btnSprite: Sprite,
  backgroundContainer: Container,
  gameArea: Rectangle,
) {
  btnSprite.eventMode = "static";
  btnSprite.cursor = "pointer";

  btnSprite.on("pointerdown", () => {
    if (!startRopeCoordinate && !endRopeCoordinate) {
      startRopeCoordinate = {
        x: gameArea.width / 2 - 105,
        y: -gameArea.height / 2 + 100,
      };

      endRopeCoordinate = {
        x: gameArea.width / 2 - 105,
        y: gameArea.height / 2 - 10,
      };
    }
    const diver = Sprite.from("Diver") as DiverSprite;

    diver.anchor.set(0.5);

    if (startRopeCoordinate) {
      diver.x = diver.startX =
        startRopeCoordinate.x - diversSprites.length * 10;
      diver.y = startRopeCoordinate.y;

      diver.scale.x = -1;

      backgroundContainer.addChild(diver);
      diversSprites.push(diver);
    }
  });
}

export function deleteDriverClickHandler(btnSprite: Sprite) {
  btnSprite.eventMode = "static";
  btnSprite.cursor = "pointer";

  btnSprite.on("pointerdown", () => {
    const diver = diversSprites.pop();
    if (diver) {
      if (diver.parent) {
        diver.parent.removeChild(diver);
      }
    }
  });
}

function animateSingleDiver(
  diver: DiverSprite,
  starsSpritesArr: StarSprite[],
  deleteStarFunc: (starUid: number) => void,
  distPerFrame: number,
) {
  if (!startRopeCoordinate || !endRopeCoordinate) return;

  if (!diver.movementPhase) diver.movementPhase = "drop";

  let targetX = diver.x;
  let targetY = diver.y;

  switch (diver.movementPhase) {
    case "drop":
      if (!diver.targetStar) {
        let closestStar: StarSprite;

        starsSpritesArr.forEach((star) => {
          if (
            !star.isDiverTarget &&
            (!closestStar ||
              Math.abs(endRopeCoordinate.x - closestStar?.x) >
                Math.abs(endRopeCoordinate.x - star.x))
          ) {
            closestStar = star;
            console.log(closestStar?.x);
          }
        });

        if (closestStar) {
          closestStar.isDiverTarget = true;
          diver.targetStar = closestStar;
        } else {
          return;
        }
      }

      targetX = startRopeCoordinate.x;
      targetY = endRopeCoordinate.y;

      if (Math.abs(diver.y - targetY) > distPerFrame) {
        diver.y += Math.sign(targetY - diver.y) * distPerFrame;
        diver.x = startRopeCoordinate.x - 0;
      } else {
        diver.y = targetY;
        diver.x = startRopeCoordinate.x;
        diver.movementPhase = "toStar";
      }

      break;
    case "toStar":
      const star = diver.targetStar;
      if (!star) {
        diver.movementPhase = "toEndX";
      } else {
        targetX = star.x;
        targetY = star.y;
        if (Math.abs(diver.x - targetX) > distPerFrame) {
          diver.x += Math.sign(targetX - diver.x) * distPerFrame;
        } else {
          diver.x = targetX;
          diver.attachedStar = star;
          diver.targetStar = undefined;
          star.isFall = true;
          star.fallSpeed = 0;
          diver.movementPhase = "toEndX";
        }
        diver.scale.x = diver.x < startRopeCoordinate.x ? 1 : -1;
      }
      diver.y = endRopeCoordinate.y;

      if (diver.attachedStar) {
        diver.attachedStar.x = diver.x;
        diver.attachedStar.y = diver.y;
      }
      break;
    case "toEndX":
      targetX = endRopeCoordinate.x;
      if (Math.abs(diver.x - targetX) > distPerFrame) {
        diver.x += Math.sign(targetX - diver.x) * distPerFrame;
      } else {
        diver.x = targetX;
        diver.movementPhase = "ascend";
      }
      diver.scale.x = 1;
      diver.y = endRopeCoordinate.y;

      if (diver.attachedStar) {
        diver.attachedStar.x = diver.x;
        diver.attachedStar.y = diver.y;
      }

      break;
    case "ascend":
      targetX = endRopeCoordinate.x;
      targetY = startRopeCoordinate.y;

      if (diver.attachedStar) {
        diver.attachedStar.x = diver.x;
        diver.attachedStar.y = diver.y;
      }

      if (Math.abs(diver.y - targetY) > distPerFrame) {
        diver.y += Math.sign(targetY - diver.y) * distPerFrame;
        diver.x = endRopeCoordinate.x;
      } else {
        diver.y = targetY;
        diver.x = endRopeCoordinate.x;

        if (diver.attachedStar) {
          const starUid = diver.attachedStar.uid;
          diver.attachedStar.parent?.removeChild(diver.attachedStar);
          diver.attachedStar.destroy();
          deleteStarFunc(starUid);
          diver.attachedStar = undefined;
        }

        diver.movementPhase = "toStart";
      }
      diver.scale.x = 1;
      break;

    default:
      targetX = diver.startX;
      targetY = startRopeCoordinate.y;

      if (Math.abs(diver.x - targetX) > distPerFrame) {
        diver.x += Math.sign(targetX - diver.x) * distPerFrame;
        diver.y = startRopeCoordinate.y;
      } else {
        diver.x = targetX;
        diver.y = startRopeCoordinate.y;

        diver.movementPhase = "drop";
        diver.targetStar = undefined;
      }
      diver.scale.x = -1;
      break;
  }
}

export function animateDivers(
  time: Ticker,
  starsSpritesArr: StarSprite[],
  deleteStarFunc: (starUid: number) => void,
) {
  if (starsSpritesArr.length === 0 || !diversSprites.length) return;
  if (!startRopeCoordinate || !endRopeCoordinate) return;

  const speed = 2000;
  const distPerFrame = (speed * time.deltaTime) / 1000;

  for (const diver of diversSprites) {
    animateSingleDiver(diver, starsSpritesArr, deleteStarFunc, distPerFrame);
  }
}
