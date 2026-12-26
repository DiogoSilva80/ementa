import { useState } from 'react';
import { View } from 'react-native';
import { BY_ID } from '../core/catalog';
import { Diet, MEALS } from '../core/types';
import { useStore } from '../store';
import { euro, useSize, useT } from '../theme';
import { Btn, Chip, Field, IconBtn, Page, Row, Stepper, Txt } from '../ui';

const DIETS: [Diet, string][] = [['tudo', 'De tudo'], ['pescetariana', 'Pescetariana'], ['vegetariana', 'Vegetariana'], ['vegana', 'Vegana']];
const TIMES: [number | null, string][] = [[null, 'Sem limite'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 hora']];

export function Settings() {
  const { prefs: p, setPrefs, prices, setPrice } = useStore(), t = useT(), { tablet } = useSize();
  const [avoid, setAvoid] = useState(p.avoid.join(', ')), [budget, setBudget] = useState(p.budget ? String(p.budget) : '');
  const [goal, setGoal] = useState(p.kcalGoal ? String(p.kcalGoal) : ''), g = parseInt(goal, 10), low = g > 0 && g < 1500;
  const mine = Object.entries(prices[p.zone] ?? {});
  const col = { flex: tablet ? 1 : undefined, gap: 26 } as const;
  return (
    <Page max={980}>
      <Txt v="h1" style={{ marginBottom: 20 }}>Preferências</Txt>
      <View style={{ flexDirection: tablet ? 'row' : 'column', gap: tablet ? 48 : 26 }}>
        <View style={col}>
          <Row style={{ justifyContent: 'space-between' }}><Txt v="h3">Pessoas à mesa</Txt><Stepper label="Pessoas" value={p.people} onChange={people => setPrefs({ people })} max={16} /></Row>
          <View style={{ gap: 8 }}><Txt v="h3">Refeições a planear</Txt><Row wrap>{MEALS.map(m => <Chip key={m.id} label={m.label} on={p.meals.includes(m.id)} onPress={() => { const x = p.meals.includes(m.id) ? p.meals.filter(i => i !== m.id) : [...p.meals, m.id]; if (x.length) setPrefs({ meals: MEALS.map(i => i.id).filter(i => x.includes(i)) }); }} />)}</Row></View>
          <View style={{ gap: 8 }}><Txt v="h3">O que comem</Txt><Row wrap>{DIETS.map(([d, l]) => <Chip key={d} label={l} on={p.diet === d} onPress={() => setPrefs({ diet: d })} />)}</Row>
            <Row wrap><Chip label="Sem glúten" on={p.noGluten} onPress={() => setPrefs({ noGluten: !p.noGluten })} /><Chip label="Sem lactose" on={p.noLactose} onPress={() => setPrefs({ noLactose: !p.noLactose })} /></Row>
            <Txt v="small" dim>O filtro lê os nomes dos ingredientes. Se há uma alergia em casa, confirma sempre os rótulos.</Txt></View>
          <Field label="Ingredientes a evitar" value={avoid} onChangeText={v => { setAvoid(v); setPrefs({ avoid: v.split(',').map(s => s.trim()).filter(Boolean) }); }} placeholder="coentros, beringela" hint="Separa com vírgulas." />
          <View style={{ gap: 8 }}><Txt v="h3">Tempo máximo na cozinha</Txt><Row wrap>{TIMES.map(([m, l]) => <Chip key={l} label={l} on={p.maxMinutes === m} onPress={() => setPrefs({ maxMinutes: m })} />)}</Row></View>
        </View>
        <View style={col}>
          <View style={{ gap: 10 }}>
            <Txt v="h3">Calorias</Txt>
            <Row wrap><Chip label="Mostrar" on={p.showKcal} onPress={() => setPrefs({ showKcal: true })} /><Chip label="Esconder" on={!p.showKcal} onPress={() => setPrefs({ showKcal: false })} /></Row>
            {p.showKcal && <Field label="Meta diária por pessoa, em kcal" value={goal} onChangeText={v => { setGoal(v); const n = parseInt(v, 10); setPrefs({ kcalGoal: n >= 1500 && n <= 6000 ? n : null }); }} keyboardType="number-pad" placeholder="Sem meta" hint={low ? 'A app só aceita metas a partir de 1500 kcal. Abaixo disso, fala com um médico ou nutricionista.' : 'Opcional.'} />}
          </View>
          <Field label="Orçamento por semana, em euros" value={budget} onChangeText={v => { setBudget(v); const n = parseFloat(v.replace(',', '.')); setPrefs({ budget: n > 0 ? n : null }); }} keyboardType="decimal-pad" placeholder="Sem limite" />
          <Field label="Zona ou supermercado" value={p.zone} onChangeText={zone => setPrefs({ zone })} hint="Cada zona guarda os seus preços. Começas com estimativas e corriges na lista de compras." />
          {mine.length > 0 && <View><Txt v="h3" style={{ marginBottom: 6 }}>Os teus preços em {p.zone}</Txt>{mine.map(([id, x]) => { const i = BY_ID.get(id); return i && <Row key={id} style={{ borderTopWidth: 1, borderTopColor: t.line }}><Txt style={{ flex: 1 }}>{i.label}</Txt><Txt v="strong">{euro(x.price)}/{{ g: 'kg', ml: 'L', un: 'un.' }[i.base]}</Txt><IconBtn icon="x" label={`Apagar preço de ${i.label}`} color={t.dim} onPress={() => setPrice(id, null)} /></Row>; })}</View>}
          <View style={{ gap: 14, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 20 }}>
            <Txt v="h2">Vídeos e fotos com IA</Txt>
            <Txt dim>Para ler receitas de um vídeo e gerar fotos dos pratos, liga aqui o teu servidor.</Txt>
            <Field label="Endereço do servidor" value={p.serverUrl} onChangeText={serverUrl => setPrefs({ serverUrl })} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://…" />
            <Field label="Código de acesso" value={p.serverCode} onChangeText={serverCode => setPrefs({ serverCode })} autoCapitalize="none" autoCorrect={false} secureTextEntry autoComplete="off" />
          </View>
        </View>
      </View>
    </Page>
  );
}
