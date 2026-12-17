<?php
define('DB_HOST', 'localhost');
define('DB_NAME', 'peraci18_blog');
define('DB_USER', 'peraci18_admin');
define('DB_PASS', '*{&Wh&f,=-J$');
define('JWT_SECRET', 'pac-advogados-ribeirão-preto-2026-chave-secreta');
define('ADMIN_EMAIL', 'peracinif@gmail.com');
define('ADMIN_PASSWORD_HASH', '$2b$12$EyRg8V9URKcQmWS5fosyh.JalRpsZvMMKUV44KLyMauIBrgr8uiHW');

function db(): PDO {
    static $pdo = null;
    if ($pdo === null) {
        $pdo = new PDO(
            'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
            DB_USER, DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
             PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
        );
    }
    return $pdo;
}

function cors(): void {
    header('Access-Control-Allow-Origin: *');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
    header('Content-Type: application/json; charset=utf-8');
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
}

function json_out($data, int $code = 200): void {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function makeToken(string $email, string $role = 'admin', string $nome = ''): string {
    $payload = base64_encode(json_encode(['email' => $email, 'role' => $role, 'nome' => $nome, 'exp' => time() + 86400]));
    $sig     = hash_hmac('sha256', $payload, JWT_SECRET);
    return $payload . '.' . $sig;
}

// Dados do token enviado no cabeçalho Authorization (ou null se ausente/inválido/expirado)
function tokenData(): ?array {
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (substr($h, 0, 7) !== 'Bearer ') return null;
    $parts = explode('.', substr($h, 7), 2);
    if (count($parts) !== 2) return null;
    [$payload, $sig] = $parts;
    if (!hash_equals(hash_hmac('sha256', $payload, JWT_SECRET), $sig)) return null;
    $data = json_decode(base64_decode($payload), true);
    if (!$data || $data['exp'] < time()) return null;
    // Tokens antigos (sem perfil) pertencem ao administrador original
    $data['role'] = $data['role'] ?? 'admin';
    $data['nome'] = $data['nome'] ?? '';
    return $data;
}

function verifyToken(): ?string {
    $d = tokenData();
    return $d ? $d['email'] : null;
}

function requireAuth(): void {
    if (!verifyToken()) { json_out(['error' => 'Não autorizado'], 401); }
}

function requireAdmin(): void {
    $d = tokenData();
    if (!$d) json_out(['error' => 'Não autorizado'], 401);
    if ($d['role'] !== 'admin') json_out(['error' => 'Apenas administradores'], 403);
}

// Cria as tabelas novas e colunas que faltam (roda sozinho, uma vez por requisição)
function ensure_schema(): void {
    static $done = false;
    if ($done) return;
    $done = true;
    $pdo = db();

    $pdo->exec("CREATE TABLE IF NOT EXISTS `users` (
      `id`            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      `nome`          VARCHAR(200) NOT NULL,
      `email`         VARCHAR(200) NOT NULL UNIQUE,
      `password_hash` VARCHAR(255) NOT NULL,
      `role`          ENUM('admin','member') NOT NULL DEFAULT 'member',
      `active`        TINYINT(1) NOT NULL DEFAULT 1,
      `last_login`    TIMESTAMP NULL DEFAULT NULL,
      `created_at`    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS `leads` (
      `id`         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      `nome`       VARCHAR(200) NOT NULL,
      `empresa`    VARCHAR(200) NOT NULL DEFAULT '',
      `email`      VARCHAR(200) NOT NULL,
      `telefone`   VARCHAR(40)  NOT NULL DEFAULT '',
      `origem`     VARCHAR(200) NOT NULL DEFAULT '',
      `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX `idx_email` (`email`),
      INDEX `idx_date`  (`created_at`),
      INDEX `idx_origem` (`origem`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $pdo->exec("CREATE TABLE IF NOT EXISTS `doc_events` (
      `id`         BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
      `doc_id`     INT UNSIGNED NOT NULL,
      `event`      ENUM('view','open','download') NOT NULL,
      `canal`      VARCHAR(60)  NOT NULL DEFAULT '',
      `referrer`   VARCHAR(500) NOT NULL DEFAULT '',
      `device`     VARCHAR(20)  NOT NULL DEFAULT 'desktop',
      `browser`    VARCHAR(50)  NOT NULL DEFAULT '',
      `ip_hash`    VARCHAR(32)  NOT NULL DEFAULT '',
      `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX `idx_doc_date` (`doc_id`, `created_at`),
      INDEX `idx_doc_event` (`doc_id`, `event`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");

    $cols = [
        'gate'       => "TINYINT(1) NOT NULL DEFAULT 0",
        'created_by' => "VARCHAR(200) NOT NULL DEFAULT ''",
    ];
    $st = $pdo->prepare("SELECT COUNT(*) FROM information_schema.COLUMNS
                         WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'documents' AND COLUMN_NAME = ?");
    foreach ($cols as $col => $def) {
        $st->execute([$col]);
        if (!(int)$st->fetchColumn()) $pdo->exec("ALTER TABLE `documents` ADD COLUMN `$col` $def");
    }
}

// Token que libera o download de um documento depois que a pessoa preenche o cadastro
function unlock_token(string $slug): string {
    return substr(hash_hmac('sha256', 'unlock:' . $slug, JWT_SECRET), 0, 32);
}

// Garante que links antigos /docs/arquivo.pdf passem pela página rastreada /d/arquivo
function ensure_docs_htaccess(): void {
    $dir = __DIR__ . '/../docs';
    if (!is_dir($dir)) return;
    $f = $dir . '/.htaccess';
    if (is_file($f)) return;
    @file_put_contents($f, "RewriteEngine On\nRewriteRule ^([A-Za-z0-9\\-]+)\\.(pdf|html?)$ /d/$1 [R=302,L,NE]\n");
}
