import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { Draft } from './core/extract';
export type Stack = {
  Tabs: undefined;
  Recipe: { id: string; servings?: number };
  Editor: { id?: string; draft?: Draft; books?: string[] };
  Import: { text?: string; video?: { uri: string; mime: string } } | undefined;
  Swipe: undefined;
  Pick: { slot: string };
  Cook: { id: string; servings: number; step?: number };
};
export const useNav = () => useNavigation<NativeStackNavigationProp<Stack>>();
