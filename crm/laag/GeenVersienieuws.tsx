// Het Engelse versienieuws van Atomic CRM tonen we niet. Wie het adres kent, komt op het overzicht.
import { Navigate } from "react-router";

export const ChangelogPage = () => <Navigate to="/" replace />;
ChangelogPage.path = "/changelog";
