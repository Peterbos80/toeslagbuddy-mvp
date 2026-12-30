// Inloggen in de demo: gebruikersnaam test, wachtwoord test. Iedereen kan dat raden, dus er staan
// alleen verzonnen cliënten achter, in het geheugen van je eigen browser. Er is geen server.
import type { AuthProvider } from "ra-core";
import { canAccess } from "@/components/atomic-crm/providers/commons/canAccess";

const SLEUTEL = "tb-crm-demo";
const binnen = () => { try { return sessionStorage.getItem(SLEUTEL) === "ja"; } catch { return false; } };
export const authProvider: AuthProvider = {
  login: async ({ username, password }) => {
    if (String(username).trim().toLowerCase() !== "test" || password !== "test") throw new Error("ra.auth.sign_in_error");
    sessionStorage.setItem(SLEUTEL, "ja");
  },
  logout: async () => { sessionStorage.removeItem(SLEUTEL); },
  checkAuth: async () => { if (!binnen()) throw new Error("ra.auth.auth_check_error"); },
  checkError: async () => {},
  canAccess: async ({ signal: _signal, ...params }) => binnen() && canAccess("admin", params),
  getIdentity: async () => ({ id: 0, fullName: "Test Gebruiker", avatar: undefined }),
};
export { authProvider as inlog };
export const USER_STORAGE_KEY = "tb-crm-gebruiker";
