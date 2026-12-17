<?php
declare(strict_types=1);
// Only numeric QQ IDs are accepted. No caller-supplied URLs, no cookies or redirects.
header('Cache-Control: private, no-store');
header('X-Content-Type-Options: nosniff');
header('Cross-Origin-Resource-Policy: same-origin');
header('Content-Type: text/plain; charset=utf-8');
function fail(int $status): never {
    http_response_code($status);
    exit;
}
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    fail(405);
}
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== 'https://dazezhang.com'
    || ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin') !== 'same-origin') fail(403);
if (($_SERVER['QUERY_STRING'] ?? '') !== '' || (int)($_SERVER['CONTENT_LENGTH'] ?? 0)>64) fail(400);
if (strtolower(trim(explode(';', $_SERVER['CONTENT_TYPE'] ?? '')[0])) !== 'application/x-www-form-urlencoded') fail(415);
$number=$_POST['qq'] ?? '';
if (!is_string($number) || !preg_match('/\A[1-9][0-9]{4,11}\z/D',$number)) fail(400);

// A bounded number of short-lived rate counters, with neither the address nor account stored.
$bucket=crc32($_SERVER['REMOTE_ADDR'] ?? '') & 65535;
$now=time();
$counter=@fopen('/var/lib/santa-studio/qq.counters','c+b');
if (!$counter || !flock($counter,LOCK_EX) || fseek($counter,8*$bucket)!==0) fail(503);
$bytes=fread($counter,8);
[$since,$hits]=strlen($bytes)===8 ? array_values(unpack('N2',$bytes)) : [0,0];
if ($now-$since>=60 || $since>$now) { $since=$now; $hits=0; }
if ($hits>=18) {
    header('Retry-After: 60');
    fail(429);
}
if (fseek($counter,8*$bucket)!==0 || fwrite($counter,pack('N2',$since,$hits+1))!==8) fail(503);
fclose($counter);
$url='https://q1.qlogo.cn/g?b=qq&nk='.$number.'&s=640';
$curl=curl_init($url);
$bytes='';
curl_setopt_array($curl,[
    CURLOPT_FOLLOWLOCATION=>false,
    CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,
    CURLOPT_CONNECTTIMEOUT_MS=>3000,
    CURLOPT_TIMEOUT_MS=>6900,
    CURLOPT_SSL_VERIFYPEER=>true,
    CURLOPT_SSL_VERIFYHOST=>2,
    CURLOPT_WRITEFUNCTION=>static function($ch,string $data) use (&$bytes):int {
        $n=strlen($data);
        if (strlen($bytes)+$n>3145728) return 0;
        $bytes.=$data;
        return $n;
    }
]);
$ok=curl_exec($curl);
$status=curl_getinfo($curl,CURLINFO_RESPONSE_CODE);
curl_close($curl);
if (!$ok || $status!==200 || strlen($bytes)<64) fail(502);
$info=@getimagesizefromstring($bytes);
if (!$info || $info[0]<20 || $info[1]<20 || max($info[0],$info[1])>2048
    || !in_array($info[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG,IMAGETYPE_WEBP],true)) fail(502);
header('Content-Type: '.$info['mime']);
header('Content-Length: '.strlen($bytes));
echo $bytes;
