import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, RadialGradient, Path, Circle, Rect, G } from 'react-native-svg';
import { range } from '../model';
const buildings = [
  [-12, 48, 26],
  [15, 55, 30],
  [40, 34, 29],
  [56, 70, 25],
  [82, 54, 16],
  [99, 45, 40],
  [135, 52, 23],
  [159, 69, 23],
  [178, 56, 21],
  [199, 88, 22],
  [218, 64, 16],
  [236, 93, 22],
  [261, 105, 18],
  [280, 70, 26],
  [307, 90, 29],
  [340, 118, 21],
  [363, 89, 38],
];
const windows = buildings
  .map(([x, h, w], i) =>
    range(Math.floor(w / 6) - 1)
      .map((j) =>
        range(Math.floor((h - 29) / 8))
          .filter((k) => (i * 3 + j * 11 + k * 3) % 7 < 3)
          .map((k) => 'M' + (x + 4 + j * 6) + ' ' + (208 - h + k * 8) + 'h2.7v3h-2.7z')
          .join(''),
      )
      .join(''),
  )
  .join('');
export function Scene({ day = false }: { day?: boolean }) {
  const sky = day ? ['#306597', '#729ECA', '#FFD5A5'] : ['#272266', '#6655BA', '#F8998C'];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 380 220" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="ssSky" x1="10%" y1="0%" x2="25%" y2="93%">
            <Stop stopColor={sky[0]} />
            <Stop offset="58%" stopColor={sky[1]} />
            <Stop offset="1" stopColor={sky[2]} />
          </LinearGradient>
          <LinearGradient id="veil" x1="0%" x2="100%" y1="0%" y2="0%">
            <Stop stopColor={day ? '#164273' : '#221F5F'} stopOpacity="0.94" />
            <Stop offset="40%" stopColor={day ? '#204875' : '#292465'} stopOpacity="0.73" />
            <Stop offset="76%" stopColor="#262062" stopOpacity="0" />
          </LinearGradient>
          <RadialGradient id="glow">
            <Stop stopColor="#FFE5B4" stopOpacity="0.48" />
            <Stop offset="1" stopColor="#FFC081" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width="380" height="220" fill="url(#ssSky)" />
        <Circle cx="304" cy="57" r="65" fill="url(#glow)" />
        {day ? (
          <Circle cx="304" cy="54" r="24" fill="#FFF0BD" />
        ) : (
          <G>
            <Path d="M313 27A24 24 0 1 0 328 64A23 23 0 0 1 313 27Z" fill="#FFF0C3" />
            {range(36).map((i) => (
              <Circle
                key={i}
                cx={(i * 113) % 380}
                cy={12 + ((i * 61) % 85)}
                r={0.55 + (i % 4) * 0.26}
                opacity={0.54 + (i % 3) * 0.15}
                fill="white"
              />
            ))}
            <Path
              d="M268 44l1.5 4.5 4.5 1.5-4.5 1.5-1.5 4.5-1.5-4.5-4.5-1.5 4.5-1.5zm79 18 1 3.5 3.5 1-3.5 1-1 3.5-1-3.5-3.5-1 3.5-1z"
              fill="#FFF2D7"
            />
          </G>
        )}
        <Path
          d="M173 93h96q-4-8-20-8c-5-10-22-12-28-6-6-11-26-7-28 6q-15 0-20 8M310 96h90V74c-16-10-38-3-42 7q-16-3-20 6-17-1-28 9"
          fill="#FFDECF"
          opacity={day ? 0.7 : 0.22}
        />
        <Path
          d="M0 134L57 108 124 143Q165 134 193 141T265 110L314 131 380 99V220H0Z"
          fill={day ? '#7893BC' : '#7C67B6'}
        />
        <Path
          d="M0 145L87 132 167 147 236 117 286 138 346 101 380 129V220H0Z"
          fill={day ? '#617FA3' : '#68538E'}
        />
        <Path
          d="M0 159h16v-25h25v10h53v-18h19v17h41v-20h22v-17h15v20h12v-18h19V91h10v24h20v21h34V91h16v50h17v-27h20v14h20V89h21v131H0Z"
          fill={day ? '#466390' : '#524683'}
        />
        <Path d="M264 107V95h4V76h2v19h4v12zm81-4V87h3V69h1v18h7v16" fill="#363663" />
        {buildings.map(([x, h, w], i) => (
          <Rect
            key={x}
            x={x}
            y={204 - h}
            height={h}
            width={w}
            fill={day ? (i % 2 ? '#405784' : '#324970') : i % 2 ? '#35316C' : '#282655'}
          />
        ))}
        <Path d={windows} fill="#FFCC86" opacity="0.83" />
        <Path d="M0 182Q99 140 252 165T400 170V220H0Z" fill="#222048" />
        <Path d="M68 200l332-28m-260 38 245-23" stroke="#FAAF65" opacity="0.55" strokeWidth="1.2" />
        <Path d="M60 202 380 175 380 194 60 214Z" fill="#131735" />
        <G transform="translate(208,151) rotate(-5)">
          <Path d="M1 30h172" stroke="#FDD28B" strokeWidth="1.8" />
          <Path d="M3 27q0-6 9-13Q19 6 27 6h147v21Z" fill="#FFB640" />
          <Path d="M6 23q12-14 19-14h9v12H6z" fill="#283256" />
          <Path d="M28 8h4v14h-4z" fill="#FFDD8E" />
          {range(10).map((i) => (
            <Rect
              key={i}
              x={39 + 13 * i}
              y="10"
              width="10"
              height="8"
              rx="1.8"
              fill={i % 4 ? '#272749' : '#915464'}
            />
          ))}
          <Path d="M34 22h135" stroke="#E57335" strokeWidth="2.3" />
          <Path d="M3 23l-33 8H7Z" fill="#FFDB85" opacity="0.5" />
          <Circle cx="7" cy="24" r="2" fill="#FFF9B4" />
        </G>
        <Path d="M0 204l381-32v5L0 210zM0 210h380v10H0zm241-23v33h10v-33zm83-7v40h10v-40z" fill="#151738" />
        <Path d="M0 218q96-54 223-7l74-8 83 7v10H0Z" fill="#1B1D47" />
        <Rect width="380" height="220" fill="url(#veil)" />
      </Svg>
    </View>
  );
}
