<?php
require_once __DIR__ . '/config.php';
cors();

$method = $_SERVER['REQUEST_METHOD'];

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
        ensure_schema();
        $st = db()->prepare('INSERT INTO leads (nome, empresa, email, telefone, origem) VALUES (?,?,?,?,?)');
        $st->execute([$nome, $empresa, $email, $telefone, $origem]);

        // Se o cadastro veio de um documento, devolve o token que libera o arquivo
        $out = ['ok' => true];
        if ($origem !== '') {
            $d = db()->prepare('SELECT slug FROM documents WHERE slug = ?');
            $d->execute([$origem]);
            if ($d->fetch()) $out['token'] = unlock_token($origem);
        }
        json_out($out, 201);
    } catch (Exception $e) {
        json_out(['error' => 'Não foi possível salvar agora. Tente novamente.'], 500);
    }
}

// ── GET (admin): lista ou exporta CSV ───────────────────────────
if ($method === 'GET') {
    requireAuth();
    ensure_schema();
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
