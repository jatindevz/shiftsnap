const { Resvg } = require('@resvg/resvg-js'),
  fs = require('node:fs');
const rows = [
  ['Name', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  ['Asha', 'N', 'OFF', 'M', 'M', 'E', 'E', 'OFF'],
  ['Dev', 'D', 'E', 'OFF', 'N', 'N', 'OFF', 'D'],
  ['Mira', 'M', 'M', 'D', 'OFF', 'D', 'E', 'OFF'],
];
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1520" height="500"><rect width="100%" height="100%" fill="white"/>' +
  rows
    .map((r, i) =>
      r
        .map(
          (t, j) =>
            '<rect x="' +
            (j * 182 + 33) +
            '" y="' +
            (i * 108 + 29) +
            '" width="182" height="108" stroke="#b8c4db" fill="' +
            (i ? '#ffffff' : '#eff4ff') +
            '"/><text text-anchor="middle" font-family="DejaVu Sans" x="' +
            (j * 182 + 124) +
            '" y="' +
            (i * 108 + 101) +
            '" fill="#171B33" font-size="50">' +
            t +
            '</text>',
        )
        .join(''),
    )
    .join('') +
  '</svg>';
fs.writeFileSync('samples/roster.png', new Resvg(svg).render().asPng());
fs.writeFileSync('samples/roster.csv', rows.map((r) => r.join(',')).join('\n'));
