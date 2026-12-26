import { useColorScheme, useWindowDimensions } from 'react-native';

// Pano de cozinha: branco, azul de risca e um fio vermelho que só marca o que está feito ou a contar.
const light = { bg: '#FFFFFF', soft: '#EEF2FC', line: '#D5DDF2', ink: '#131C3F', dim: '#56608A', blue: '#1F3FB5', onBlue: '#FFFFFF', red: '#D92B2B', onRed: '#FFFFFF', card: '#FFFFFF', veil: 'rgba(19,28,63,.45)' };
const dark: typeof light = { bg: '#0E1430', soft: '#1A2247', line: '#303A69', ink: '#F0F3FF', dim: '#A9B3DA', blue: '#9DB4FF', onBlue: '#0E1430', red: '#FF7B70', onRed: '#2A0705', card: '#151C3D', veil: 'rgba(0,0,0,.6)' };
export type Theme = typeof light;
export const useT = (): Theme => (useColorScheme() === 'dark' ? dark : light);
export const F = { m: 'Gabarito_500Medium', s: 'Gabarito_600SemiBold', b: 'Gabarito_700Bold' };
export function useSize() {
  const { width, height } = useWindowDimensions();
  return { width, height, tablet: width >= 740, wide: width >= 1000 };
}
export const euro = (n: number) => `${n.toFixed(2).replace('.', ',')} €`;
const D = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'], DL = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const M = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
export const dayShort = (d: Date) => D[d.getDay()];
export const dayLong = (d: Date) => DL[d.getDay()];
export const dateShort = (d: Date) => `${d.getDate()} ${M[d.getMonth()]}`;
