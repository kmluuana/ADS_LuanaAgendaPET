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
  PawPrint,
  Plus,
} from "lucide-react";

import Sidebar from "../components/Sidebar";

import "./DashboardPage.css";
import "./PetsPage.css";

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

type Cliente = {
  id: number;
  nome: string;
};

type Pet = {
  id: number;
  nome: string;
  especie: string;
  raca?: string | null;
  ativo: boolean;
  clienteId: number;
  cliente?: Cliente;
};

type FiltroPet =
  | "TODOS"
  | "ATIVOS"
  | "INATIVOS";

export default function PetsPage() {
  const navigate =
    useNavigate();

  const [
    perfil,
    setPerfil,
  ] = useState<PerfilUsuario | null>(
    null,
  );

  const [
    pets,
    setPets,
  ] = useState<Pet[]>([]);

  const [
    filtro,
    setFiltro,
  ] = useState<FiltroPet>(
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

  async function carregarDados() {
    try {
      const [
        authResponse,
        petsResponse,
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

      if (!authResponse.ok) {
        throw new Error(
          "Não foi possível carregar o usuário",
        );
      }

      const authData =
        (await authResponse.json()) as AuthResponse;

      const petsData =
        await petsResponse.json();

      if (!petsResponse.ok) {
        throw new Error(
          petsData.message ??
            "Não foi possível carregar os pets",
        );
      }

      setPerfil(
        authData.usuario.perfil,
      );

      setPets(
        petsData,
      );

      setErro("");
    } catch (error) {
      if (
        error instanceof Error
      ) {
        setErro(
          error.message,
        );
      } else {
        setErro(
          "Não foi possível conectar com a API",
        );
      }
    } finally {
      setCarregando(false);
    }
  }

  async function carregarPets() {
    try {
      const response =
        await fetch(
          "/api/pets",
          {
            credentials:
              "include",
          },
        );

      const data =
        await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ??
            "Não foi possível carregar os pets",
        );
      }

      setPets(
        data,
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
    }
  }

  useEffect(() => {
    void carregarDados();
  }, []);

  const petsFiltrados =
    useMemo(
      () =>
        pets.filter(
          (pet) => {
            if (
              filtro ===
              "ATIVOS"
            ) {
              return pet.ativo;
            }

            if (
              filtro ===
              "INATIVOS"
            ) {
              return !pet.ativo;
            }

            return true;
          },
        ),
      [
        pets,
        filtro,
      ],
    );

  const quantidadeAtivos =
    useMemo(
      () =>
        pets.filter(
          (pet) =>
            pet.ativo,
        ).length,
      [pets],
    );

  const ehCliente =
    perfil === "CLIENTE";

  const tituloPagina =
    ehCliente
      ? "Meus Pets"
      : "Pets";

  const eyebrowPagina =
    ehCliente
      ? "Seus companheiros"
      : "Cadastro de pets";

  const descricaoPagina =
    ehCliente
      ? "Gerencie os pets vinculados à sua conta."
      : "Visualize e gerencie os pets cadastrados no sistema.";

  const descricaoLista =
    ehCliente
      ? "Visualize e gerencie seus animais cadastrados."
      : "Visualize e gerencie os animais cadastrados.";

  const descricaoVazio =
    ehCliente
      ? "Você ainda não possui pets neste filtro."
      : "Nenhum pet foi encontrado neste filtro.";

  async function alterarStatus(
    pet: Pet,
  ) {
    const acao =
      pet.ativo
        ? "inativar"
        : "ativar";

    const confirmar =
      window.confirm(
        `Deseja realmente ${acao} ${pet.nome}?`,
      );

    if (!confirmar) {
      return;
    }

    try {
      const response =
        await fetch(
          `/api/pets/${pet.id}/ativo`,
          {
            method:
              "PATCH",
            credentials:
              "include",

            headers: {
              "Content-Type":
                "application/json",
            },

            body:
              JSON.stringify({
                ativo:
                  !pet.ativo,
              }),
          },
        );

      const data =
        await response.json();

      if (!response.ok) {
        setErro(
          data.message ??
            "Não foi possível alterar o status do pet",
        );

        return;
      }

      await carregarPets();
    } catch {
      setErro(
        "Não foi possível conectar com a API",
      );
    }
  }

  function obterInicial(
    nome: string,
  ) {
    return nome
      .charAt(0)
      .toUpperCase();
  }

  if (carregando) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />

        <span>
          Carregando pets...
        </span>
      </div>
    );
  }

  return (
    <div className="dashboard-layout">
      <Sidebar />

      <main className="pets-page">
        <header className="pets-header">
          <div>
            <span className="dashboard-eyebrow">
              {eyebrowPagina}
            </span>

            <h1>
              {tituloPagina}
            </h1>

            <p>
              {descricaoPagina}
            </p>
          </div>

          <Link
            to="/pets/novo"
            className="pets-primary-button"
          >
            <Plus
              size={18}
              strokeWidth={2}
            />

            Novo pet
          </Link>
        </header>

        {erro && (
          <div className="dashboard-error">
            {erro}
          </div>
        )}

        <section className="pets-summary">
          <div className="pets-summary-card">
            <span>
              Total de pets
            </span>

            <strong>
              {pets.length}
            </strong>
          </div>

          <div className="pets-summary-card">
            <span>
              Pets ativos
            </span>

            <strong>
              {
                quantidadeAtivos
              }
            </strong>
          </div>

          <div className="pets-summary-card">
            <span>
              Pets inativos
            </span>

            <strong>
              {pets.length -
                quantidadeAtivos}
            </strong>
          </div>
        </section>

        <section className="pets-content">
          <div className="pets-toolbar">
            <div>
              <h2>
                Lista de pets
              </h2>

              <p>
                {descricaoLista}
              </p>
            </div>

            <div className="pets-filters">
              <button
                type="button"
                className={
                  filtro ===
                  "TODOS"
                    ? "pet-filter active"
                    : "pet-filter"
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
                  "ATIVOS"
                    ? "pet-filter active"
                    : "pet-filter"
                }
                onClick={() =>
                  setFiltro(
                    "ATIVOS",
                  )
                }
              >
                Ativos
              </button>

              <button
                type="button"
                className={
                  filtro ===
                  "INATIVOS"
                    ? "pet-filter active"
                    : "pet-filter"
                }
                onClick={() =>
                  setFiltro(
                    "INATIVOS",
                  )
                }
              >
                Inativos
              </button>
            </div>
          </div>

          {petsFiltrados.length ===
          0 ? (
            <div className="pets-empty">
              <div className="pets-empty-icon">
                <PawPrint
                  size={24}
                  strokeWidth={2}
                />
              </div>

              <h3>
                Nenhum pet
                encontrado
              </h3>

              <p>
                {descricaoVazio}
              </p>

              <Link
                to="/pets/novo"
                className="pets-primary-button"
              >
                <Plus
                  size={18}
                  strokeWidth={2}
                />

                Cadastrar pet
              </Link>
            </div>
          ) : (
            <div className="pets-grid">
              {petsFiltrados.map(
                (pet) => (
                  <article
                    key={pet.id}
                    className="pet-card"
                  >
                    <div className="pet-card-top">
                      <div className="pet-card-avatar">
                        {obterInicial(
                          pet.nome,
                        )}
                      </div>

                      <span
                        className={
                          pet.ativo
                            ? "pet-status active"
                            : "pet-status inactive"
                        }
                      >
                        {pet.ativo
                          ? "Ativo"
                          : "Inativo"}
                      </span>
                    </div>

                    <div className="pet-card-content">
                      <h3>
                        {pet.nome}
                      </h3>

                      {!ehCliente && (
                        <div className="pet-card-tutor">
                          <span>
                            Tutor
                          </span>

                          <strong>
                            {pet.cliente?.nome ||
                              "Não informado"}
                          </strong>
                        </div>
                      )}

                      <div className="pet-card-info">
                        <div>
                          <span>
                            Espécie
                          </span>

                          <strong>
                            {
                              pet.especie
                            }
                          </strong>
                        </div>

                        <div>
                          <span>
                            Raça
                          </span>

                          <strong>
                            {pet.raca ||
                              "Não informada"}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="pet-card-actions">
                      <Link
                        to={`/pets/${pet.id}/editar`}
                        className="pet-edit-button"
                      >
                        Editar
                      </Link>

                      <button
                        type="button"
                        className={
                          pet.ativo
                            ? "pet-status-button danger"
                            : "pet-status-button success"
                        }
                        onClick={() =>
                          void alterarStatus(
                            pet,
                          )
                        }
                      >
                        {pet.ativo
                          ? "Inativar"
                          : "Ativar"}
                      </button>
                    </div>
                  </article>
                ),
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}