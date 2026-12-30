// Is dit de demo of een echt kantoor? Eén plek, zodat elk scherm hetzelfde weet.
export type Kantoor = { id: string; naam: string; eind: string | null; alleenLezen: boolean; eigenaar: boolean; wilDoor?: boolean };
export const staat: { kantoor: Kantoor | null; beheer: () => void } = { kantoor: null, beheer: () => {} };
