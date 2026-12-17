<?php
declare(strict_types=1);
namespace Hat;
require_once __DIR__.'/network.php';
require_once __DIR__.'/telegram.php';
require_once __DIR__.'/providers.php';
require_once __DIR__.'/rednote.php';
const TTL=600;

function reply(int $status,array $data=[]): never {
    http_response_code($status);
    if ($status!==204) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode($data,JSON_UNESCAPED_SLASHES);
    }
    exit;
}
function outputImage(string $data): never {
    inspectPhoto($data);
    header('Content-Type: '.getimagesizefromstring($data)['mime']);
    header('Content-Length: '.strlen($data));
    echo $data;
    exit;
}
function configuration(): array {
    $json=@file_get_contents(PRIVATE_DIR.'providers.json');
    return $json===false?[]:jsonObject($json);
}
function flowKey(): string {
    // A local cookie seal, independent of all provider credentials.
    $key=@file_get_contents(PRIVATE_DIR.'flow.key');
    valid(is_string($key) && strlen($key)===SODIUM_CRYPTO_SECRETBOX_KEYBYTES,'config');
    return $key;
}
function throttle(string $key): void {
    $slot=unpack('n',hash_hmac('sha256',$_SERVER['REMOTE_ADDR']??'', $key,true))[1];
    $fp=@fopen(PRIVATE_DIR.'flow.counters','c+b');
    valid($fp && flock($fp,LOCK_EX) && fseek($fp,$slot*8)===0,'config');
    $bytes=fread($fp,8);
    [$at,$count]=strlen($bytes)===8?array_values(unpack('N2',$bytes)):[0,0];
    if ($at>time() || time()-$at>=60) { $at=time(); $count=0; }
    if ($count>=30) { fclose($fp); header('Retry-After: 60'); reply(429); }
    valid(fseek($fp,$slot*8)===0 && fwrite($fp,pack('N2',$at,$count+1))===8,'config');
    fclose($fp);
}
function seal(array $ctx,string $key): string {
    $iv=random_bytes(SODIUM_CRYPTO_SECRETBOX_NONCEBYTES);
    $box=enc($iv.sodium_crypto_secretbox(json_encode($ctx,JSON_THROW_ON_ERROR),$iv,$key));
    valid(strlen($box)<3500,'config');
    return $box;
}
function unseal(string $box,string $key): array {
    $raw=dec($box);
    $n=SODIUM_CRYPTO_SECRETBOX_NONCEBYTES;
    valid(strlen($raw)>$n+SODIUM_CRYPTO_SECRETBOX_MACBYTES,'state');
    $text=sodium_crypto_secretbox_open(substr($raw,$n),substr($raw,0,$n),$key);
    valid(is_string($text),'state');
    return jsonObject($text);
}
function restore(string $box,string $key,string $p,string $id,string $state): array {
    $ctx=unseal($box,$key);
    valid($ctx['provider']===$p && hash_equals(challenge($id),$ctx['app']) && hash_equals($ctx['state'],$state)
        && $ctx['time']<=time() && $ctx['time']>time()-TTL,'state');
    return $ctx;
}
function remember(string $name,string $box): void {
    setcookie($name,$box,['expires'=>$box===''?1:time()+TTL,'secure'=>true,'path'=>'/','httponly'=>true,'samesite'=>'Lax']);
}
function finish(callable $send,string $p,array $app,array $ctx,array $args): string {
    $code=$args['code']??'';
    valid(preg_match('/\A[\x21-\x7e]{4,4096}\z/D',$code)===1,'code');
    $iss=$args['iss']??'';
    // Reject mixed-up issuers and responses that did not return to this
    // platform's registered callback. Never accept an endpoint from the UI.
    $issuer=match($p) {
        'telegram'=>TG,
        default=>'https://'.parse_url(APPS[$p][0],PHP_URL_HOST)
    };
    valid($iss==='' || $iss===$issuer,'state');
    $token=exchange($send,$p,$app,$ctx,$code);
    return profile($send,$p,$app,$ctx,$token);
}
function run(): never {
    ini_set('display_errors','0');
    ini_set('zend.exception_ignore_args','1');
    header('Cache-Control: private, no-store, max-age=0');
    header('Cross-Origin-Resource-Policy: same-origin');
    header('Referrer-Policy: no-referrer');
    header('X-Content-Type-Options: nosniff');
    if (($_SERVER['REQUEST_METHOD']??'')!=='POST') {header('Allow: POST');reply(405);}
    if (($_SERVER['HTTP_ORIGIN']??'')!==ORIGIN || ($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin')!=='same-origin'
        || ($_SERVER['HTTP_X_SANTA_AVATAR']??'')!=='social') reply(403);
    if (($_SERVER['QUERY_STRING']??'')!=='' || ($_SERVER['CONTENT_TYPE']??'')!=='application/json'
        || (int)($_SERVER['CONTENT_LENGTH']??0)>16384) reply(400);
    $input=file_get_contents('php://input',false,null,0,16385);
    $args=json_decode($input,true,4);
    if (strlen($input)>16384 || !is_array($args) || array_diff_key($args,array_flip(['provider','action','code','state','iss','initData','via']))) reply(400);
    foreach ($args as $value) if (!is_string($value)) reply(400);
    $p=$args['provider']??''; $action=$args['action']??'';
    if (!in_array($action,['begin','finish','cancel','mini'],true) || !preg_match('/\A[a-z]{1,15}\z/D',$p)) reply(400);
    try {
        if (!isset(APPS[$p]) && $p!=='xhs') reply(204);
        $config=configuration();
        if ($action==='begin' && ($launch=nativeLaunch($p,$config))) reply(200,['native'=>$launch]);
        if ($p==='xhs' && $action==='mini') {
            $app=redApp($config);
            if (!$app) reply(204);
            $key=flowKey();
            throttle($key);
            $ticket=redOpen($args['initData']??'',$key,$app);
            header('X-Hat-Source: '.($ticket['signed']?'verified':'selection'));
            outputImage(redPhoto(__NAMESPACE__.'\\request',$ticket['url']));
        }
        $app=provider($p,$config,$action==='mini');
        if (!$app) reply(204);
        $key=flowKey();
        $send=__NAMESPACE__.'\\request';
        if ($action==='mini') {
            throttle($key);
            if ($launch=nativeLaunch($p,$config)) header('X-Hat-Launch: '.$launch);
            $url=tgMini($args['initData']??'',$app['bot_id']);
            outputImage(photo($send,[$url],TG_DOMAINS));
        }
        $cookie='__Host-Hat-'.$p;
        if ($action==='begin') {
            throttle($key);
            $mobile=(bool)preg_match('~Android|iPhone|iPad|Mobile~i',$_SERVER['HTTP_USER_AGENT']??'');
            $ctx=newFlow($p,$app['id']);
            $url=begin($send,$p,$app,$ctx,$mobile);
            remember($cookie,seal($ctx,$key));
            reply(200,['url'=>$url]);
        }
        $ctx=restore($_COOKIE[$cookie]??'',$key,$p,$app['id'],$args['state']??'');
        valid(($args['via']??'')===callback($p),'state');
        remember($cookie,'');
        if ($action==='cancel') reply(204);
        outputImage(finish($send,$p,$app,$ctx,$args));
    } catch (\Throwable $e) {
        reply(match($e->getMessage()) {
            'missing'=>404,'size'=>422,'state','code'=>403,'config'=>503,default=>502
        });
    }
}
if (PHP_SAPI!=='cli' && !defined('HAT_MINI_ENTRY')) run();
