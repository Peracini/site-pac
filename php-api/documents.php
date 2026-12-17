<?php
require_once __DIR__ . '/config.php';
cors();
ensure_schema();
ensure_docs_htaccess();

$method = $_SERVER['REQUEST_METHOD'];
$id     = $_GET['id'] ?? null;

// ── GET — lista documentos com métricas (só equipe logada) ───────
if ($method === 'GET') {
    requireAuth();

    // Detalhe de um documento: série diária, aparelhos, canais e contatos
    if (!empty($_GET['detail'])) {
        $did = (int) $_GET['detail'];
        $st = db()->prepare('SELECT * FROM documents WHERE id = ?');
        $st->execute([$did]);
        $doc = $st->fetch();
        if (!$doc) json_out(['error' => 'Documento não encontrado'], 404);

        $q = db()->prepare("SELECT DATE(created_at) d,
                                   SUM(event='view') views, SUM(event='open') opens, SUM(event='download') downloads
                            FROM doc_events WHERE doc_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 29 DAY)
                            GROUP BY DATE(created_at)");
        $q->execute([$did]);
        $byDay = [];
        foreach ($q->fetchAll() as $r) $byDay[$r['d']] = $r;
        $daily = [];
        for ($i = 29; $i >= 0; $i--) {
            $d = date('Y-m-d', strtotime("-$i day"));
            $r = $byDay[$d] ?? ['views' => 0, 'opens' => 0, 'downloads' => 0];
            $daily[] = ['d' => $d, 'views' => (int)$r['views'], 'opens' => (int)$r['opens'], 'downloads' => (int)$r['downloads']];
        }

        $q = db()->prepare("SELECT device, COUNT(*) total FROM doc_events WHERE doc_id = ? AND event='view' GROUP BY device ORDER BY total DESC");
        $q->execute([$did]);
        $devices = $q->fetchAll();

        // Canais: usa ?c= do link; sem ele, tenta o domínio de onde a pessoa veio; senão "Direto"
        $q = db()->prepare("SELECT canal, referrer, COUNT(*) total FROM doc_events WHERE doc_id = ? AND event='view' GROUP BY canal, referrer");
        $q->execute([$did]);
        $canais = [];
        foreach ($q->fetchAll() as $r) {
            if ($r['canal'] !== '')        $nome = ucfirst($r['canal']);
            elseif ($r['referrer'] !== '') $nome = preg_replace('/^www\./', '', parse_url($r['referrer'], PHP_URL_HOST) ?: 'Outro');
            else                           $nome = 'Direto';
            $canais[$nome] = ($canais[$nome] ?? 0) + (int) $r['total'];
        }
        arsort($canais);
        $canais = array_map(fn($k, $v) => ['canal' => $k, 'total' => $v], array_keys($canais), $canais);

        $q = db()->prepare('SELECT id, nome, empresa, email, telefone, created_at FROM leads WHERE origem = ? ORDER BY created_at DESC');
        $q->execute([$doc['slug']]);

        json_out(['daily' => $daily, 'devices' => $devices, 'canais' => $canais, 'leads' => $q->fetchAll()]);
    }

    $docs = db()->query("
        SELECT d.*,
               COALESCE(e.views, 0) views, COALESCE(e.uniq, 0) uniq,
               COALESCE(e.opens, 0) opens, COALESCE(e.downloads, 0) downloads,
               e.last_at, COALESCE(l.leads, 0) leads
        FROM documents d
        LEFT JOIN (
            SELECT doc_id,
                   SUM(event='view') views,
                   COUNT(DISTINCT CASE WHEN event='view' THEN ip_hash END) uniq,
                   SUM(event='open') opens, SUM(event='download') downloads,
                   MAX(created_at) last_at
            FROM doc_events GROUP BY doc_id
        ) e ON e.doc_id = d.id
        LEFT JOIN (SELECT origem, COUNT(*) leads FROM leads GROUP BY origem) l ON l.origem = d.slug
        ORDER BY d.created_at DESC
    ")->fetchAll();
    json_out($docs);
}

// ── PUT — editar título, descrição e cadastro obrigatório ───────
if ($method === 'PUT') {
    requireAuth();
    if (!$id) json_out(['error' => 'id obrigatório'], 400);
    $b = json_decode(file_get_contents('php://input'), true) ?? [];
    $sets = []; $vals = [];
    if (isset($b['titulo']) && trim($b['titulo']) !== '') { $sets[] = 'titulo = ?';    $vals[] = trim($b['titulo']); }
    if (isset($b['descricao']))                            { $sets[] = 'descricao = ?'; $vals[] = trim($b['descricao']); }
    if (isset($b['gate']))                                 { $sets[] = 'gate = ?';      $vals[] = $b['gate'] ? 1 : 0; }
    if (!$sets) json_out(['error' => 'Nada para alterar'], 400);
    $vals[] = $id;
    db()->prepare('UPDATE documents SET ' . implode(', ', $sets) . ' WHERE id = ?')->execute($vals);
    json_out(['ok' => true]);
}

// ── POST — upload de arquivo ─────────────────────────────────────
if ($method === 'POST') {
    requireAuth();

    if (empty($_FILES['arquivo'])) {
        json_out(['error' => 'Nenhum arquivo enviado'], 400);
    }

    $titulo    = trim($_POST['titulo'] ?? '');
    $slug      = trim($_POST['slug'] ?? '');
    $descricao = trim($_POST['descricao'] ?? '');
    $gate      = !empty($_POST['gate']) && $_POST['gate'] !== '0' ? 1 : 0;

    if (!$titulo || !$slug) {
        json_out(['error' => 'Título e slug são obrigatórios'], 422);
    }

    // Valida slug (só letras, números e hífens)
    $slug = preg_replace('/[^a-z0-9\-]/', '', strtolower($slug));
    if (!$slug) json_out(['error' => 'Slug inválido'], 422);

    $arquivo = $_FILES['arquivo'];
    $ext     = strtolower(pathinfo($arquivo['name'], PATHINFO_EXTENSION));

    if (!in_array($ext, ['html', 'htm', 'pdf'])) {
        json_out(['error' => 'Tipo não permitido. Use HTML ou PDF.'], 422);
    }

    $tipo     = ($ext === 'pdf') ? 'pdf' : 'html';
    $filename = $slug . '.' . $ext;
    $docsDir  = __DIR__ . '/../docs';

    // Cria pasta docs se não existir
    if (!is_dir($docsDir)) {
        mkdir($docsDir, 0755, true);
    }

    $destino = $docsDir . '/' . $filename;

    if (!move_uploaded_file($arquivo['tmp_name'], $destino)) {
        json_out(['error' => 'Erro ao salvar o arquivo no servidor'], 500);
    }

    // Salva no banco
    try {
        $st = db()->prepare(
            'INSERT INTO documents (slug, titulo, tipo, filename, descricao, gate, created_by) VALUES (?,?,?,?,?,?,?)
             ON DUPLICATE KEY UPDATE titulo=?, tipo=?, filename=?, descricao=?, gate=?'
        );
        $st->execute([$slug, $titulo, $tipo, $filename, $descricao, $gate, verifyToken(),
                      $titulo, $tipo, $filename, $descricao, $gate]);
        // 'url' é o link para compartilhar (página rastreada), não o arquivo cru
        json_out(['ok' => true, 'url' => '/d/' . $slug, 'filename' => $filename], 201);
    } catch (Exception $e) {
        json_out(['error' => $e->getMessage()], 500);
    }
}

// ── DELETE ────────────────────────────────────────────────────────
if ($method === 'DELETE') {
    requireAuth();
    if (!$id) json_out(['error' => 'id obrigatório'], 400);

    $doc = db()->prepare('SELECT * FROM documents WHERE id = ?');
    $doc->execute([$id]);
    $row = $doc->fetch();

    if (!$row) json_out(['error' => 'Documento não encontrado'], 404);

    // Remove arquivo físico
    $filepath = __DIR__ . '/../docs/' . $row['filename'];
    if (file_exists($filepath)) unlink($filepath);

    db()->prepare('DELETE FROM doc_events WHERE doc_id = ?')->execute([$id]);
    db()->prepare('DELETE FROM documents WHERE id = ?')->execute([$id]);
    json_out(['deleted' => true]);
}
