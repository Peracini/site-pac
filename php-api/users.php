<?php
// Gestão da equipe: quem pode entrar no painel.
// Somente administradores listam/criam/editam/excluem. Qualquer usuário pode trocar a própria senha.
require_once __DIR__ . '/config.php';
cors();
ensure_schema();

$method = $_SERVER['REQUEST_METHOD'];
$id     = $_GET['id'] ?? null;
$body   = json_decode(file_get_contents('php://input'), true) ?? [];

// ── Trocar a própria senha ──────────────────────────────────────
if ($method === 'POST' && ($_GET['action'] ?? '') === 'password') {
    $me = tokenData();
    if (!$me) json_out(['error' => 'Não autorizado'], 401);
    $st = db()->prepare('SELECT * FROM users WHERE email = ?');
    $st->execute([$me['email']]);
    $u = $st->fetch();
    if (!$u) json_out(['error' => 'Este acesso é o do administrador principal e a senha dele é trocada pelo servidor.'], 422);
    if (!password_verify($body['atual'] ?? '', $u['password_hash'])) json_out(['error' => 'Senha atual incorreta'], 422);
    $nova = $body['nova'] ?? '';
    if (strlen($nova) < 8) json_out(['error' => 'A nova senha precisa ter pelo menos 8 caracteres'], 422);
    db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([password_hash($nova, PASSWORD_DEFAULT), $u['id']]);
    json_out(['ok' => true]);
}

requireAdmin();

if ($method === 'GET') {
    json_out(db()->query('SELECT id, nome, email, role, active, last_login, created_at FROM users ORDER BY nome')->fetchAll());
}

if ($method === 'POST') {
    $nome  = mb_substr(trim($body['nome'] ?? ''), 0, 200);
    $email = strtolower(mb_substr(trim($body['email'] ?? ''), 0, 200));
    $pass  = $body['password'] ?? '';
    $role  = ($body['role'] ?? 'member') === 'admin' ? 'admin' : 'member';

    if ($nome === '') json_out(['error' => 'Informe o nome'], 422);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) json_out(['error' => 'E-mail inválido'], 422);
    if (strlen($pass) < 8) json_out(['error' => 'A senha precisa ter pelo menos 8 caracteres'], 422);
    if (strtolower(ADMIN_EMAIL) === $email) json_out(['error' => 'Este e-mail já é o do administrador principal'], 422);

    try {
        db()->prepare('INSERT INTO users (nome, email, password_hash, role) VALUES (?,?,?,?)')
            ->execute([$nome, $email, password_hash($pass, PASSWORD_DEFAULT), $role]);
        json_out(['ok' => true, 'id' => db()->lastInsertId()], 201);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') json_out(['error' => 'Já existe um usuário com este e-mail'], 409);
        json_out(['error' => 'Erro ao criar usuário'], 500);
    }
}

if ($method === 'PUT') {
    if (!$id) json_out(['error' => 'id obrigatório'], 400);
    $sets = []; $vals = [];
    if (isset($body['nome']))   { $sets[] = 'nome = ?';   $vals[] = mb_substr(trim($body['nome']), 0, 200); }
    if (isset($body['active'])) { $sets[] = 'active = ?'; $vals[] = $body['active'] ? 1 : 0; }
    if (isset($body['role']))   { $sets[] = 'role = ?';   $vals[] = $body['role'] === 'admin' ? 'admin' : 'member'; }
    if (!empty($body['password'])) {
        if (strlen($body['password']) < 8) json_out(['error' => 'A senha precisa ter pelo menos 8 caracteres'], 422);
        $sets[] = 'password_hash = ?'; $vals[] = password_hash($body['password'], PASSWORD_DEFAULT);
    }
    if (!$sets) json_out(['error' => 'Nada para alterar'], 400);
    $vals[] = $id;
    db()->prepare('UPDATE users SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
    json_out(['ok' => true]);
}

if ($method === 'DELETE') {
    if (!$id) json_out(['error' => 'id obrigatório'], 400);
    db()->prepare('DELETE FROM users WHERE id = ?')->execute([$id]);
    json_out(['deleted' => true]);
}

json_out(['error' => 'Método não permitido'], 405);
