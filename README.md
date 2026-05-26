# API REST de Chat em Tempo Real com Redis 🚀
### Projeto Acadêmico — Universidade de Fortaleza (UNIFOR)
**Disciplina:** Bancos de Dados NoSQL  
**Objetivo:** Demonstrar o uso prático de um banco de dados NoSQL do paradigma **Chave-Valor (Redis)** em um cenário de Chat em tempo real (estilo WhatsApp/Slack), aplicando operações completas de CRUD de forma containerizada.

---

## 🛠️ Tecnologias Utilizadas

*   **Runtime:** Node.js (v20-alpine)
*   **Linguagem:** TypeScript (Tipagem estática estrita)
*   **Framework Web:** Express
*   **Banco de Dados:** Redis (v4 Client para Node.js)
*   **Containerização:** Docker & Docker Compose

---

## 📐 Modelagem de Dados no Redis (Chave-Valor)

Para implementar o fluxo do Chat de forma otimizada no Redis, utilizamos duas estruturas nativas:

1.  **Redis Hashes (`mensagem:${msgId}`)**:
    *   Utilizado para armazenar os detalhes estruturados de cada mensagem individualmente.
    *   **Campos salvos:** `chatId`, `msgId`, `usuario`, `texto`, `timestamp`.
    *   *Vantagem:* Permite acesso rápido por ID e atualização direta de campos específicos (como editar o texto) sem a necessidade de rescrever o objeto inteiro.

2.  **Redis Lists (`chat:${chatId}`)**:
    *   Utilizado para ordenar cronologicamente o histórico de mensagens de uma determinada sala/chat.
    *   **Inserção:** Quando uma mensagem é criada, fazemos um `rPush` (insere no final da lista) do ID da mensagem.
    *   **Leitura:** Para listar as mensagens, lemos os IDs com `lRange(0, -1)` e depois buscamos o Hash correspondente de cada ID.
    *   **Remoção:** Quando uma mensagem é apagada, removemos o ID da lista com `lRem` e apagamos o Hash com `del`.

---

## 📁 Estrutura de Arquivos do Projeto

```text
├── src/
│   ├── config/
│   │   └── redis.ts         # Configuração e inicialização da conexão com o Redis
│   ├── controllers/
│   │   └── chatController.ts # Regras de negócio e implementação das rotas CRUD
│   └── server.ts            # Configuração e inicialização da API Express
├── Dockerfile               # Configuração da imagem da API Node.js
├── docker-compose.yml       # Orquestrador do container da API e do Redis
├── package.json             # Dependências e scripts do projeto
├── tsconfig.json            # Configuração do compilador TypeScript
└── README.md                # Documentação do projeto (este arquivo)
```

---

## 🚀 Como Iniciar a Aplicação

Certifique-se de possuir o **Docker** e o **Docker Compose** instalados em sua máquina.

1.  **Suba os containers:**
    No diretório raiz do projeto, execute o seguinte comando no terminal:
    ```bash
    docker compose up --build
    ```

2.  **Verifique a inicialização:**
    *   O Redis iniciará na porta padrão `6379`.
    *   A API Express iniciará na porta `3000` (com suporte a hot-reload graças ao volume sincronizado e `ts-node-dev`).
    *   Para testar se a API está online, acesse: `GET http://localhost:3000/health`.

---

## 📡 Fluxo de Teste da API (CRUD)

Você pode testar todas as rotas da API utilizando clientes HTTP como **Postman**, **Insomnia** ou diretamente através do terminal com comandos **cURL**.

### 1. Criar Mensagem (CREATE)
Envia os dados de uma mensagem para persistência no Redis (Hash + List).

*   **Rota:** `POST /mensagens`
*   **Headers:** `Content-Type: application/json`
*   **Corpo da Requisição (JSON):**
    ```json
    {
      "chatId": "sala_slack_dev",
      "msgId": "msg_001",
      "usuario": "Carlos",
      "texto": "Olá mundo!"
    }
    ```
*   **Exemplo de cURL:**
    ```bash
    curl -X POST http://localhost:3000/mensagens \
      -H "Content-Type: application/json" \
      -d '{"chatId": "sala_slack_dev", "msgId": "msg_001", "usuario": "Carlos", "texto": "Olá mundo!"}'
    ```

> 💡 **Dica de teste:** Crie uma segunda mensagem com ID `msg_002` para validar a ordenação de lista:
> ```bash
> curl -X POST http://localhost:3000/mensagens \
>   -H "Content-Type: application/json" \
>   -d '{"chatId": "sala_slack_dev", "msgId": "msg_002", "usuario": "Ana", "texto": "Oi pessoal, tudo bem?"}'
> ```

---

### 2. Buscar Histórico do Chat (READ)
Busca a lista de mensagens associadas a uma sala específica em ordem de envio.

*   **Rota:** `GET /mensagens/:chatId`
*   **Exemplo de cURL:**
    ```bash
    curl http://localhost:3000/mensagens/sala_slack_dev
    ```
*   **Resposta Esperada (JSON):**
    ```json
    [
      {
        "chatId": "sala_slack_dev",
        "msgId": "msg_001",
        "usuario": "Carlos",
        "texto": "Olá mundo!",
        "timestamp": "1716744821000"
      },
      {
        "chatId": "sala_slack_dev",
        "msgId": "msg_002",
        "usuario": "Ana",
        "texto": "Oi pessoal, tudo bem?",
        "timestamp": "1716744850000"
      }
    ]
    ```

---

### 3. Editar Mensagem (UPDATE)
Altera o conteúdo textual (`texto`) de uma mensagem existente baseada no `msgId`.

*   **Rota:** `PUT /mensagens/:msgId`
*   **Headers:** `Content-Type: application/json`
*   **Corpo da Requisição (JSON):**
    ```json
    {
      "texto": "Olá mundo! (Texto Editado)"
    }
    ```
*   **Exemplo de cURL:**
    ```bash
    curl -X PUT http://localhost:3000/mensagens/msg_001 \
      -H "Content-Type: application/json" \
      -d '{"texto": "Olá mundo! (Texto Editado)"}'
    ```

---

### 4. Deletar Mensagem (DELETE)
Remove o ID da mensagem da lista correspondente do chat e apaga o Hash de dados da mensagem no Redis.

*   **Rota:** `DELETE /mensagens/:chatId/:msgId`
*   **Exemplo de cURL:**
    ```bash
    curl -X DELETE http://localhost:3000/mensagens/sala_slack_dev/msg_001
    ```
*   **Resposta Esperada (JSON):**
    ```json
    {
      "success": true,
      "message": "Mensagem 'msg_001' removida com sucesso do chat 'sala_slack_dev'."
    }
    ```

---

## 🔍 Visualizando os Dados no Redis (CLI)

Durante a apresentação ou testes, você pode inspecionar como o Redis está organizando e persistindo as estruturas de dados de forma nativa.

1.  **Acesse o console do Redis de dentro do container:**
    ```bash
    docker exec -it redis-db redis-cli
    ```

2.  **Liste as chaves salvas:**
    ```redis
    KEYS *
    ```
    *(Você verá saídas como `chat:sala_slack_dev` e `mensagem:msg_002`)*

3.  **Verifique a lista de ordenação do Chat:**
    ```redis
    LRANGE chat:sala_slack_dev 0 -1
    ```

4.  **Veja todos os campos de uma Mensagem específica:**
    ```redis
    HGETALL mensagem:msg_002
    ```

---

## 👥 Integrantes do Grupo

Insira as informações acadêmicas do grupo aqui para a entrega final:
*   **Aluno 1:** [Nome completo / Matrícula]
*   **Aluno 2:** [Nome completo / Matrícula]
*   **Aluno 3:** [Nome completo / Matrícula]
*   **Aluno 4:** [Nome completo / Matrícula]
