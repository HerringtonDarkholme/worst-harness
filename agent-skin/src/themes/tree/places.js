// The one map of the picture "in the fork" (concepts/tree/in-tree-2-in-the-fork.png), shared by all parts of the theme.
// u goes 0..1 from left to right, v 0..1 from top to bottom of the 16:9 picture. World: the picture is 16 x 9 units at z = 0 (the bough),
// the camera stands at z = 20 and looks along -z. Far layers have z < 0, near ones z > 0. y points up.
export const CAMERA = { z: 20, fov: (2 * Math.atan(4.5 / 20) * 180) / Math.PI };
export const at = (u, v, z = 0) => [(u - 0.5) * 16, (0.5 - v) * 9, z];
// Light of the picture: soft sun behind mist from the upper left, pale sky all around, green-brown from below.
export const LIGHT = { sun: [-0.62, 0.55, 0.56], sunColor: "#fff1d8", sky: "#dfe8ee", ground: "#6d6a45" };
// Upper edge of the bough: things stand here.
export const BOUGH = [[0, 0.78], [0.13, 0.82], [0.3, 0.78], [0.5, 0.8], [0.65, 0.76], [0.8, 0.71]];
export const PLACES = { knot: [0.67, 0.875], bird: [0.56, 0.78], fern: [0.82, 0.9], words: { left: 0.05, right: 0.42, top: 0.08, bottom: 0.72 } };
