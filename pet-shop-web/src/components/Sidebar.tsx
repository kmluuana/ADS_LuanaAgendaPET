import {
  useEffect,
  useState,
} from "react";

import {
  NavLink,
  useNavigate,
} from "react-router";

import {
  CalendarDays,
  LayoutDashboard,
  PawPrint,
  Scissors,
  Users,
} from "lucide-react";

type PerfilUsuario =
  | "CLIENTE"
  | "ATENDENTE"
  | "ADMINISTRADOR";

type Usuario = {
  id: number;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  clienteId?: number | null;
};

type AuthResponse = {
  usuario: Usuario;
};

export default function Sidebar() {
  const navigate = useNavigate();

  const [
    perfil,
    setPerfil,
  ] = useState<PerfilUsuario | null>(
    null,
  );

  useEffect(() => {
    async function carregarUsuario() {
      try {
        const response =
          await fetch(
            "/api/auth/me",
            {
              credentials:
                "include",
            },
          );

        if (!response.ok) {
          return;
        }

        const data =
          (await response.json()) as AuthResponse;

        setPerfil(
          data.usuario.perfil,
        );
      } catch {
        setPerfil(null);
      }
    }

    void carregarUsuario();
  }, []);

  async function handleLogout() {
    try {
      await fetch(
        "/api/auth/logout",
        {
          method: "POST",
          credentials:
            "include",
        },
      );
    } finally {
      navigate(
        "/login",
      );
    }
  }

  const podeAdministrar =
    perfil === "ADMINISTRADOR";

  const tituloPets =
    perfil === "CLIENTE"
      ? "Meus Pets"
      : "Pets";

  return (
    <aside className="dashboard-sidebar">
      <div>
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            <PawPrint
              size={24}
              strokeWidth={2.2}
            />
          </div>

          <div>
            <strong>
              MeuPet
            </strong>

            <span>
              Gestão simples
            </span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLink
            to="/dashboard"
            className={({
              isActive,
            }) =>
              `sidebar-link ${
                isActive
                  ? "active"
                  : ""
              }`
            }
          >
            <span className="nav-icon">
              <LayoutDashboard
                size={18}
                strokeWidth={2}
              />
            </span>

            Dashboard
          </NavLink>

          <NavLink
            to="/pets"
            className={({
              isActive,
            }) =>
              `sidebar-link ${
                isActive
                  ? "active"
                  : ""
              }`
            }
          >
            <span className="nav-icon">
              <PawPrint
                size={18}
                strokeWidth={2}
              />
            </span>

            {tituloPets}
          </NavLink>

          <NavLink
            to="/agendamentos"
            className={({
              isActive,
            }) =>
              `sidebar-link ${
                isActive
                  ? "active"
                  : ""
              }`
            }
          >
            <span className="nav-icon">
              <CalendarDays
                size={18}
                strokeWidth={2}
              />
            </span>

            Agendamentos
          </NavLink>

          {podeAdministrar && (
            <>
              <div className="admin-menu-label">
                Administração
              </div>

              <NavLink
                to="/admin/profissionais"
                className={({
                  isActive,
                }) =>
                  `sidebar-link ${
                    isActive
                      ? "active"
                      : ""
                  }`
                }
              >
                <span className="nav-icon">
                  <Users
                    size={18}
                    strokeWidth={2}
                  />
                </span>

                Profissionais
              </NavLink>

              <NavLink
                to="/admin/servicos"
                className={({
                  isActive,
                }) =>
                  `sidebar-link ${
                    isActive
                      ? "active"
                      : ""
                  }`
                }
              >
                <span className="nav-icon">
                  <Scissors
                    size={18}
                    strokeWidth={2}
                  />
                </span>

                Serviços
              </NavLink>
            </>
          )}
        </nav>
      </div>

      <button
        className="sidebar-logout"
        type="button"
        onClick={
          handleLogout
        }
      >
        Sair
      </button>
    </aside>
  );
}