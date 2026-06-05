# WebApp API - Agenda de Contatos

API REST desenvolvida em ASP.NET Core para cadastro e gerenciamento de contatos. O projeto usa Entity Framework Core com SQLite, FluentValidation para validacao dos dados de entrada e Swagger para documentacao interativa dos endpoints.

## Recursos da API

- Listar contatos cadastrados.
- Buscar um contato por ID.
- Cadastrar um novo contato.
- Atualizar dados de um contato existente.
- Remover um contato.
- Validar nome, e-mail e telefone antes de salvar.
- Impedir duplicidade de e-mail ou telefone entre contatos.

## Tecnologias

- ASP.NET Core / .NET 10
- Entity Framework Core
- SQLite
- FluentValidation
- Swagger / Swashbuckle

## Como executar localmente

Na raiz do repositorio, restaure as dependencias e execute a API:

```bash
dotnet restore
dotnet run --project WebApp
```

Pelos perfis de execucao do projeto, a API fica disponivel em:

- HTTP: `http://localhost:5053`
- HTTPS: `https://localhost:7012`

Em ambiente de desenvolvimento, o Swagger fica disponivel em:

- `http://localhost:5053/swagger`
- `https://localhost:7012/swagger`

## Como usar pelo Swagger

1. Execute a API com `dotnet run --project WebApp`.
2. Abra `http://localhost:5053/swagger` no navegador.
3. Escolha um endpoint na secao `Contact`.
4. Clique em `Try it out`.
5. Preencha os parametros ou o corpo da requisicao.
6. Clique em `Execute`.
7. Confira o status HTTP, o corpo da resposta e os headers retornados pelo Swagger.

## Endpoints

### Listar contatos

```http
GET /contacts
```

Retorna todos os contatos cadastrados.

Resposta de exemplo:

```json
[
  {
    "id": 1,
    "name": "Maria Silva",
    "email": "maria@email.com",
    "phone": "11-99999-9999"
  }
]
```

### Buscar contato por ID

```http
GET /contacts/{id}
```

Busca um contato especifico pelo ID.

Exemplo:

```http
GET /contacts/1
```

Possiveis respostas:

- `200 OK`: contato encontrado.
- `404 Not Found`: contato nao encontrado.

### Cadastrar contato

```http
POST /contacts
```

Corpo da requisicao:

```json
{
  "name": "Maria Silva",
  "email": "maria@email.com",
  "phone": "11-99999-9999"
}
```

Regras de validacao:

- `name`: obrigatorio, com no maximo 50 caracteres.
- `email`: obrigatorio, deve ser um e-mail valido e ter no maximo 120 caracteres.
- `phone`: obrigatorio, no formato `XX-XXXXX-XXXX`.

Possiveis respostas:

- `201 Created`: contato cadastrado com sucesso.
- `400 Bad Request`: dados invalidos.
- `409 Conflict`: e-mail ou telefone ja cadastrado para outro contato.

### Atualizar contato

```http
PUT /contacts/{id}
```

Atualiza um contato existente. E possivel enviar apenas os campos que devem ser alterados.

Corpo da requisicao:

```json
{
  "name": "Maria Souza",
  "email": "maria.souza@email.com",
  "phone": "11-98888-7777"
}
```

Exemplo com atualizacao parcial:

```json
{
  "phone": "11-98888-7777"
}
```

Regras de validacao:

- Pelo menos um campo deve ser informado.
- `name`, quando informado, nao pode ser vazio e deve ter no maximo 50 caracteres.
- `email`, quando informado, deve ser valido e ter no maximo 120 caracteres.
- `phone`, quando informado, deve estar no formato `XX-XXXXX-XXXX`.

Possiveis respostas:

- `200 OK`: contato atualizado com sucesso.
- `400 Bad Request`: dados invalidos.
- `404 Not Found`: contato nao encontrado.
- `409 Conflict`: e-mail ou telefone ja cadastrado para outro contato.

### Remover contato

```http
DELETE /contacts/{id}
```

Remove um contato pelo ID.

Exemplo:

```http
DELETE /contacts/1
```

Possiveis respostas:

- `200 OK`: contato removido com sucesso.
- `404 Not Found`: contato nao encontrado.

## Modelo dos dados

### ContactResponse

```json
{
  "id": 1,
  "name": "Maria Silva",
  "email": "maria@email.com",
  "phone": "11-99999-9999"
}
```

### Formato do telefone

O telefone deve seguir o padrao:

```text
XX-XXXXX-XXXX
```

Exemplo valido:

```text
11-99999-9999
```

## Banco de dados

A API usa SQLite com a connection string definida em `WebApp/appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Data Source=app.db"
  }
}
```

O arquivo do banco local e `WebApp/app.db`.

Caso esteja preparando o projeto em uma maquina nova, aplique as migrations do Entity Framework:

```bash
dotnet ef database update --project WebApp
```

## Observacoes

- O Swagger e habilitado apenas em ambiente `Development`.
- A API atualmente nao exige autenticacao para os endpoints de contatos.
- Os retornos de erro de validacao usam `ValidationProblemDetails`, exibindo os campos invalidos e suas respectivas mensagens.
