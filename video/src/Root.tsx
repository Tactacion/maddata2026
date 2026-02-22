import { Composition } from "remotion";
import { ArclinePresentation } from "./Composition";
import { TOTAL_FRAMES, FPS, WIDTH, HEIGHT } from "./constants";

export const RemotionRoot = () => {
  return (
    <Composition
      id="ArclinePresentation"
      component={ArclinePresentation}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{}}
    />
  );
};
