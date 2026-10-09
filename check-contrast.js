const colors = {
  paper: '#F5F0E6',
  card: '#FBF8F2',
  cardBorder: '#B9AE98',
  inset: '#EFE9DC',
  insetBorder: '#8F846F',
  ink: '#26231E',
  inkSoft: '#5A5347',
  primary: '#2F6B4F',
  accent: '#A84A22',
  successInk: '#1F5C31',
  successTint: '#DCEBDD',
  warningInk: '#6B4400',
  warningTint: '#F6E7C3',
  dangerInk: '#8A2A22',
  dangerTint: '#F3D9D4',
  infoInk: '#27506D',
  infoTint: '#DCE7EF',
  white: '#FFFFFF'
};

function hexToRgb(hex) {
  let r = parseInt(hex.slice(1, 3), 16);
  let g = parseInt(hex.slice(3, 5), 16);
  let b = parseInt(hex.slice(5, 7), 16);
  return {r, g, b};
}

function luminance(r, g, b) {
  const a = [r, g, b].map(function (v) {
    v /= 255;
    return v <= 0.03928
      ? v / 12.92
      : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function contrast(hex1, hex2) {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  const l1 = luminance(c1.r, c1.g, c1.b);
  const l2 = luminance(c2.r, c2.g, c2.b);
  const ratio = l1 > l2 
    ? ((l1 + 0.05) / (l2 + 0.05))
    : ((l2 + 0.05) / (l1 + 0.05));
  return ratio.toFixed(2);
}

const pairs = [
  {name: 'Ink on Paper', c1: colors.ink, c2: colors.paper, min: 4.5},
  {name: 'Ink Soft on Paper', c1: colors.inkSoft, c2: colors.paper, min: 4.5},
  {name: 'Ink on Card', c1: colors.ink, c2: colors.card, min: 4.5},
  {name: 'Ink Soft on Card', c1: colors.inkSoft, c2: colors.card, min: 4.5},
  {name: 'White on Primary', c1: colors.white, c2: colors.primary, min: 4.5},
  {name: 'White on Accent', c1: colors.white, c2: colors.accent, min: 4.5},
  {name: 'Success Ink on Tint', c1: colors.successInk, c2: colors.successTint, min: 4.5},
  {name: 'Warning Ink on Tint', c1: colors.warningInk, c2: colors.warningTint, min: 4.5},
  {name: 'Danger Ink on Tint', c1: colors.dangerInk, c2: colors.dangerTint, min: 4.5},
  {name: 'Info Ink on Tint', c1: colors.infoInk, c2: colors.infoTint, min: 4.5},
  {name: 'Inset Border on Inset', c1: colors.insetBorder, c2: colors.inset, min: 3.0}
];

console.log('--- Contrast Check Results ---');
console.log('Pair'.padEnd(25) + ' | Ratio | Required | Pass/Fail');
console.log('--------------------------|-------|----------|-----------');
pairs.forEach(p => {
  const r = parseFloat(contrast(p.c1, p.c2));
  const pass = r >= p.min ? 'PASS' : 'FAIL';
  console.log(`${p.name.padEnd(25)} | ${r.toFixed(2).padEnd(5)} | ${p.min.toFixed(1).padEnd(8)} | ${pass}`);
});
