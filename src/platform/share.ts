export interface Shared { text?: string; video?: { uri: string; mime: string } }
/** No browser não há partilha recebida de outras apps. */
export function useShared(_on: (s: Shared) => void) {}
