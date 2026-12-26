import { memo, useEffect, useMemo, useState } from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';
import Svg, { Defs, G, Path, Pattern, Rect } from 'react-native-svg';
import { match } from './core/catalog';
import { baseTotal, toAmounts } from './core/shopping';
import { dish } from './core/dish';
import { photoUri } from './platform/photos';
import type { Recipe } from './core/types';

let n = 0;
/** As riscas do pano são os ingredientes: a cor de cada um, com largura conforme o peso na receita. */
function stripes(r: Recipe) {
  const m = new Map<string, number>();
  for (const i of r.ingredients) {
    const it = match(i.name);
    if (!it || it.id === 'sal' || it.id === 'agua') continue;
    const b = baseTotal(toAmounts(i, 1 / r.servings, it), it) ?? 20;
    m.set(it.color, (m.get(it.color) ?? 0) + Math.sqrt((it.base === 'un' ? b * 60 : b) + 2));
  }
  const top = [...m].sort((a, b) => b[1] - a[1]).slice(0, 6);
  if (!top.length) return [['#1F3FB5', 10], ['#EEF2FC', 26]] as [string, number][];
  const sum = top.reduce((t, x) => t + x[1], 0);
  const out = top.map(([c, w]) => [c, Math.max(2.5, (w / sum) * 40)] as [string, number]);
  // intercala largos e estreitos para parecer tecido e não gráfico
  return out.filter((_, i) => i % 2 === 0).concat(out.filter((_, i) => i % 2).reverse());
}

/** A foto do prato, se houver; senão, um prato desenhado a partir dos ingredientes. */
export const Cloth = memo(function Cloth({ recipe, style, scale = 1 }: { recipe: Recipe; style?: StyleProp<ViewStyle>; scale?: number }) {
  const id = useMemo(() => `pano${n++}`, []);
  const [bad, setBad] = useState(false);
  const s = useMemo(() => stripes(recipe), [recipe]);
  const plate = useMemo(() => (recipe.image && !bad ? null : dish(recipe).parts), [recipe, bad]);
  useEffect(() => setBad(false), [recipe.image]);
  if (!plate) return <View style={[{ overflow: 'hidden', backgroundColor: '#D5DDF2' }, style]}><Image accessible={false} source={{ uri: photoUri(recipe.image!) }} onError={() => setBad(true)} style={{ width: '100%', height: '100%' }} resizeMode="cover" /></View>;
  const size = s.reduce((t, x) => t + x[1] + 2, 0);
  let x = 0;
  const pos = s.map(([c, w]) => { const p = x; x += w + 2; return [c, w, p] as const; });
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: '#FFF' }, style]} accessible={false}>
      <Svg width="100%" height="100%" style={{ position: 'absolute' }}>
        <Defs>
          <Pattern id={id} patternUnits="userSpaceOnUse" width={size} height={size} patternTransform={`scale(${scale * 1.5})`}>
            <Rect width={size} height={size} fill="#FBFAF6" />
            {pos.map(([c, w, p], i) => <Rect key={i} x={p} y={0} width={w} height={size} fill={c} opacity={.42} />)}
            {pos.map(([c, w, p], i) => <Rect key={`h${i}`} y={p} x={0} height={w} width={size} fill={c} opacity={.28} />)}
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      <Svg width="100%" height="100%" viewBox="-8 -8 216 216" style={{ position: 'absolute' }}>
        <G>{plate.map((p, i) => <Path key={i} d={p.d} fill={p.fill ?? 'none'} stroke={p.stroke} strokeWidth={p.w} strokeLinecap="round" strokeLinejoin="round" opacity={p.o ?? 1} />)}</G>
      </Svg>
    </View>
  );
});
