<?php
declare(strict_types=1);
namespace Hat;
define('HAT_MINI_ENTRY',true);
require_once __DIR__.'/social.php';
function miniLaunch(): never {
    ini_set('display_errors','0');
    ini_set('zend.exception_ignore_args','1');
    header('Cache-Control: private, no-store');
    header('X-Content-Type-Options: nosniff');
    if (($_SERVER['REQUEST_METHOD']??'')!=='POST') {header('Allow: POST');reply(405);}
    if (($_SERVER['QUERY_STRING']??'')!=='' || ($_SERVER['HTTP_X_SANTA_AVATAR']??'')!=='xhs'
        || strtolower(trim(explode(';',$_SERVER['CONTENT_TYPE']??'')[0]))!=='application/json') reply(403);
    $input=file_get_contents('php://input',false,null,0,8193);
    $args=json_decode($input,true,4);
    if (strlen($input)>8192 || !is_array($args) || empty($args['code']) ||
        array_diff_key($args,array_flip(['code','avatarUrl','rawData','signature']))) reply(400);
    foreach ($args as $arg) if (!is_string($arg)) reply(400);
    try {
        $app=redApp(configuration());
        if (!$app) reply(204);
        $key=flowKey(); throttle($key);
        $call=__NAMESPACE__.'\\request';
        $ticket=redTicket($call,$app,redAppToken($call,$app,$key),$args,$key);
        reply(200,['ticket'=>$ticket]);
    } catch(\Throwable $e) {reply(match($e->getMessage()){'missing'=>404,'state'=>403,default=>502});}
}
if (PHP_SAPI!=='cli') miniLaunch();
