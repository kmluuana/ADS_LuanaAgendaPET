# Agenda Pet API

Backend do projeto **Agenda Pet**, desenvolvido para gerenciamento de clientes, pets, serviços, profissionais e agendamentos de um Pet Shop.

A aplicação também possui autenticação com Google, controle de acesso por perfil e envio automático de lembretes de agendamentos via WhatsApp utilizando Z-API Omni.

## Tecnologias

- Node.js
- TypeScript
- Express
- PostgreSQL
- Prisma ORM
- Docker
- Google OAuth
- Z-API Omni
- node-cron

## Requisitos

Antes de executar o projeto, é necessário possuir:

- Node.js
- npm
- Docker e Docker Compose
- PostgreSQL, quando não utilizado via Docker
- Credenciais do Google OAuth
- Credenciais da Z-API Omni para utilização dos lembretes via WhatsApp

## Configuração

Clone o projeto e acesse a pasta do backend:

```bash
cd pet-shop-api
```

Instale as dependências:

```bash
npm install
```

## Variáveis de ambiente

Crie o arquivo `.env` com base no `.env.example`.

Exemplo:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/mydb"

GOOGLE_CLIENT_ID=

JWT_SECRET=

OMNI_CHANNEL_ID=
OMNI_SECRET_KEY=

LEMBRETES_JOB_ENABLED=false

PORT=3333
```

### DATABASE_URL

String de conexão com o PostgreSQL.

Exemplo:

```env
DATABASE_URL="postgresql://petshop:senha@localhost:5432/petshop"
```

### GOOGLE_CLIENT_ID

Identificador da aplicação configurada no Google OAuth.

### JWT_SECRET

Chave utilizada pela aplicação para geração e validação da sessão do usuário.

### OMNI_CHANNEL_ID

Identificador do canal configurado na Z-API Omni.

### OMNI_SECRET_KEY

Chave de autenticação utilizada para comunicação com a Z-API Omni.

### LEMBRETES_JOB_ENABLED

Controla a execução automática dos lembretes.

Para habilitar:

```env
LEMBRETES_JOB_ENABLED=true
```

Para desabilitar:

```env
LEMBRETES_JOB_ENABLED=false
```

Quando habilitado, o backend verifica os lembretes pendentes automaticamente a cada 5 minutos.

### PORT

Porta utilizada pela API.

Caso não seja informada, a aplicação utiliza:

```text
3333
```

## Banco de dados

O projeto utiliza PostgreSQL.

Para iniciar o banco utilizando Docker:

```bash
docker compose up -d
```

Para verificar os containers:

```bash
docker ps
```

## Prisma

O Prisma é utilizado para acesso e gerenciamento do banco de dados.

Gerar o Prisma Client:

```bash
npx prisma generate
```

Abrir o Prisma Studio:

```bash
npx prisma studio
```

O Prisma Studio pode ser utilizado para consultar os registros do banco durante o desenvolvimento.

## Executando o backend

Inicie a API em modo de desenvolvimento:

```bash
npm run dev
```

Por padrão, a aplicação estará disponível em:

```text
http://localhost:3333
```

## Verificação do TypeScript

Para verificar erros de tipagem sem gerar arquivos:

```bash
npm run typecheck
```

O comando executa:

```bash
tsc --noEmit
```

## Perfis de usuário

A aplicação possui três perfis:

### CLIENTE

Pode:

- visualizar seus próprios agendamentos;
- criar agendamentos;
- cancelar seus próprios agendamentos;
- visualizar e gerenciar seus pets.

Não pode acessar funcionalidades administrativas.

### ATENDENTE

Pode:

- visualizar os agendamentos;
- editar agendamentos ativos;
- concluir atendimentos;
- cancelar agendamentos;
- utilizar funcionalidades operacionais permitidas pelo sistema.

### ADMINISTRADOR

Possui acesso às funcionalidades administrativas, incluindo:

- gerenciamento de profissionais;
- gerenciamento de serviços;
- gerenciamento de agendamentos;
- edição de agendamentos;
- conclusão e cancelamento;
- exclusão física de agendamentos;
- consulta e processamento manual dos lembretes.

As permissões são validadas também no backend, e não apenas na interface.

## Agendamentos

Os agendamentos possuem os seguintes estados:

```text
AGENDADO
CONCLUIDO
CANCELADO
```

O sistema impede sobreposição de horários para um mesmo profissional considerando a duração do serviço.

Ao editar um agendamento, o sistema executa novamente as validações de conflito.

## Lembretes via WhatsApp

O sistema envia lembretes aproximadamente 24 horas antes do atendimento.

A janela utilizada atualmente considera agendamentos entre aproximadamente:

```text
23 horas e 25 horas à frente
```

Somente são considerados agendamentos:

```text
status = AGENDADO
lembrete24hEnviadoEm = null
lembrete24hProcessandoEm = null
```

## Processamento automático

Quando:

```env
LEMBRETES_JOB_ENABLED=true
```

o `node-cron` executa o processamento automaticamente a cada 5 minutos.

O processamento:

1. busca os agendamentos elegíveis;
2. reserva o lembrete no banco;
3. envia a mensagem via Z-API Omni;
4. registra o envio;
5. evita processamento duplicado.

## Processamento manual

Para desenvolvimento e testes, um administrador pode consultar os lembretes pendentes:

```http
GET /lembretes/pendentes
```

E executar o processamento manual:

```http
POST /lembretes/processar
```

Essas rotas exigem autenticação e perfil:

```text
ADMINISTRADOR
```

## Controle de duplicidade

Antes do envio, o agendamento é reservado no PostgreSQL através do campo:

```text
lembrete24hProcessandoEm
```

Isso impede que dois processos enviem o mesmo lembrete simultaneamente.

Após o envio com sucesso:

```text
lembrete24hEnviadoEm = data/hora do envio
lembrete24hProcessandoEm = null
lembrete24hUltimoErro = null
```

## Tratamento de falhas

Caso ocorra uma falha durante o envio:

```text
lembrete24hEnviadoEm = null
lembrete24hProcessandoEm = preenchido
lembrete24hUltimoErro = mensagem do erro
```

A reserva é mantida para impedir novas tentativas automáticas que possam gerar mensagens duplicadas.

A falha no WhatsApp não cancela nem altera o status do agendamento.

## Estrutura principal

```text
src/
├── agendamentos/
│   ├── agendamento.repository.ts
│   ├── agendamento.routes.ts
│   └── agendamento.service.ts
│
├── auth/
│
├── clientes/
│
├── pets/
│
├── profissionais/
│
├── servicos/
│
├── lembrete/
│   ├── lembrete.job.ts
│   ├── lembrete.routes.ts
│   ├── lembrete.service.ts
│   └── zapi.client.ts
│
├── prisma/
│
├── app.ts
└── server.ts
```

## Execução durante o desenvolvimento

Uma forma comum de iniciar o ambiente é:

### 1. Banco

```bash
docker compose up -d
```

### 2. Backend

```bash
npm run dev
```

### 3. Frontend

Em outro terminal:

```bash
cd ../pet-shop-web
npm run dev
```

O frontend utiliza normalmente:

```text
http://localhost:5173
```

e o backend:

```text
http://localhost:3333
```

## Segurança

O arquivo `.env` contém informações sensíveis e não deve ser versionado.

O repositório deve conter apenas:

```text
.env.example
```

sem credenciais reais.

Nunca publique:

- `JWT_SECRET`;
- credenciais da Z-API Omni;
- credenciais do banco de dados;
- tokens ou secrets de serviços externos.

## Projeto acadêmico

Projeto desenvolvido como trabalho acadêmico do curso de Análise e Desenvolvimento de Sistemas da Universidade de Passo Fundo.