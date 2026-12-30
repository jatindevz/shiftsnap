Pod::Spec.new do |s|
  s.name = 'RosterReader'
  s.version = '1.0.0'
  s.summary = 'On-device roster reader'
  s.author = 'ShiftSnap'
  s.homepage = 'https://expo.dev'
  s.license = '0BSD'
  s.platforms = { :ios => '16.4' }
  s.swift_version = '5.9'
  s.source = { git: 'https://github.com/expo/expo.git' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
