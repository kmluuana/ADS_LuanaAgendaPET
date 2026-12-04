import {
  useEffect,
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router";

import {
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  CircleCheckBig,
  Clock3,
  PawPrint,
  XCircle,
} from "lucide-react";

import Sidebar from "../components/Sidebar";

import "./DashboardPage.css";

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

type Pet = {
  id: number;
  nome: string;
  especie: string;
  raca?: string | null;
  ativo: boolean;
};

type Servico = {
  id: number;
  nome: string;
  duracao: number;
};

type Profissional = {
  id: number;
  nome: string;
};

type StatusAgendamento =
  | "AGENDADO"
  | "CONCLUIDO"
  | "CANCELADO";

type Agendamento = {
  id: number;
  dataHora: string;
  status: StatusAgendamento;

  pet: Pet;
  servico: Servico;
  profissional: Profissional;
};

type ApiError = {
  message?: string;
};

async function obterMensagemErro(
  response: Response,
  fallback: string,
) {
  try {
    const body =
      (await response.json()) as ApiError;

    return body.message || fallback;
  } catch {
    return fallback;
  }
}

function obterIniciais(
  nome?: string | null,
) {
  const nomeLimpo =
    nome?.trim();

  if (!nomeLimpo) {
    return "MP";
  }

  const partes =
    nomeLimpo
      .split(/\s+/)
      .filter(Boolean);

  if (partes.length === 1) {
    return partes[0]
      .slice(0, 2)
      .toUpperCase();
  }

  return (
    partes[0][0] +
    partes[
      partes.length - 1
    ][0]
  ).toUpperCase();
}

function formatarDia(
  dataHora: string,
) {
  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day: "2-digit",
    },
  ).format(
    new Date(dataHora),
  );
}

function formatarMes(
  dataHora: string,
) {
  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      month: "short",
    },
  )
    .format(
      new Date(dataHora),
    )
    .replace(".", "")
    .toUpperCase();
}

function formatarHorario(
  dataHora: string,
) {
  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      hour: "2-digit",
      minute: "2-digit",
    },
  ).format(
    new Date(dataHora),
  );
}

function mesmaDataLocal(
  primeiraData: Date,
  segundaData: Date,
) {
  return (
    primeiraData.getFullYear() ===
      segundaData.getFullYear() &&
    primeiraData.getMonth() ===
      segundaData.getMonth() &&
    primeiraData.getDate() ===
      segundaData.getDate()
  );
}

export default function DashboardPage() {
  const navigate =
    useNavigate();

  const [
    usuario,
    setUsuario,
  ] = useState<Usuario | null>(
    null,
  );

  const [
    pets,
    setPets,
  ] = useState<Pet[]>([]);

  const [
    agendamentos,
    setAgendamentos,
  ] = useState<
    Agendamento[]
  >([]);

  const [
    carregando,
    setCarregando,
  ] = useState(true);

  const [
    erro,
    setErro,
  ] = useState("");

  useEffect(() => {
    async function carregarDashboard() {
      setCarregando(true);
      setErro("");

      try {
        const [
          usuarioResponse,
          petsResponse,
          agendamentosResponse,
        ] = await Promise.all([
          fetch(
            "/api/auth/me",
            {
              credentials:
                "include",
            },
          ),

          fetch(
            "/api/pets",
            {
              credentials:
                "include",
            },
          ),

          fetch(
            "/api/agendamentos",
            {
              credentials:
                "include",
            },
          ),
        ]);

        if (!usuarioResponse.ok) {
          if (
            usuarioResponse.status ===
            401
          ) {
            navigate("/login");
            return;
          }

          throw new Error(
            await obterMensagemErro(
              usuarioResponse,
              "Não foi possível carregar o usuário",
            ),
          );
        }

        if (!petsResponse.ok) {
          throw new Error(
            await obterMensagemErro(
              petsResponse,
              "Não foi possível carregar os pets",
            ),
          );
        }

        if (
          !agendamentosResponse.ok
        ) {
          throw new Error(
            await obterMensagemErro(
              agendamentosResponse,
              "Não foi possível carregar os agendamentos",
            ),
          );
        }

        const authData =
          (await usuarioResponse.json()) as AuthResponse;

        const petsData =
          (await petsResponse.json()) as Pet[];

        const agendamentosData =
          (await agendamentosResponse.json()) as Agendamento[];

        setUsuario(
          authData.usuario,
        );

        setPets(
          petsData,
        );

        setAgendamentos(
          agendamentosData,
        );
      } catch (error) {
        if (
          error instanceof Error
        ) {
          setErro(
            error.message,
          );
        } else {
          setErro(
            "Não foi possível carregar o dashboard",
          );
        }
      } finally {
        setCarregando(false);
      }
    }

    void carregarDashboard();
  }, [navigate]);

  const agora =
    new Date();

  const perfilOperacional =
    usuario?.perfil ===
      "ATENDENTE" ||
    usuario?.perfil ===
      "ADMINISTRADOR";

  const petsAtivos =
    pets.filter(
      (pet) => pet.ativo,
    );

  const agendamentosAtivos =
    agendamentos.filter(
      (agendamento) =>
        agendamento.status ===
        "AGENDADO",
    );

  const agendamentosHoje =
    agendamentos.filter(
      (agendamento) =>
        mesmaDataLocal(
          new Date(
            agendamento.dataHora,
          ),
          agora,
        ),
    );

  const pendentesHoje =
    agendamentosHoje.filter(
      (agendamento) =>
        agendamento.status ===
        "AGENDADO",
    );

  const concluidosHoje =
    agendamentosHoje.filter(
      (agendamento) =>
        agendamento.status ===
        "CONCLUIDO",
    );

  const canceladosHoje =
    agendamentosHoje.filter(
      (agendamento) =>
        agendamento.status ===
        "CANCELADO",
    );

  const proximosAgendamentos =
    agendamentosAtivos
      .filter(
        (agendamento) =>
          new Date(
            agendamento.dataHora,
          ).getTime() >
          agora.getTime(),
      )
      .sort(
        (a, b) =>
          new Date(
            a.dataHora,
          ).getTime() -
          new Date(
            b.dataHora,
          ).getTime(),
      );

  const agendamentosExibidos =
    perfilOperacional
      ? proximosAgendamentos.slice(
          0,
          5,
        )
      : proximosAgendamentos.slice(
          0,
          1,
        );

  const tituloAgenda =
    perfilOperacional
      ? "Próximos atendimentos"
      : "Próximo agendamento";

  const tituloBanner =
    perfilOperacional
      ? "Registre um novo atendimento"
      : "Agende o próximo serviço do seu pet";

  const descricaoBanner =
    perfilOperacional
      ? "Escolha o pet, serviço, profissional, data e horário."
      : "Escolha seu pet, serviço, profissional, data e horário.";

  if (carregando) {
    return (
      <div className="dashboard-layout">
        <Sidebar />

        <main className="dashboard-main">
          <div className="empty-state">
            <h3>
              Carregando...
            </h3>

            <p>
              Buscando as
              informações do
              dashboard.
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span className="dashboard-eyebrow">
              Visão geral
            </span>

            <h1>
              Olá,{" "}
              {usuario?.nome
                ?.split(" ")[0] ||
                "Cliente"}
              .
            </h1>

            <p>
              {perfilOperacional
                ? "Acompanhe os atendimentos e a operação do pet shop."
                : "Acompanhe seus pets e próximos agendamentos."}
            </p>
          </div>

          {usuario && (
            <div className="dashboard-user">
              <div className="user-info">
                <strong>
                  {usuario.nome}
                </strong>

                <span>
                  {usuario.email}
                </span>
              </div>

              <div className="user-avatar">
                {obterIniciais(
                  usuario.nome,
                )}
              </div>
            </div>
          )}
        </header>

        {erro && (
          <div className="dashboard-error">
            {erro}
          </div>
        )}

        <Link
          to="/agendamentos/novo"
          className="schedule-hero"
        >
          <div className="schedule-hero-main">
            <div className="schedule-hero-icon">
              <CalendarPlus
                size={26}
                strokeWidth={2}
              />
            </div>

            <div>
              <span className="schedule-hero-eyebrow">
                Novo agendamento
              </span>

              <h2>
                {tituloBanner}
              </h2>

              <p>
                {descricaoBanner}
              </p>
            </div>
          </div>

          <div className="schedule-hero-action">
            <span>
              Agendar agora
            </span>

            <strong>
              →
            </strong>
          </div>
        </Link>

        {perfilOperacional ? (
          <div className="dashboard-stats">
            <Link
              to="/agendamentos"
              className="stat-card"
            >
              <div className="stat-card-top">
                <span className="stat-label">
                  Agendamentos hoje
                </span>

                <div className="stat-icon">
                  <CalendarDays
                    size={18}
                    strokeWidth={2}
                  />
                </div>
              </div>

              <strong className="stat-value">
                {
                  agendamentosHoje.length
                }
              </strong>

              <span className="stat-footer">
                Total previsto para hoje
              </span>
            </Link>

            <Link
              to="/agendamentos"
              className="stat-card"
            >
              <div className="stat-card-top">
                <span className="stat-label">
                  Pendentes hoje
                </span>

                <div className="stat-icon">
                  <Clock3
                    size={18}
                    strokeWidth={2}
                  />
                </div>
              </div>

              <strong className="stat-value">
                {
                  pendentesHoje.length
                }
              </strong>

              <span className="stat-footer">
                Ainda não concluídos
              </span>
            </Link>

            <Link
              to="/agendamentos"
              className="stat-card"
            >
              <div className="stat-card-top">
                <span className="stat-label">
                  Concluídos hoje
                </span>

                <div className="stat-icon">
                  <CircleCheckBig
                    size={18}
                    strokeWidth={2}
                  />
                </div>
              </div>

              <strong className="stat-value">
                {
                  concluidosHoje.length
                }
              </strong>

              <span className="stat-footer">
                Atendimentos finalizados
              </span>
            </Link>

            <Link
              to="/agendamentos"
              className="stat-card"
            >
              <div className="stat-card-top">
                <span className="stat-label">
                  Cancelados hoje
                </span>

                <div className="stat-icon">
                  <XCircle
                    size={18}
                    strokeWidth={2}
                  />
                </div>
              </div>

              <strong className="stat-value">
                {
                  canceladosHoje.length
                }
              </strong>

              <span className="stat-footer">
                Atendimentos cancelados
              </span>
            </Link>
          </div>
        ) : (
          <div className="dashboard-stats">
            <Link
              to="/pets"
              className="stat-card"
            >
              <div className="stat-card-top">
                <span className="stat-label">
                  Pets ativos
                </span>

                <div className="stat-icon">
                  <PawPrint
                    size={18}
                    strokeWidth={2}
                  />
                </div>
              </div>

              <strong className="stat-value">
                {
                  petsAtivos.length
                }
              </strong>

              <span className="stat-footer">
                Ver meus pets
              </span>
            </Link>

            <Link
              to="/agendamentos"
              className="stat-card"
            >
              <div className="stat-card-top">
                <span className="stat-label">
                  Agendamentos
                </span>

                <div className="stat-icon">
                  <CalendarCheck
                    size={18}
                    strokeWidth={2}
                  />
                </div>
              </div>

              <strong className="stat-value">
                {
                  agendamentosAtivos.length
                }
              </strong>

              <span className="stat-footer">
                Agendamentos ativos
              </span>
            </Link>
          </div>
        )}

        <div className="dashboard-grid">
          <section className="dashboard-panel">
            <div className="panel-header">
              <div>
                <span className="panel-eyebrow">
                  Agenda
                </span>

                <h2>
                  {tituloAgenda}
                </h2>
              </div>

              <Link
                to="/agendamentos"
                className="panel-link"
              >
                Ver todos
              </Link>
            </div>

            {agendamentosExibidos.length >
            0 ? (
              <div className="appointment-list">
                {agendamentosExibidos.map(
                  (agendamento) => (
                    <div
                      className="appointment-card"
                      key={
                        agendamento.id
                      }
                    >
                      <div className="appointment-date">
                        <strong>
                          {formatarDia(
                            agendamento.dataHora,
                          )}
                        </strong>

                        <span>
                          {formatarMes(
                            agendamento.dataHora,
                          )}
                        </span>
                      </div>

                      <div className="appointment-info">
                        <div className="appointment-title">
                          <div>
                            <h3>
                              {
                                agendamento
                                  .pet.nome
                              }
                            </h3>

                            <p>
                              {
                                agendamento
                                  .servico
                                  .nome
                              }
                            </p>
                          </div>

                          <span className="status-badge">
                            Agendado
                          </span>
                        </div>

                        <div className="appointment-details">
                          <span>
                            {formatarHorario(
                              agendamento.dataHora,
                            )}
                          </span>

                          <span>
                            {
                              agendamento
                                .profissional
                                .nome
                            }
                          </span>
                        </div>
                      </div>
                    </div>
                  ),
                )}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <CalendarPlus
                    size={22}
                  />
                </div>

                <h3>
                  Nenhum
                  agendamento
                  futuro
                </h3>

                <p>
                  Quando precisar,
                  você pode criar
                  um novo
                  agendamento.
                </p>

                <Link
                  to="/agendamentos/novo"
                  className="primary-button"
                >
                  Novo agendamento
                </Link>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}