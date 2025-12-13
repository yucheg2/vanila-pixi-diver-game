import { Container, Graphics, Rectangle, Sprite, Ticker } from "pixi.js";
import { StarSprite } from "./stars";

interface DiverSprite extends Container {
  diverId?: number;
  movementPhase?: "rest" | "drop" | "toStar" | "toEndX" | "ascend" | "toStart";
  targetStar?: StarSprite;
  attachedStar?: StarSprite;
  startX: number;
  body: Sprite;
  bodyHeight: number;
  oxygenMl?: number;
  oxyBg?: Graphics;
  oxyFill?: Graphics;
  restTime: number;
  lastStopInd?: keyof typeof ropeStopsKeys;
}

const MAX_OXYGEN_ML = 20000;
const OXYGEN_CONSUMPTION_ML_PER_SEC = 50;
const OXYGEN_REGEN_ML_PER_SEC = 3000;
const OXY_BAR_WIDTH = 40;
const OXY_BAR_HEIGHT = 6;
const OXY_BAR_OFFSET_Y = 14;

const DIVER_SPEED = 20;

const diversSprites: DiverSprite[] = [];
let startRopeCoordinate: { x: number; y: number } | null = null;
let endRopeCoordinate: { x: number; y: number } | null = null;
const ropeStopsKeys = [
  "firstCoordinate",
  "secondCoordinate",
  "thirdCoordinate",
];
const ropeStops = {
  [ropeStopsKeys[0]]: { y: 0, seconds: 5 },
  [ropeStopsKeys[1]]: { y: 0, seconds: 10 },
  [ropeStopsKeys[2]]: { y: 0, seconds: 15 },
};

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

      const ropeLength = gameArea.height - 110;

      ropeStops.firstCoordinate.y = endRopeCoordinate.y - ropeLength / 3;
      ropeStops.secondCoordinate.y =
        ropeStops.firstCoordinate.y - ropeLength / 3;
      ropeStops.thirdCoordinate.y = endRopeCoordinate.y - ropeLength * (4 / 5);
    }
    const diver = new Container() as DiverSprite;
    const body = Sprite.from("Diver");
    body.anchor.set(0.5);
    diver.body = body;
    diver.bodyHeight = body.height;

    if (startRopeCoordinate) {
      diver.x = diver.startX =
        startRopeCoordinate.x - diversSprites.length * 10;
      diver.y = startRopeCoordinate.y;

      body.scale.x = -1;

      diver.oxygenMl = MAX_OXYGEN_ML;
      const oxyBg = new Graphics()
        .rect(
          -OXY_BAR_WIDTH / 2 - 2,
          -OXY_BAR_HEIGHT / 2 - 2,
          OXY_BAR_WIDTH + 4,
          OXY_BAR_HEIGHT + 4,
        )
        .fill(0xffffff);
      const oxyFill = new Graphics()
        .rect(
          -OXY_BAR_WIDTH / 2,
          -OXY_BAR_HEIGHT / 2,
          OXY_BAR_WIDTH,
          OXY_BAR_HEIGHT,
        )
        .fill(0x3399ff);
      diver.oxyBg = oxyBg;
      diver.oxyFill = oxyFill;

      const barY = -body.height / 2 - OXY_BAR_OFFSET_Y;
      oxyBg.position.set(0, barY);
      oxyFill.position.set(0, barY);

      diver.restTime = 0;

      diver.addChild(body, oxyBg, oxyFill);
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
    console.log(diver);
    if (diver) {
      if (diver.parent) {
        if (diver.targetStar?.isDiverTarget) {
          diver.targetStar.isDiverTarget = false;
        }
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
  deltaSeconds: number,
) {
  if (!startRopeCoordinate || !endRopeCoordinate) return;

  if (!diver.movementPhase) diver.movementPhase = "rest";

  let targetX = diver.x;
  let targetY = diver.y;

  const isResting =
    diver.movementPhase === "rest" || diver.movementPhase === "toStart";
  const oxygenDelta =
    (isResting
      ? OXYGEN_REGEN_ML_PER_SEC
      : -OXYGEN_CONSUMPTION_ML_PER_SEC -
        (diver.attachedStar ? diver.attachedStar.nominal : 0)) * deltaSeconds;
  diver.oxygenMl = Math.min(
    MAX_OXYGEN_ML,
    Math.max(0, (diver.oxygenMl ?? MAX_OXYGEN_ML) + oxygenDelta),
  );

  if (diver.oxyBg && diver.oxyFill) {
    const pct = (diver.oxygenMl ?? MAX_OXYGEN_ML) / MAX_OXYGEN_ML;
    diver.oxyFill.scale.x = Math.max(0, pct);
  }

  switch (diver.movementPhase) {
    case "rest": {
      let closestStar: StarSprite | undefined;
      starsSpritesArr.forEach((star) => {
        if (
          !star.isDiverTarget &&
          (!closestStar ||
            Math.abs(endRopeCoordinate.x - closestStar.x) >
              Math.abs(endRopeCoordinate.x - star.x))
        ) {
          closestStar = star;
        }
      });

      if (closestStar && diver.oxygenMl === MAX_OXYGEN_ML) {
        closestStar.isDiverTarget = true;
        diver.targetStar = closestStar;
        diver.movementPhase = "drop";
      }
      break;
    }
    case "drop": {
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
    }
    case "toStar": {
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

          const oxygenPerNominal = 50;

          diver.oxygenMl -= star.nominal * oxygenPerNominal;

          star.isFall = true;
          star.anchor.set(1, 0.75);

          if (star.parent === diver.parent && diver.parent) {
            const parent = diver.parent;
            const diverIndex = parent.getChildIndex(diver);
            parent.setChildIndex(star, Math.max(0, diverIndex - 1));
          }

          diver.movementPhase = "toEndX";
        }
        const scaleX = diver.x < startRopeCoordinate.x ? 1 : -1;
        diver.body.scale.x = scaleX;
      }

      if (diver.attachedStar) {
        diver.attachedStar.x = diver.x;
        diver.attachedStar.y = diver.y;
      }
      break;
    }
    case "toEndX": {
      targetX = endRopeCoordinate.x;
      if (Math.abs(diver.x - targetX) > distPerFrame) {
        diver.x += Math.sign(targetX - diver.x) * distPerFrame;
      } else {
        diver.x = targetX;
        diver.movementPhase = "ascend";
      }

      const scaleX = diver.x > startRopeCoordinate.x ? 1 : -1;
      diver.body.scale.x = scaleX;

      if (diver.attachedStar) {
        diver.attachedStar.scale.x = scaleX;
        diver.attachedStar.x = diver.x;
        diver.attachedStar.y = diver.y;
      }

      break;
    }
    case "ascend": {
      targetX = endRopeCoordinate.x;
      targetY = startRopeCoordinate.y;

      if (diver.attachedStar) {
        diver.attachedStar.x = diver.x;
        diver.attachedStar.y = diver.y;
      }

      if (Math.abs(diver.y - targetY) > distPerFrame) {
        const diverNextStopInd =
          diver.lastStopInd === undefined ? 0 : Number(diver.lastStopInd) + 1;

        const moveDiver = () => {
          diver.y += Math.sign(targetY - diver.y) * distPerFrame;
        };

        if (diver.y <= ropeStops[ropeStopsKeys[diverNextStopInd]]?.y) {
          if (
            diver.restTime < ropeStops[ropeStopsKeys[diverNextStopInd]].seconds
          ) {
            diver.restTime += deltaSeconds;
          } else {
            diver.lastStopInd = diverNextStopInd;
            moveDiver();
            diver.restTime = 0;
          }
        } else {
          moveDiver();
        }
      } else {
        diver.y = targetY;
        diver.lastStopInd = undefined;

        if (diver.attachedStar) {
          const starUid = diver.attachedStar.uid;
          diver.attachedStar.parent?.removeChild(diver.attachedStar);
          diver.attachedStar.destroy();
          deleteStarFunc(starUid);
          diver.attachedStar = undefined;
        }

        diver.movementPhase = "toStart";
      }
      break;
    }
    case "toStart": {
      targetX = diver.startX;
      targetY = startRopeCoordinate.y;

      if (Math.abs(diver.x - targetX) > distPerFrame) {
        diver.x += Math.sign(targetX - diver.x) * distPerFrame;
        diver.y = startRopeCoordinate.y;
      } else {
        diver.x = targetX;
        diver.y = startRopeCoordinate.y;

        diver.movementPhase = "rest";
        diver.targetStar = undefined;
      }
      diver.body.scale.x = -1;
      break;
    }
    default: {
      break;
    }
  }
}

export function animateDivers(
  time: Ticker,
  starsSpritesArr: StarSprite[],
  deleteStarFunc: (starUid: number) => void,
) {
  if (!diversSprites.length) return;
  if (!startRopeCoordinate || !endRopeCoordinate) return;

  const deltaSeconds = time.deltaMS / 1000;
  const distPerFrame = DIVER_SPEED * deltaSeconds;

  for (const diver of diversSprites) {
    animateSingleDiver(
      diver,
      starsSpritesArr,
      deleteStarFunc,
      distPerFrame,
      deltaSeconds,
    );
  }
}
