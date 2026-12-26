import { useState } from "react";
import type { Session } from "../application/ports";
import { useAccount } from "./AccountContext";
import { DeleteAccount } from "./DeleteAccount";

/** Lo de la cuenta, en un desplegable al final del menú. Sin sesión, el botón para entrar. */
export function AccountMenu({ session: { user, loginAvailable } }: { session: Session }) {
  const account = useAccount();
  const [problem, setProblem] = useState("");

  if (!user) return loginAvailable && <a className="login" href="/api/auth/discord">Entrar con Discord</a>;

  async function logout() {
    try {
      await account.logout();
      location.reload();
    } catch {
      setProblem("No pude cerrar la sesión.");
    }
  }

  return <>
    <button className="who" popoverTarget="account">
      {user.avatarUrl && <img className="avatar" src={user.avatarUrl} alt="" />}
      <span>{user.name}</span>
    </button>
    <div id="account" popover="auto">
      <a href={`?perfil=${user.id}`}>Ver mi perfil</a>
      <button onClick={logout}>Salir</button>
      <DeleteAccount />
      <p className="alert" role="alert">{problem}</p>
    </div>
  </>;
}
