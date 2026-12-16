# Município em Foco - Backend

API REST desenvolvida em Node.js, Express e SQLite para armazenar a relação entre a localização geográfica do usuário e o município selecionado a partir dos dados públicos do IBGE.

Este backend é utilizado pelo aplicativo React Native do projeto:
https://github.com/DavidRdss/Faculdade-prova

## Tecnologias

- Node.js
- Express
- SQLite com better-sqlite3
- CORS
- dotenv

## Requisitos

- Node.js 20 ou superior
- npm

## Instalação e execução local

1. Clone este repositório.
2. Instale as dependências:

    npm install

3. Copie o arquivo .env.example para .env (opcional; a porta padrão é 3000).
4. Inicie o servidor:

    npm run dev

Ou, sem modo de desenvolvimento:

    npm start

O servidor escuta na porta 3000 e aceita conexões locais pela rede. O banco SQLite será criado automaticamente em data/locations.db na primeira execução.

## Endereço usado pelo aplicativo

O aplicativo precisa apontar para o endereço do servidor:

- Emulador Android: http://10.0.2.2:3000/api
- Simulador iOS: http://localhost:3000/api
- Celular físico: http://IP-DO-COMPUTADOR:3000/api (os dois aparelhos devem estar na mesma rede Wi-Fi)

No app, configure a variável EXPO_PUBLIC_API_URL no arquivo .env.

## Rotas disponíveis

### GET /health

Verifica se o backend está ativo.

Exemplo de resposta:

    {
      "status": "ok",
      "service": "municipio-em-foco-backend"
    }

### POST /api/locations

Salva as coordenadas junto com o código, nome e UF do município.

Exemplo de requisição:

    curl -X POST http://localhost:3000/api/locations \
      -H "Content-Type: application/json" \
      -d '{"latitude":-8.0476,"longitude":-34.8770,"municipio_id":2611606,"municipio_nome":"Recife","uf":"PE","endereco":"Boa Viagem"}'

A rota valida latitude, longitude, código IBGE, nome e sigla da UF. Em caso de sucesso, responde com HTTP 201 e o registro inserido no banco.

### GET /api/locations?limit=50

Retorna os registros mais recentes persistidos no SQLite. O parâmetro limit é opcional e aceita valores entre 1 e 100.

Exemplo:

    curl http://localhost:3000/api/locations

## Persistência

A tabela locations contém:

| Campo | Descrição |
|---|---|
| id | Identificador do registro |
| latitude | Latitude do dispositivo |
| longitude | Longitude do dispositivo |
| municipio_id | Código oficial do município no IBGE |
| municipio_nome | Nome do município |
| uf | Sigla do estado |
| endereco | Referência de endereço opcional |
| created_at | Data de criação do registro |

O banco é criado automaticamente e não é versionado no Git. Ele permanece salvo localmente entre reinicializações do servidor.

## Estrutura

    .
    ├── server.js
    ├── package.json
    ├── .env.example
    └── .gitignore


## Verificação automática

O projeto possui verificações simples com os recursos nativos do Node.js:

    npm run check
    npm test

O teste de integração inicia o servidor, verifica a rota de saúde, cria um registro com POST, consulta o histórico com GET e testa uma requisição inválida. O GitHub Actions executa essas verificações em cada push e pull request.
