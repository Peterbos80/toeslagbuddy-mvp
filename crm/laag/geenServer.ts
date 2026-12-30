// De demo heeft geen server. Per ongeluk toch een server gebruiken kan dus niet.
const nooit = (): never => { throw new Error("De demo heeft geen server."); };
export const getDataProvider = nooit;
export const getAuthProvider = nooit;
