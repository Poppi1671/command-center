<?php
// Urban Canvas - shared helpers for checkout + webhook (rebuilt Oct 4, 2026)
// Do not put secrets here. Secrets live in api/config.php only.

header('X-Content-Type-Options: nosniff');

function tt_json($data, $code = 200) {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

$TT_CONFIG_OK = false;
if (is_file(__DIR__ . '/config.php')) {
    require __DIR__ . '/config.php';
    $TT_CONFIG_OK = true;
}
function tt_cfg($name, $default = '') {
    if (defined($name)) return constant($name);
    if (isset($GLOBALS[$name])) return $GLOBALS[$name];
    return $default;
}
function tt_is_placeholder($v) {
    $v = trim((string)$v);
    return $v === '' || stripos($v, 'PASTE') !== false || stripos($v, 'xxxx') !== false;
}

// Private data folder: outside public_html when possible.
function tt_data_dir() {
    $c = tt_cfg('TT_DATA');
    $cands = [];
    if ($c) $cands[] = $c;
    $home = dirname(__DIR__, 2);              // the folder that holds public_html
    $cands[] = $home . '/tt_data';
    foreach ($cands as $d) {
        if (is_dir($d) && is_writable($d)) return rtrim($d, '/');
    }
    $d = $home . '/tt_data';
    if (@mkdir($d, 0750, true) || is_dir($d)) return $d;
    // last resort: inside api/data, protected by .htaccess
    $d = __DIR__ . '/data';
    if (!is_dir($d)) @mkdir($d, 0750, true);
    if (!is_file($d . '/.htaccess')) @file_put_contents($d . '/.htaccess', "Require all denied\nDeny from all\n");
    return $d;
}
function tt_save($sub, $name, $data) {
    $dir = tt_data_dir() . '/' . $sub;
    if (!is_dir($dir)) @mkdir($dir, 0750, true);
    $name = preg_replace('/[^A-Za-z0-9_\-]/', '', $name);
    return @file_put_contents($dir . '/' . $name . '.json', json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE), LOCK_EX) !== false;
}
function tt_load($sub, $name) {
    $name = preg_replace('/[^A-Za-z0-9_\-]/', '', $name);
    $f = tt_data_dir() . '/' . $sub . '/' . $name . '.json';
    if (!is_file($f)) return null;
    return json_decode(file_get_contents($f), true);
}

function tt_stripe($method, $path, $params = []) {
    $key = tt_cfg('TT_STRIPE_KEY');
    $base = tt_cfg('TT_STRIPE_API', 'https://api.stripe.com'); // only changed for local testing
    $ch = curl_init();
    $url = $base . $path;
    $opts = [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_USERPWD => $key . ':',
        CURLOPT_TIMEOUT => 30,
        CURLOPT_HTTPHEADER => ['Stripe-Version: 2024-06-20'],
    ];
    if ($method === 'POST') {
        $opts[CURLOPT_POST] = true;
        $opts[CURLOPT_POSTFIELDS] = http_build_query($params);
    } elseif ($params) {
        $url .= '?' . http_build_query($params);
    }
    $opts[CURLOPT_URL] = $url;
    curl_setopt_array($ch, $opts);
    $body = curl_exec($ch);
    $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($body === false) return [0, ['error' => ['message' => 'Network error: ' . $err]]];
    return [$code, json_decode($body, true)];
}

function tt_mail($to, $subject, $text, $name = 'Urban Canvas') {   // 12/07/2026: optional sender name per brand
    if (!$to) return false;
    $from = tt_cfg('TT_MAIL_FROM', 'support@threadedtruthsapparelco.com');
    $headers = "From: " . str_replace(["\r", "\n", '<', '>'], '', (string)$name ?: 'Urban Canvas') . " <$from>\r\nReply-To: $from\r\nContent-Type: text/plain; charset=UTF-8\r\n";
    if (is_file('/home/u732570899/domains/3gswebsolutions.com/public_html/api/th-mailer.php')) { require_once '/home/u732570899/domains/3gswebsolutions.com/public_html/api/th-mailer.php'; $ok = false; foreach (array_filter(array_map('trim', explode(',', (string)$to))) as $one) $ok = th_api_mail($one, (string)$subject, (string)$text, (string)$name ?: 'Urban Canvas') || $ok; if ($ok) return true; }
    return @mail($to, $subject, $text, $headers);
}
