const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs'),
  path = require('path');
module.exports = (config) =>
  withDangerousMod(
    withAndroidManifest(config, (c) => {
      c.modResults.manifest.application[0].$['android:networkSecurityConfig'] = '@xml/shift_local';
      return c;
    }),
    [
      'android',
      async (c) => {
        const dir = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res/xml');
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(
          path.join(dir, 'shift_local.xml'),
          '<network-security-config><base-config cleartextTrafficPermitted="false"/><domain-config cleartextTrafficPermitted="true"><domain includeSubdomains="false">127.0.0.1</domain><domain includeSubdomains="false">localhost</domain></domain-config></network-security-config>',
        );
        return c;
      },
    ],
  );
