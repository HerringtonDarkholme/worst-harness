// What stands on the screen in the dash while it switches on (boot.js): flat shapes, drawn in this order. The person who owns the project has approved shapes and colours: change neither.
//   d      a path as in SVG, filled      color  one of the two
//   dx     where it comes from, in the units of the path; from, to: when, in seconds since the glass came on
//   draw   [x0, x1]: it stands in its place and is laid bare from one end to the other in that time
// All of it stands after RUN seconds (boot.js).
export const BOX = [-60, -46, 1544, 192]; // x, y, width, height of the room that it needs; the letters stand in the middle of the height, the arc rises above them and runs far out to the right
export const RED = "#e8364f", WHITE = "#f4f6f8", ON_GLASS = { [RED]: "#d62541", [WHITE]: WHITE }; // the film over the cabin makes a red paler and lighter: with this one it is the approved red that is seen (measured)

const left = { color: RED, dx: -150, from: 0.02, to: 0.36 }, right = { color: WHITE, dx: 150, from: 0.02, to: 0.36 }, arc = { color: WHITE, draw: [1048, 1478], from: 0.34, to: 0.59 }; // the two halves lock into each other, then the arc runs through
export const MARK = [
  { ...left, d: "M0.0 0.0L118.0 0.0L103.0 21.0L71.0 21.0L71.0 100.0L47.0 100.0L47.0 21.0L15.0 21.0Z" },
  { ...left, d: "M154.0 0.0L268.0 0.0L254.0 21.0L168.0 21.0Z" },
  { ...left, d: "M154.0 39.5L268.0 39.5L254.0 60.5L168.0 60.5Z" },
  { ...left, d: "M154.0 79.0L268.0 79.0L254.0 100.0L168.0 100.0Z" },
  { ...left, d: "M304.0 0.0L418.0 0.0L403.0 20.0L327.0 20.0L327.0 39.5L404.0 39.5L390.0 60.0L304.0 60.0Z" },
  { ...right, d: "M411.0 39.5L418.0 39.5L418.0 79.0C418.0 90.5 408.6 100.0 397.0 100.0L326.0 100.0C320.5 100.0 313.7 96.1 310.9 91.4L304.0 80.0L390.0 80.0C392.8 80.0 395.0 77.8 395.0 75.0L395.0 62.0Z" },
  { ...left, d: "M454.0 0.0L477.0 0.0L477.0 80.0L568.0 80.0L553.0 100.0L454.0 100.0Z" },
  { ...right, d: "M483.0 0.0L547.0 0.0C558.5 0.0 568.0 9.4 568.0 21.0L568.0 52.0C568.0 63.5 558.5 73.0 547.0 73.0L483.0 73.0L483.0 54.0L540.0 54.0C542.8 54.0 545.0 51.8 545.0 49.0L545.0 24.0C545.0 21.2 542.8 19.0 540.0 19.0L483.0 19.0Z" },
  { ...left, d: "M604.0 0.0L718.0 0.0L704.0 21.0L618.0 21.0Z" },
  { ...right, d: "M604.0 39.5L718.0 39.5L718.0 100.0L695.0 100.0L695.0 60.0L627.0 60.0L627.0 100.0L604.0 100.0Z" },
  { ...right, d: "M754.0 21.0C754.0 9.4 763.5 0.0 775.0 0.0L846.0 0.0C852.6 0.0 861.1 4.0 865.0 9.0L872.0 18.0L783.0 18.0C780.2 18.0 778.0 20.2 778.0 23.0L778.0 77.0C778.0 79.8 780.2 82.0 783.0 82.0L872.0 82.0L865.0 91.0C861.1 96.0 852.6 100.0 846.0 100.0L775.0 100.0C763.5 100.0 754.0 90.5 754.0 79.0Z" },
  { ...right, d: "M908.0 0.0L1022.0 0.0L1022.0 18.0L908.0 18.0Z" },
  { ...right, d: "M908.0 34.0L1006.0 34.0L1006.0 52.0L932.0 52.0L932.0 82.0L1022.0 82.0L1022.0 100.0L908.0 100.0Z" },
  { ...arc, d: "M1048.0 100C1118.0 40 1208.0 -22 1478.0 -46C1253.0 -20 1166.0 40 1092.0 100Z" },
  { ...right, d: "M1060.0 0.0L1094.0 0.0L1134.0 38.0L1116.0 53.0Z" },
  { ...right, d: "M1193.0 44.0L1266.0 100.0L1232.0 100.0L1173.0 55.0Z" },
  { ...right, d: "M1160.0 65.0L1207.0 100.0L1173.0 100.0L1144.0 78.0Z" },
  { ...right, d: "M1126.0 87.0L1151.0 87.0L1168.0 100.0L1114.0 100.0Z" },
];
