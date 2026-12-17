<?php
declare(strict_types=1);
namespace Hat;
const ORIGIN = 'https://dazezhang.com';
const HOME = ORIGIN.'/santa/';
const PRIVATE_DIR = '/var/lib/santa-studio/';
function enc(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function form(array $args): string { return http_build_query($args, '', '&', PHP_QUERY_RFC3986); }
function challenge(string $v): string { return enc(hash('sha256', $v, true)); }
function valid(bool $ok, string $why='response'): void {
    if (!$ok) throw new \RuntimeException($why);
}
function jsonObject(string $body): array {
    $data = json_decode($body, true, 32, JSON_BIGINT_AS_STRING | JSON_THROW_ON_ERROR);
    valid(is_array($data));
    return $data;
}
// All endpoints are fixed by the adapters. Photo URLs go through a separate
// per-platform allowlist and receive no OAuth, cookie, or referral headers.
function request(string $url, ?array $post=null, array $headers=[], bool $image=false): array {
    valid(str_starts_with($url, 'https://'));
    $h = curl_init($url);
    $body = ''; $fields = [];
    $max = $image ? 12582912 : 393216;
    foreach ($headers as $line) valid(!preg_match('/[\r\n]/', $line));
    $headers[] = $image ? 'Accept: image/png, image/jpeg, image/webp, image/gif' : 'Accept: application/json';
    $budget = (int)(1000 * (24.0 - (microtime(true) - ($_SERVER['REQUEST_TIME_FLOAT'] ?? microtime(true)))));
    valid($budget > 0, 'timeout');
    curl_setopt_array($h, [
        CURLOPT_FOLLOWLOCATION=>false, CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,
        CURLOPT_SSL_VERIFYPEER=>true, CURLOPT_SSL_VERIFYHOST=>2,
        CURLOPT_CONNECTTIMEOUT_MS=>2300, CURLOPT_TIMEOUT_MS=>min($budget, $image ? 6800 : 4800),
        CURLOPT_HTTPHEADER=>$headers, CURLOPT_USERAGENT=>'web:org.dazezhang.santa:v1.0 (https://dazezhang.com/santa/)',
        CURLOPT_HEADERFUNCTION=>static function ($c, string $line) use (&$fields): int {
            $pair = explode(':', $line, 2);
            if (count($pair)===2) $fields[strtolower(trim($pair[0]))] = trim($pair[1]);
            return strlen($line);
        },
        CURLOPT_WRITEFUNCTION=>static function ($c, string $chunk) use (&$body,$max): int {
            if (strlen($body)+strlen($chunk)>$max) return 0;
            $body .= $chunk;
            return strlen($chunk);
        }
    ]);
    if ($post!==null) {
        // Instagram's code exchange uses form-data. Passing the array to
        // cURL also lets it supply the matching multipart boundary.
        $bodyFields=match(true){
            $url==='https://api.instagram.com/oauth/access_token' => $post,
            in_array('Content-Type: application/json',$headers,true) => json_encode($post,JSON_THROW_ON_ERROR),
            default => form($post)
        };
        curl_setopt($h,CURLOPT_POSTFIELDS,$bodyFields);
    }
    valid(curl_exec($h)===true, 'network');
    return [curl_getinfo($h,CURLINFO_RESPONSE_CODE),$body,$fields];
}
function api(callable $send, string $url, ?array $post=null, array $headers=[]): array {
    [$status,$body] = $send($url,$post,$headers);
    valid($status>=200 && $status<300,'api');
    return jsonObject($body);
}
function allowed(string $url, array $domains): bool {
    if (strlen($url)>8192 || preg_match('/[\x00-\x20\x7f\\\\]/',$url)) return false;
    if (!preg_match('~\Ahttps://([a-z0-9.-]+)(?:/[^#]*)?\z~iD',$url,$m)) return false;
    $host = strtolower($m[1]);
    if (!filter_var($host,FILTER_VALIDATE_DOMAIN,FILTER_FLAG_HOSTNAME)) return false;
    foreach ($domains as $d) if ($host===$d || str_ends_with($host,'.'.$d)) return true;
    return false;
}
function inspectPhoto(string $bytes): void {
    $size = @getimagesizefromstring($bytes);
    valid($size && in_array($size[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG,IMAGETYPE_WEBP,IMAGETYPE_GIF],true),'invalid');
    valid(min($size[0],$size[1])>=200 && max($size[0],$size[1])<=8192 && $size[0]*$size[1]<=33554432,'size');
}
function photo(callable $send, array $urls, array $domains): string {
    $reason='missing';
    foreach (array_unique(array_filter($urls,'is_string')) as $url) {
        if ($url==='') continue;
        for ($i=0; $i<3; $i++) {
            if (!allowed($url,$domains)) break;
            if ($reason!=='size') $reason='network';
            try {
                [$status,$body,$headers] = $send($url,null,[],true);
                if (in_array($status,[301,302,303,307,308],true)) {
                    $url=$headers['location']??'';
                    continue;
                }
                if ($status!==200) break;
                inspectPhoto($body);
                return $body;
            } catch (\RuntimeException $e) {
                if ($e->getMessage()==='size') $reason='size';
                break;
            }
        }
    }
    throw new \RuntimeException($reason);
}
