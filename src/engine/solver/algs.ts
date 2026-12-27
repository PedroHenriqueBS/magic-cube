export const TURN_U = ['U', "U'", 'U2'];
export const TURN_Y = ['y', "y'", 'y2'];
export const ALG = {
  corner: "R U R' U'",
  right: "U R U' R' U' F' U F",
  left: "U' L' U L U F U' F'",
  cross: "F R U R' U' F'",
  edges: "R U R' U R U2 R' U",
  place: "U R U' L' U R' U' L",
  twist: "R' D' R D",
  pyraFlip: "R' L R L' U L' U' L",
  pyraCycle: "R U' R' U' R U' R'",
  pyraCycle2: "R U R' U R U R'",
  skewb: "FR' FL FR FL'",
  skewbThree: "FR' FL FR FL' y2 FR' FL FR FL'",
  skewbTwo: "FR' FL FR FL' FR' FL FR FL' FR' FL FR FL'",
  sqLayers: '(1,0) / (-1,-1) / (0,1)',
  sqLayersNear: '(1,0) / (-1,-4) / (1,1) / (0,3) / (-1,0)',
  sqCorners: '(1,0) / (-1,2) / (-2,-2) / (3,0) / (-1,0)',
  sqEdges: '(0,-1) / (-3,0) / (1,1) / (2,-1) / (0,1)',
  sqParity: '/ (3,3) / (1,0) / (-2,-2) / (2,0) / (2,2) / (-1,0) / (-3,-3) / (-2,0) / (3,3) / (3,0) / (-1,-1) / (-3,0) / (1,1) / (-4,-3)',
  sqMiddle: '/ (6,0) / (6,0) / (6,0)',
  megaEdges: "R U R' U R U2' R'",
  megaPlace: "U' R' U L U' R U L'",
  megaTwist: "R' DR' R DR",
};

export const times = (n: number) => (n === 1 ? 'uma vez' : n === 2 ? 'duas vezes' : `${n} vezes`);
