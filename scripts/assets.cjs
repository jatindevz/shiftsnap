const { Resvg } = require('@resvg/resvg-js'),
  fs = require('node:fs');
for (const [file, size] of Object.entries({
  icon: 1024,
  'android-icon-foreground': 1024,
  'splash-icon': 512,
  favicon: 96,
  notification: 96,
})) {
  const full = ['icon', 'splash-icon', 'favicon'].includes(file);
  const shape =
    '<g fill="none" stroke="white" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M26 51h15l11-19h22L62 52H46L36 69H26"/><path d="M50 69h13l11-18" stroke="' +
    (file === 'notification' ? 'white' : '#FFCF7D') +
    '"/></g>';
  let svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' +
    size +
    '" height="' +
    size +
    '">' +
    (full
      ? '<rect width="100" height="100" rx="' + (file === 'icon' ? 0 : 24) + '" fill="#5143CF"/>'
      : '') +
    shape +
    '</svg>';
  fs.writeFileSync('assets/' + file + '.png', new Resvg(svg).render().asPng());
}
