import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Link,
  useNavigate,
} from "react-router";

import {
  CalendarDays,
  CalendarPlus,
} from "lucide-react";

import Sidebar from "../components/Sidebar";

import "./DashboardPage.css";
import "./AppointmentsPage.css";

type PerfilUsuario =
  | "CLIENTE"
  | "ATENDENTE"
  | "ADMINISTRADOR";

type Usuario = {
  id: number;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
};

type AuthResponse =
  | Usuario
  | {
      usuario: Usuario;
    }
  | {
      user: Usuario;
    };

type StatusAgendamento =
  | "AGENDADO"
  | "CONCLUIDO"
  | "CANCELADO";

type FiltroAgendamento =
  | "TODOS"
  | StatusAgendamento;

type Appointment = {
  id: number;
  dataHora: string;
  status: StatusAgendamento;
  observacoes?: string | null;

  pet: {
    id: number;
    nome: string;

    cliente?: {
      id: number;
      nome: string;
    };
  };

  servico: {
    id: number;
    nome: string;
    duracao: number;
  };

  profissional: {
    id: number;
    nome: string;
  };
};

function extrairUsuario(
  data: AuthResponse,
): Usuario {
  if ("usuario" in data) {
    return data.usuario;
  }

  if ("user" in data) {
    return data.user;
  }

  return data;
}

export default function AppointmentsPage() {
  const navigate =
    useNavigate();

  const [
    perfil,
    setPerfil,
  ] = useState<PerfilUsuario | null>(
    null,
  );

  const [
    agendamentos,
    setAgendamentos,
  ] = useState<Appointment[]>([]);

  const [
    filtro,
    setFiltro,
  ] = useState<FiltroAgendamento>(
    "TODOS",
  );

  const [
    carregando,
    setCarregando,
  ] = useState(true);

  const [
    erro,
    setErro,
  ] = useState("");

  const podeGerenciar =
    perfil === "ATENDENTE" ||
    perfil === "ADMINISTRADOR";

  const podeExcluir =
    perfil === "ADMINISTRADOR";

  const ehCliente =
    perfil === "CLIENTE";

  const tituloPagina =
    ehCliente
      ? "Meus Agendamentos"
      : "Agendamentos";

  const descricaoPagina =
    ehCliente
      ? "Acompanhe seus serviços agendados, concluídos e cancelados."
      : "Acompanhe e gerencie os atendimentos agendados, concluídos e cancelados.";

  const descricaoHistorico =
    ehCliente
      ? "Visualize todos os seus agendamentos."
      : "Visualize todos os atendimentos cadastrados.";

  async function carregarAgendamentos() {
    try {
      const [
        authResponse,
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
          "/api/agendamentos",
          {
            credentials:
              "include",
          },
        ),
      ]);

      if (
        authResponse.status ===
        401
      ) {
        navigate(
          "/login",
        );

        return;
      }

      if (
        !authResponse.ok
      ) {
        throw new Error(
          "Não foi possível carregar o usuário",
        );
      }

      const authData =
        (await authResponse.json()) as AuthResponse;

      const agendamentosData =
        await agendamentosResponse.json();

      if (
        !agendamentosResponse.ok
      ) {
        throw new Error(
          agendamentosData.message ??
            "Não foi possível carregar os agendamentos",
        );
      }

      const usuario =
        extrairUsuario(
          authData,
        );

      setPerfil(
        usuario.perfil,
      );

      setAgendamentos(
        agendamentosData,
      );

      setErro("");
    } catch (error) {
      if (
        error instanceof Error
      ) {
        setErro(
          error.message,
        );
      }
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    void carregarAgendamentos();
  }, []);

  const agendamentosFiltrados =
    useMemo(
      () =>
        agendamentos.filter(
          (agendamento) => {
            if (
              filtro === "TODOS"
            ) {
              return true;
            }

            return (
              agendamento.status ===
              filtro
            );
          },
        ),
      [
        agendamentos,
        filtro,
      ],
    );

  const totalAgendados =
    useMemo(
      () =>
        agendamentos.filter(
          (agendamento) =>
            agendamento.status ===
            "AGENDADO",
        ).length,
      [agendamentos],
    );

  const totalConcluidos =
    useMemo(
      () =>
        agendamentos.filter(
          (agendamento) =>
            agendamento.status ===
            "CONCLUIDO",
        ).length,
      [agendamentos],
    );

  const totalCancelados =
    useMemo(
      () =>
        agendamentos.filter(
          (agendamento) =>
            agendamento.status ===
            "CANCELADO",
        ).length,
      [agendamentos],
    );

  function atendimentoJaTerminou(
    agendamento: Appointment,
  ) {
    const inicio =
      new Date(
        agendamento.dataHora,
      );

    const fim =
      new Date(
        inicio.getTime() +
          agendamento.servico.duracao *
            60 *
            1000,
      );

    return (
      Date.now() >=
      fim.getTime()
    );
  }

  async function alterarStatus(
    id: number,
    status: StatusAgendamento,
  ) {
    try {
      const response =
        await fetch(
          `/api/agendamentos/${id}/status`,
          {
            method: "PATCH",

            credentials:
              "include",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                status,
              }),
          },
        );

      const data =
        await response.json();

      if (!response.ok) {
        setErro(
          data.message ??
            "Não foi possível alterar o agendamento",
        );

        return false;
      }

      await carregarAgendamentos();

      return true;
    } catch {
      setErro(
        "Não foi possível conectar com a API",
      );

      return false;
    }
  }

  async function cancelarAgendamento(
    id: number,
  ) {
    const confirmar =
      window.confirm(
        "Deseja realmente cancelar este agendamento?",
      );

    if (!confirmar) {
      return;
    }

    await alterarStatus(
      id,
      "CANCELADO",
    );
  }

  async function concluirAgendamento(
    id: number,
  ) {
    const confirmar =
      window.confirm(
        "Confirmar que este atendimento foi concluído?",
      );

    if (!confirmar) {
      return;
    }

    await alterarStatus(
      id,
      "CONCLUIDO",
    );
  }

  async function excluirAgendamento(
    id: number,
  ) {
    const confirmar =
      window.confirm(
        "Deseja realmente excluir este agendamento? Esta ação não poderá ser desfeita.",
      );

    if (!confirmar) {
      return;
    }

    try {
      const response =
        await fetch(
          `/api/agendamentos/${id}`,
          {
            method: "DELETE",
            credentials:
              "include",
          },
        );

      if (!response.ok) {
        const data =
          await response.json();

        setErro(
          data.message ??
            "Não foi possível excluir o agendamento",
        );

        return;
      }

      setAgendamentos(
        (anteriores) =>
          anteriores.filter(
            (agendamento) =>
              agendamento.id !==
              id,
          ),
      );

      setErro("");
    } catch {
      setErro(
        "Não foi possível conectar com a API",
      );
    }
  }

  function formatarData(
    dataHora: string,
  ) {
    return new Date(
      dataHora,
    ).toLocaleDateString(
      "pt-BR",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      },
    );
  }

  function formatarHorario(
    dataHora: string,
  ) {
    return new Date(
      dataHora,
    ).toLocaleTimeString(
      "pt-BR",
      {
        hour: "2-digit",
        minute: "2-digit",
      },
    );
  }

  function obterClasseStatus(
    status: StatusAgendamento,
  ) {
    if (
      status === "AGENDADO"
    ) {
      return "appointment-status scheduled";
    }

    if (
      status === "CONCLUIDO"
    ) {
      return "appointment-status completed";
    }

    return "appointment-status cancelled";
  }

  function obterTextoStatus(
    status: StatusAgendamento,
  ) {
    if (
      status === "AGENDADO"
    ) {
      return "Agendado";
    }

    if (
      status === "CONCLUIDO"
    ) {
      return "Concluído";
    }

    return "Cancelado";
  }

  if (carregando) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />

        <span>
          Carregando agendamentos...
        </span>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="appointments-page">
        <header className="appointments-header">
          <div>
            <span className="dashboard-eyebrow">
              Agenda
            </span>

            <h1>
              {tituloPagina}
            </h1>

            <p>
              {descricaoPagina}
            </p>
          </div>

          <Link
            to="/agendamentos/novo"
            className="appointments-primary-button"
          >
            <CalendarPlus
              size={18}
              strokeWidth={2}
            />

            Novo agendamento
          </Link>
        </header>

        {erro && (
          <div className="dashboard-error">
            {erro}
          </div>
        )}

        <section className="appointments-summary">
          <div className="appointment-summary-card">
            <span>
              Agendados
            </span>

            <strong>
              {totalAgendados}
            </strong>
          </div>

          <div className="appointment-summary-card">
            <span>
              Concluídos
            </span>

            <strong>
              {totalConcluidos}
            </strong>
          </div>

          <div className="appointment-summary-card">
            <span>
              Cancelados
            </span>

            <strong>
              {totalCancelados}
            </strong>
          </div>
        </section>

        <section className="appointments-content">
          <div className="appointments-toolbar">
            <div>
              <h2>
                Histórico
              </h2>

              <p>
                {descricaoHistorico}
              </p>
            </div>

            <div className="appointments-filters">
              <button
                type="button"
                className={
                  filtro === "TODOS"
                    ? "appointment-filter active"
                    : "appointment-filter"
                }
                onClick={() =>
                  setFiltro(
                    "TODOS",
                  )
                }
              >
                Todos
              </button>

              <button
                type="button"
                className={
                  filtro ===
                  "AGENDADO"
                    ? "appointment-filter active"
                    : "appointment-filter"
                }
                onClick={() =>
                  setFiltro(
                    "AGENDADO",
                  )
                }
              >
                Agendados
              </button>

              <button
                type="button"
                className={
                  filtro ===
                  "CONCLUIDO"
                    ? "appointment-filter active"
                    : "appointment-filter"
                }
                onClick={() =>
                  setFiltro(
                    "CONCLUIDO",
                  )
                }
              >
                Concluídos
              </button>

              <button
                type="button"
                className={
                  filtro ===
                  "CANCELADO"
                    ? "appointment-filter active"
                    : "appointment-filter"
                }
                onClick={() =>
                  setFiltro(
                    "CANCELADO",
                  )
                }
              >
                Cancelados
              </button>
            </div>
          </div>

          {agendamentosFiltrados.length ===
          0 ? (
            <div className="appointments-empty">
              <div className="appointments-empty-icon">
                <CalendarDays
                  size={24}
                  strokeWidth={2}
                />
              </div>

              <h3>
                Nenhum agendamento encontrado
              </h3>

              <p>
                Não existem agendamentos
                neste filtro.
              </p>

              <Link
                to="/agendamentos/novo"
                className="appointments-primary-button"
              >
                Novo agendamento
              </Link>
            </div>
          ) : (
            <div className="appointments-list">
              {agendamentosFiltrados.map(
                (
                  agendamento,
                ) => {
                  const terminou =
                    atendimentoJaTerminou(
                      agendamento,
                    );

                  return (
                    <article
                      key={
                        agendamento.id
                      }
                      className="appointment-list-card"
                    >
                      <div className="appointment-list-date">
                        <strong>
                          {new Date(
                            agendamento.dataHora,
                          ).toLocaleDateString(
                            "pt-BR",
                            {
                              day: "2-digit",
                            },
                          )}
                        </strong>

                        <span>
                          {new Date(
                            agendamento.dataHora,
                          )
                            .toLocaleDateString(
                              "pt-BR",
                              {
                                month:
                                  "short",
                              },
                            )
                            .replace(
                              ".",
                              "",
                            )}
                        </span>
                      </div>

                      <div className="appointment-list-main">
                        <div className="appointment-list-heading">
                          <div>
                            <h3>
                              {
                                agendamento
                                  .pet
                                  .nome
                              }
                            </h3>

                            <p>
                              {
                                agendamento
                                  .servico
                                  .nome
                              }
                            </p>

                            {!ehCliente && (
                              <p className="appointment-list-tutor">
                                Tutor:{" "}
                                <strong>
                                  {agendamento
                                    .pet
                                    .cliente
                                    ?.nome ||
                                    "Não informado"}
                                </strong>
                              </p>
                            )}
                          </div>

                          <span
                            className={obterClasseStatus(
                              agendamento.status,
                            )}
                          >
                            {obterTextoStatus(
                              agendamento.status,
                            )}
                          </span>
                        </div>

                        <div className="appointment-list-details">
                          <div>
                            <span>
                              Data
                            </span>

                            <strong>
                              {formatarData(
                                agendamento.dataHora,
                              )}
                            </strong>
                          </div>

                          <div>
                            <span>
                              Horário
                            </span>

                            <strong>
                              {formatarHorario(
                                agendamento.dataHora,
                              )}
                            </strong>
                          </div>

                          <div>
                            <span>
                              Duração
                            </span>

                            <strong>
                              {
                                agendamento
                                  .servico
                                  .duracao
                              }{" "}
                              min
                            </strong>
                          </div>

                          <div>
                            <span>
                              Profissional
                            </span>

                            <strong>
                              {
                                agendamento
                                  .profissional
                                  .nome
                              }
                            </strong>
                          </div>
                        </div>

                        {agendamento.observacoes && (
                          <div className="appointment-observation">
                            <span>
                              Observações
                            </span>

                            <p>
                              {
                                agendamento
                                  .observacoes
                              }
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="appointment-list-actions">
                        {agendamento.status ===
                          "AGENDADO" &&
                          podeGerenciar &&
                          !terminou && (
                            <Link
                              to={`/agendamentos/${agendamento.id}/editar`}
                              className="appointment-cancel-button"
                            >
                              Editar
                            </Link>
                          )}

                        {agendamento.status ===
                          "AGENDADO" &&
                          podeGerenciar &&
                          terminou && (
                            <button
                              type="button"
                              className="appointment-cancel-button"
                              onClick={() =>
                                void concluirAgendamento(
                                  agendamento.id,
                                )
                              }
                            >
                              Concluir
                            </button>
                          )}

                        {agendamento.status ===
                          "AGENDADO" && (
                            <button
                              type="button"
                              className="appointment-cancel-button"
                              onClick={() =>
                                void cancelarAgendamento(
                                  agendamento.id,
                                )
                              }
                            >
                              Cancelar
                            </button>
                          )}

                        {podeExcluir && (
                          <button
                            type="button"
                            className="appointment-cancel-button"
                            onClick={() =>
                              void excluirAgendamento(
                                agendamento.id,
                              )
                            }
                          >
                            Excluir
                          </button>
                        )}
                      </div>
                    </article>
                  );
                },
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}