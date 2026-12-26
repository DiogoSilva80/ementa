import Svg, { Path } from 'react-native-svg';
const P = {
  week: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  basket: 'M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6M9 14v3M15 14v3M12 14v3',
  prefs: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M5 12.5l4.5 4.5L19 7.5', x: 'M6 6l12 12M18 6L6 18',
  left: 'M15 5l-7 7 7 7', right: 'M9 5l7 7-7 7', heart: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.2 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z',
  link: 'M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17',
  video: 'M4 6h11v12H4zM15 10l5-3v10l-5-3', pen: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  share: 'M12 15V4M8 7.5L12 4l4 3.5M6 11H5v9h14v-9h-1', cards: 'M8 5h11v14H8zM5 8v11M8 5', spark: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18.5 16v4M16.5 18h4',
  camera: 'M4 8h4l1.5-3h5L16 8h4v11H4zM12 10.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z', search: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM16 16l4.5 4.5', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', timer: 'M12 7a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM12 10.5V14l2.5 1.5M9.5 3h5', home: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4', move: 'M7 8h12M16 5l3 3-3 3M17 16H5M8 13l-3 3 3 3', pot: 'M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.5 12H5M19 12h2.5M9 6V4M12 6V3M15 6V4',
};
export type IconName = keyof typeof P;
export const Icon = ({ name, size = 24, color, fill }: { name: IconName; size?: number; color: string; fill?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"><Path d={P[name]} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill={fill ? color : 'none'} /></Svg>
);
