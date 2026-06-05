# Product Spec - Front-end de Contatos

## Visao geral

Construir uma SPA para gerenciar contatos consumindo a API ASP.NET exposta pelo `ContactsController.cs`.

O produto deve permitir listar, consultar, cadastrar, editar e remover contatos. A navegacao principal sera feita por botoes no topo da aplicacao, alternando entre as areas da SPA sem recarregar a pagina.

## Stack

- React
- Vite
- Tailwind CSS
- TypeScript recomendado para tipar os contratos da API

## Usuario alvo

Usuario administrativo que precisa manter uma agenda simples de contatos com nome, e-mail e telefone.

## Entidade principal

### Contact

Campos retornados pela API:

| Campo | Tipo | Descricao |
| --- | --- | --- |
| `id` | number | Identificador unico do contato |
| `name` | string | Nome do contato |
| `email` | string | E-mail do contato |
| `phone` | string | Telefone no formato `XX-XXXXX-XXXX` |

## Navegacao da SPA

A aplicacao deve ter uma barra superior com botoes para transitar entre as areas:

- `Contatos`: lista todos os contatos cadastrados.
- `Novo contato`: formulario para cadastrar um contato.
- `Buscar`: consulta um contato pelo ID.

A area de edicao pode abrir a partir da lista ou do resultado da busca.

## Areas e funcionalidades

### 1. Lista de contatos

Objetivo: exibir todos os contatos cadastrados.

Comportamentos:

- Ao abrir a area, carregar `GET /contacts`.
- Exibir estado de carregamento enquanto a requisicao estiver em andamento.
- Exibir mensagem de lista vazia quando nao houver contatos.
- Mostrar para cada contato: nome, e-mail, telefone e ID.
- Cada item deve ter acoes para editar e remover.
- Ao remover um contato com sucesso, atualizar a lista.

Endpoint:

```http
GET /contacts
```

Resposta esperada:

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

### 2. Buscar contato por ID

Objetivo: permitir consultar um contato especifico.

Comportamentos:

- O usuario informa um ID numerico.
- Ao submeter, chamar `GET /contacts/{id}`.
- Se encontrado, exibir os dados do contato e acoes para editar/remover.
- Se nao encontrado, exibir mensagem amigavel.

Endpoint:

```http
GET /contacts/{id}
```

Possiveis respostas:

- `200 OK`: contato encontrado.
- `404 Not Found`: contato inexistente.

### 3. Cadastrar contato

Objetivo: criar um novo contato.

Campos:

- Nome
- E-mail
- Telefone

Regras de validacao esperadas no front-end:

- Nome obrigatorio, com no maximo 50 caracteres.
- E-mail obrigatorio, valido, com no maximo 120 caracteres.
- Telefone obrigatorio no formato `XX-XXXXX-XXXX`.

Endpoint:

```http
POST /contacts
Content-Type: application/json
```

Body:

```json
{
  "name": "Maria Silva",
  "email": "maria@email.com",
  "phone": "11-99999-9999"
}
```

Possiveis respostas:

- `201 Created`: contato criado com sucesso.
- `400 Bad Request`: erros de validacao.
- `409 Conflict`: telefone ou e-mail ja cadastrados para outro contato.

Comportamento apos sucesso:

- Exibir mensagem de sucesso.
- Limpar formulario ou redirecionar para a lista de contatos.

### 4. Editar contato

Objetivo: atualizar dados de um contato existente.

Comportamentos:

- A edicao deve abrir com os dados atuais do contato preenchidos.
- Permitir atualizar nome, e-mail e telefone.
- Enviar apenas os campos que devem ser alterados, quando fizer sentido para a UI.
- O backend exige que pelo menos um campo seja informado.

Endpoint:

```http
PUT /contacts/{id}
Content-Type: application/json
```

Body:

```json
{
  "name": "Maria Souza",
  "email": "maria.souza@email.com",
  "phone": "11-98888-7777"
}
```

Possiveis respostas:

- `200 OK`: contato atualizado com sucesso.
- `400 Bad Request`: erros de validacao ou nenhum campo informado.
- `404 Not Found`: contato nao encontrado.
- `409 Conflict`: telefone ou e-mail ja cadastrados para outro contato.

### 5. Remover contato

Objetivo: excluir um contato.

Comportamentos:

- Solicitar confirmacao antes de remover.
- Chamar `DELETE /contacts/{id}`.
- Exibir mensagem de sucesso ao concluir.
- Se o contato nao existir mais, exibir mensagem amigavel e atualizar a tela atual.

Endpoint:

```http
DELETE /contacts/{id}
```

Possiveis respostas:

- `200 OK`: contato deletado com sucesso.
- `404 Not Found`: contato nao encontrado.

## Tratamento de erros

A SPA deve tratar:

- Falha de conexao com a API.
- `400 Bad Request` com `ValidationProblemDetails`, exibindo erros por campo.
- `404 Not Found`, com mensagem de recurso nao encontrado.
- `409 Conflict`, exibindo a mensagem retornada pela API.
- Erros inesperados com mensagem generica e opcao de tentar novamente.

## Configuracao da API

O front-end deve centralizar a URL base da API em uma configuracao de ambiente.

Exemplo:

```env
VITE_API_BASE_URL=http://localhost:5000
```

As chamadas devem ser montadas a partir dessa base:

```text
${VITE_API_BASE_URL}/contacts
```

## Layout esperado

Direcao visual:

- Interface simples, clara e administrativa.
- Barra superior fixa ou sempre visivel no topo.
- Conteudo centralizado com largura confortavel para formularios e listas.
- Botoes principais bem identificados.
- Estados visuais para carregando, sucesso, erro e vazio.
- Tabelas ou cards podem ser usados para a lista, desde que fiquem legiveis em telas menores.

## Criterios de aceite

- A SPA roda com Vite.
- Tailwind CSS esta configurado e usado nos componentes.
- A navegacao superior alterna entre lista, cadastro e busca sem reload de pagina.
- A lista carrega dados de `GET /contacts`.
- O cadastro envia dados para `POST /contacts`.
- A busca consulta `GET /contacts/{id}`.
- A edicao envia dados para `PUT /contacts/{id}`.
- A remocao chama `DELETE /contacts/{id}` com confirmacao previa.
- Erros de validacao, conflito e nao encontrado sao exibidos para o usuario.
- O telefone e validado no formato `XX-XXXXX-XXXX` antes do envio.

## Fora de escopo inicial

- Autenticacao.
- Paginacao.
- Filtros avancados.
- Upload de foto do contato.
- Sincronizacao offline.
- Controle de permissoes.