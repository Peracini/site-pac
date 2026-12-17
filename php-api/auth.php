<?php
require_once __DIR__ . '/config.php';
cors();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body  = json_decode(file_get_contents('php://input'), true) ?? [];
    $email = strtolower(trim($body['email'] ?? ''));
    $pass  = $body['password'] ?? '';

    // 1) Usuários da equipe (tabela users)
    try {
        ensure_schema();
        $st = db()->prepare('SELECT * FROM users WHERE email = ? AND active = 1');
        $st->execute([$email]);
        $u = $st->fetch();
        if ($u && password_verify($pass, $u['password_hash'])) {
            db()->prepare('UPDATE users SET last_login = NOW() WHERE id = ?')->execute([$u['id']]);
            json_out(['token' => makeToken($u['email'], $u['role'], $u['nome']), 'role' => $u['role'], 'nome' => $u['nome']]);
        }
    } catch (Exception $e) { /* se o banco falhar, ainda permite o administrador original */ }

    // 2) Administrador original (config.php)
    if (strtolower(ADMIN_EMAIL) === $email && password_verify($pass, ADMIN_PASSWORD_HASH)) {
        json_out(['token' => makeToken(ADMIN_EMAIL, 'admin', 'Administrador'), 'role' => 'admin', 'nome' => 'Administrador']);
    }

    usleep(700000); // desacelera tentativas de adivinhar senha
    json_out(['error' => 'E-mail ou senha incorretos'], 401);
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $d = tokenData();
    if (!$d) json_out(['error' => 'Token inválido'], 401);
    json_out(['email' => $d['email'], 'role' => $d['role'], 'nome' => $d['nome'], 'valid' => true]);
}
