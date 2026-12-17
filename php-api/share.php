<?php
// Página pública do documento + registro de acessos/downloads + entrega do arquivo.
//   GET share.php?slug=X                 -> dados do documento (conta 1 acesso)
//   GET share.php?slug=X&mode=open       -> abre o arquivo no navegador (conta 1 leitura)
//   GET share.php?slug=X&mode=download   -> baixa o arquivo (conta 1 download)
// Parâmetros opcionais: c=canal (ex: whatsapp), ref=origem do visitante, t=token do cadastro, p=1 (acesso interno, não conta)
require_once __DIR__ . '/config.php';
cors();
ensure_schema();
ensure_docs_htaccess();

$slug = preg_replace('/[^a-z0-9\-]/', '', strtolower($_GET['slug'] ?? ''));
$mode = $_GET['mode'] ?? 'info';
if (!$slug) json_out(['error' => 'Documento não informado'], 400);

$st = db()->prepare('SELECT * FROM documents WHERE slug = ?');
$st->execute([$slug]);
$doc = $st->fetch();
if (!$doc) json_out(['error' => 'Documento não encontrado'], 404);

function is_bot(): bool {
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    if ($ua === '') return true;
    // inclui os "robôs de pré-visualização" que WhatsApp, Slack, LinkedIn etc. disparam ao colar o link
    return (bool) preg_match('/bot|crawler|spider|slurp|curl|wget|python|php|whatsapp|facebookexternalhit|telegram|slack|linkedin|twitter|preview|headless/i', $ua);
}

function log_event(array $doc, string $event): void {
    if (!empty($_GET['p']) || is_bot()) return;
    $ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
    $device = 'desktop';
    if (preg_match('/Mobile|Android|iPhone|iPad/i', $ua)) $device = preg_match('/iPad/i', $ua) ? 'tablet' : 'mobile';
    $browser = 'Outro';
    if (strpos($ua, 'Edg') !== false)          $browser = 'Edge';
    elseif (strpos($ua, 'Firefox') !== false)  $browser = 'Firefox';
    elseif (strpos($ua, 'Chrome') !== false)   $browser = 'Chrome';
    elseif (strpos($ua, 'Safari') !== false)   $browser = 'Safari';
    $ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? '';
    $ip = trim(explode(',', $ip)[0]);
    $hash = substr(hash_hmac('sha256', $ip . '|' . $ua, JWT_SECRET), 0, 32);
    $canal = substr(preg_replace('/[^a-z0-9\-_]/', '', strtolower($_GET['c'] ?? '')), 0, 60);
    $ref   = $event === 'view' ? substr(trim($_GET['ref'] ?? ''), 0, 500) : '';
    try {
        db()->prepare('INSERT INTO doc_events (doc_id, event, canal, referrer, device, browser, ip_hash) VALUES (?,?,?,?,?,?,?)')
            ->execute([$doc['id'], $event, $canal, $ref, $device, $browser, $hash]);
    } catch (Exception $e) { /* nunca quebra a entrega do arquivo por causa do registro */ }
}

// ── Informações para a página pública ───────────────────────────
if ($mode === 'info') {
    log_event($doc, 'view');
    json_out([
        'slug'      => $doc['slug'],
        'titulo'    => $doc['titulo'],
        'descricao' => $doc['descricao'],
        'tipo'      => $doc['tipo'],
        'gate'      => (bool) $doc['gate'],
    ]);
}

// ── Entrega do arquivo ──────────────────────────────────────────
if ($mode !== 'open' && $mode !== 'download') json_out(['error' => 'Modo inválido'], 400);

if ($doc['gate'] && !hash_equals(unlock_token($slug), $_GET['t'] ?? '')) {
    header('Location: /d/' . $slug);   // sem cadastro, volta para a página do documento
    exit;
}

$path = realpath(__DIR__ . '/../docs/' . $doc['filename']);
$base = realpath(__DIR__ . '/../docs');
if (!$path || !$base || strpos($path, $base) !== 0 || !is_file($path)) json_out(['error' => 'Arquivo indisponível'], 404);

log_event($doc, $mode);

$ext  = strtolower(pathinfo($path, PATHINFO_EXTENSION));
$mime = $ext === 'pdf' ? 'application/pdf' : 'text/html; charset=utf-8';
$safeName = preg_replace('/[^A-Za-z0-9._\-]/', '_', $doc['filename']);
header_remove('Access-Control-Allow-Methods');
header('Content-Type: ' . $mime);
header('Content-Disposition: ' . ($mode === 'download' ? 'attachment' : 'inline') . '; filename="' . $safeName . '"');
header('Content-Length: ' . filesize($path));
header('X-Robots-Tag: noindex');
header('Cache-Control: private, max-age=0');
readfile($path);
exit;
