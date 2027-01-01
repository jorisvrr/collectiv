/**
 * Values of the model, lamps, materials and camera, the same as object.blend and assets/shaders/scene.json in the handoff.
 * A plate is 1.9 units wide and high. The seven plates stand behind each other on the y axis, the camera looks from negative y.
 * If the shape changes, also change the constants in the fragment shader: shadows and reflections are calculated from them.
 */
export const HALF_SIZE = 0.95;
export const DISTANCE = 17.5;
export const FOCAL = 137 / 18;
/** Indices for each plate. */
export const PLATE_INDICES = 2292;

/** Start of each plate on the axis and its thickness. */
export const plateStart = [-1.011, -0.529, -0.417, -0.155, -0.043, 0.599, 0.711];
export const plateThickness = [0.46, 0.09, 0.24, 0.09, 0.62, 0.09, 0.3];

/** Reflectance (r, g, b) and roughness, which includes the fine blasted grain. Fitted against the Blender render. */
const material = {
  blasted: [0.55, 0.55, 0.561, 0.445],
  polished: [0.8, 0.8, 0.816, 0.09],
  dark: [0.092, 0.0938, 0.0994, 0.36],
  satin: [0.62, 0.62, 0.6324, 0.32],
};
export const plateMaterials = [
  material.blasted,
  material.polished,
  material.dark,
  material.polished,
  material.blasted,
  material.dark,
  material.satin,
].flat();

export type Vec3 = [number, number, number];
export type Lamp = { position: Vec3; size: [number, number]; power: number };
export const lamps: Lamp[] = [
  // key light, follows the pointer
  {
    position: [-3.5999999046325684, -2.200000047683716, 3.4000000953674316],
    size: [0.699999988079071, 5.0],
    power: 260,
  },
  // right edge
  { position: [4.199999809265137, 1.600000023841858, 1.0], size: [0.3499999940395355, 5.0], power: 230 },
  // top
  { position: [0.0, 2.200000047683716, 5.0], size: [5.0, 0.5], power: 200 },
  // left edge behind the object, warm light in the last scene
  { position: [-4.5, 2.799999952316284, -1.0], size: [0.25, 5.0], power: 110 },
  // low front fill
  { position: [1.2000000476837158, -6.0, -3.200000047683716], size: [4.0, 0.6000000238418579], power: 26 },
  // front softbox
  { position: [-2.200000047683716, -8.0, 5.199999809265137], size: [3.200000047683716, 1.100000023841858], power: 420 },
];

/** Neutral response of AgX, medium high contrast. 256 values from 0 to 65280, input log2 from -12 to +8. */
export const toneCurve = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 5, 7, 9, 12, 16, 20, 25, 31, 38, 46, 54, 64, 74, 87,
  101, 116, 131, 149, 170, 192, 217, 243, 272, 305, 340, 378, 417, 462, 513, 567, 624, 683, 752, 828, 906, 991, 1079,
  1183, 1294, 1410, 1533, 1665, 1819, 1979, 2149, 2326, 2524, 2743, 2962, 3181, 3400, 3643, 3894, 4145, 4395, 4646,
  4934, 5223, 5511, 5800, 6099, 6433, 6767, 7101, 7435, 7794, 8181, 8568, 8955, 9342, 9775, 10225, 10675, 11126, 11576,
  12097, 12621, 13145, 13669, 14210, 14819, 15428, 16036, 16645, 17297, 17999, 18701, 19403, 20105, 20877, 21677, 22478,
  23278, 24079, 24964, 25854, 26745, 27635, 28534, 29466, 30399, 31334, 32268, 33183, 34076, 34968, 35861, 36753, 37598,
  38422, 39245, 40068, 40891, 41641, 42387, 43134, 43880, 44611, 45280, 45950, 46618, 47287, 47925, 48520, 49117, 49713,
  50309, 50860, 51390, 51920, 52450, 52980, 53453, 53923, 54394, 54863, 55323, 55739, 56157, 56573, 56990, 57387, 57756,
  58127, 58497, 58867, 59210, 59539, 59868, 60198, 60527, 60823, 61117, 61410, 61704, 61993, 62255, 62518, 62780, 63043,
  63294, 63529, 63765, 64000, 64235, 64449, 64653, 64858, 65061, 65265, 65280, 65280, 65280, 65280, 65280, 65280, 65280,
  65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280,
  65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280,
  65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280, 65280,
  65280, 65280, 65280, 65280, 65280, 65280,
];
