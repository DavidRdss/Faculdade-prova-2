# Teste rápido das rotas

Com o servidor iniciado em http://localhost:3000:

1. Verifique a saúde do servidor:

    curl http://localhost:3000/health

2. Crie um registro de exemplo:

    curl -X POST http://localhost:3000/api/locations \
      -H "Content-Type: application/json" \
      -d '{"latitude":-8.0476,"longitude":-34.8770,"municipio_id":2611606,"municipio_nome":"Recife","uf":"PE","endereco":"Teste manual"}'

3. Consulte o histórico:

    curl http://localhost:3000/api/locations?limit=10

A rota POST deve responder com HTTP 201. A rota GET retorna um objeto com total e registros.
