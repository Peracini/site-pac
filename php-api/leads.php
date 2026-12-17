<?php
require_once __DIR__ . '/config.php';
cors();

$method = $_SERVER['REQUEST_METHOD'];

// Cria a tabela sozinha na primeira vez (não precisa rodar o schema.sql de novo)
function ensure_table(): void {
    db()->exec("CREATE TABLE IF NOT EXISTS `leads` (
      `id`         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      `nome`       VARCHAR(200) NOT NULL,
      `empresa`    VARCHAR(200) NOT NULL DEFAULT '',
      `email`      VARCHAR(200) NOT NULL,
      `telefone`   VARCHAR(40)  NOT NULL DEFAULT '',
      `origem`     VARCHAR(200) NOT NULL DEFAULT '',
      `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX `idx_email` (`email`),
      INDEX `idx_date`  (`created_at`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}

// ── POST público: recebe o formulário ───────────────────────────
if ($method === 'POST') {
    $b = json_decode(file_get_contents('php://input'), true) ?? [];

    // Campo escondido (armadilha para robôs): se vier preenchido, finge sucesso e descarta
    if (!empty($b['website'])) json_out(['ok' => true]);

    $nome     = mb_substr(trim($b['nome'] ?? ''), 0, 200);
    $empresa  = mb_substr(trim($b['empresa'] ?? ''), 0, 200);
    $email    = mb_substr(trim($b['email'] ?? ''), 0, 200);
    $telefone = mb_substr(trim($b['telefone'] ?? ''), 0, 40);
    $origem   = mb_substr(trim($b['origem'] ?? ''), 0, 200);

    if ($nome === '')                              json_out(['error' => 'Informe seu nome.'], 422);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) json_out(['error' => 'Informe um e-mail válido.'], 422);
    if ($telefone !== '' && strlen(preg_replace('/\D/', '', $telefone)) < 10)
        json_out(['error' => 'Telefone inválido. Informe com DDD ou deixe em branco.'], 422);

    try {
        ensure_table();
        $st = db()->prepare('INSERT INTO leads (nome, empresa, email, telefone, origem) VALUES (?,?,?,?,?)');
        $st->execute([$nome, $empresa, $email, $telefone, $origem]);
        json_out(['ok' => true], 201);
    } catch (Exception $e) {
        json_out(['error' => 'Não foi possível salvar agora. Tente novamente.'], 500);
    }
}

// ── GET (admin): lista ou exporta CSV ───────────────────────────
if ($method === 'GET') {
    requireAuth();
    ensure_table();
    $rows = db()->query('SELECT * FROM leads ORDER BY created_at DESC')->fetchAll();
    json_out($rows);
}

// ── DELETE (admin) ──────────────────────────────────────────────
if ($method === 'DELETE') {
    requireAuth();
    $id = $_GET['id'] ?? null;
    if (!$id) json_out(['error' => 'id obrigatório'], 400);
    db()->prepare('DELETE FROM leads WHERE id = ?')->execute([$id]);
    json_out(['deleted' => true]);
}

json_out(['error' => 'Método não permitido'], 405);
