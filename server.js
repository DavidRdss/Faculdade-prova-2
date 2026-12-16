require('dotenv').config();

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = process.env.PORT || 3000;

// Cria a pasta de dados e o banco SQLite na primeira execução.
const dataDirectory = path.join(__dirname, 'data');
fs.mkdirSync(dataDirectory, { recursive: true });

const database = new Database(path.join(dataDirectory, 'locations.db'));
database.pragma('journal_mode = WAL');

database.exec(`
  CREATE TABLE IF NOT EXISTS locations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    municipio_id INTEGER NOT NULL,
    municipio_nome TEXT NOT NULL,
    uf TEXT NOT NULL,
    endereco TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

app.use(cors());
app.use(express.json({ limit: '20kb' }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'municipio-em-foco-backend' });
});

// POST: salva as coordenadas junto com o município retornado pelo IBGE.
app.post('/api/locations', (req, res) => {
  const {
    latitude,
    longitude,
    municipio_id,
    municipio_nome,
    uf,
    endereco = '',
  } = req.body || {};

  const lat = Number(latitude);
  const lon = Number(longitude);
  const idMunicipio = Number(municipio_id);
  const nomeMunicipio = String(municipio_nome || '').trim();
  const siglaUf = String(uf || '').trim().toUpperCase();

  if (
    !Number.isFinite(lat) ||
    lat < -90 ||
    lat > 90 ||
    !Number.isFinite(lon) ||
    lon < -180 ||
    lon > 180
  ) {
    return res.status(400).json({ error: 'Latitude ou longitude inválida.' });
  }

  if (
    !Number.isInteger(idMunicipio) ||
    idMunicipio <= 0 ||
    !nomeMunicipio ||
    !/^[A-Z]{2}$/.test(siglaUf)
  ) {
    return res.status(400).json({
      error: 'Informe o código IBGE, o nome do município e uma UF válida.',
    });
  }

  try {
    const result = database.prepare(`
      INSERT INTO locations
        (latitude, longitude, municipio_id, municipio_nome, uf, endereco)
      VALUES
        (@latitude, @longitude, @municipio_id, @municipio_nome, @uf, @endereco)
    `).run({
      latitude: lat,
      longitude: lon,
      municipio_id: idMunicipio,
      municipio_nome: nomeMunicipio,
      uf: siglaUf,
      endereco: String(endereco).trim().slice(0, 180),
    });

    const registro = database
      .prepare('SELECT * FROM locations WHERE id = ?')
      .get(result.lastInsertRowid);

    return res.status(201).json({
      message: 'Localização salva com sucesso.',
      registro,
    });
  } catch (error) {
    console.error('Erro ao salvar localização:', error);
    return res.status(500).json({ error: 'Erro interno ao salvar o registro.' });
  }
});

// GET: retorna os registros mais recentes para a tela de histórico.
app.get('/api/locations', (req, res) => {
  const requestedLimit = Number.parseInt(req.query.limit, 10);
  const limit = Number.isInteger(requestedLimit)
    ? Math.min(Math.max(requestedLimit, 1), 100)
    : 50;

  try {
    const registros = database
      .prepare('SELECT * FROM locations ORDER BY id DESC LIMIT ?')
      .all(limit);

    return res.json({
      total: registros.length,
      registros,
    });
  } catch (error) {
    console.error('Erro ao consultar histórico:', error);
    return res.status(500).json({ error: 'Erro interno ao consultar o histórico.' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log('Backend disponível na porta ' + PORT);
});
