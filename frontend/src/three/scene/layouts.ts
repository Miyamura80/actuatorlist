import { Euler } from "three";

export type Layout = "wide" | "tall";

// Wide frames lay the assembly axis left to right; tall ones stand it up.
export const ROOT_ROTATION: Record<Layout, Euler> = {
    wide: new Euler(0, Math.PI / 2, 0),
    tall: new Euler(-Math.PI / 2, 0, 0),
};
// Camera directions. Constants, because a new array would refit the camera
// and undo the viewer's own turn of the model.
export const VIEW_DIR: Record<Layout, [number, number, number]> = {
    wide: [0.62, 0.36, 0.78],
    tall: [0.62, 0.42, 0.66],
};
