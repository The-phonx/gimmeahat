<?php
declare(strict_types=1);
namespace Hat;
// RedNote requires its native getUserInfo button. Its Mini App opens the
// editor with a short-lived sealed photo reference, never an OAuth code.
const RED_API='https://miniapp.xiaohongshu.com/api/rmp/';
const RED_CDN=['xhscdn.com','xiaohongshu.com','xhsimg.com'];
function redApp(array $conf): ?array {
    $app=$conf['xhs']??[];
    if (($app['active']??false)!==true || !preg_match('/\A[a-zA-Z0-9_-]{5,100}\z/D',$app['id']??'')
        || !is_string($app['secret']??null) || strlen($app['secret'])<6) return null;
    return $app;
}
function redAppToken(callable $send,array $app,string $key): string {
    // This is the application token, never a user's login session.
    $file=fopen(PRIVATE_DIR.'xhs.cache','c+b');
    valid($file && flock($file,LOCK_EX),'config');
    try {
        $old=stream_get_contents($file,10000);
        $appHash=challenge($app['id']."\0".$app['secret']);
        if ($old) {
            try{
                $info=unseal($old,$key);
                if (($info['client']??'')===$appHash && ($info['exp']??0)>time()+90) return $info['token'];
            } catch(\Throwable $e) { /* expired local key */ }
        }
        $r=api($send,RED_API.'token',['appid'=>$app['id'],'secret'=>$app['secret']],['Content-Type: application/json']);
        $token=$r['data']['access_token']??'';
        valid(($r['success']??false)===true && $token!=='' && is_string($token),'token');
        $box=seal(['client'=>$appHash,'token'=>$token,'exp'=>time()+min(7200,(int)($r['data']['expire_in']??0))],$key);
        valid(ftruncate($file,0) && rewind($file) && fwrite($file,$box)===strlen($box),'config');
        return $token;
    } finally {fclose($file);}
}
function redTicket(callable $send,array $app,string $appToken,array $args,string $key): string {
    $code=$args['code']??'';
    valid(preg_match('/\A[\x21-\x7e]{4,1024}\z/D',$code)===1,'state');
    $r=api($send,RED_API.'session?'.form(['app_id'=>$app['id'],'access_token'=>$appToken,'code'=>$code]));
    $session=$r['data']['session_key']??'';
    valid(($r['success']??false)===true && !empty($r['data']['openid']) && is_string($session) && $session!=='','state');
    $raw=$args['rawData']??'';
    $signed=$raw!=='' || !empty($args['signature']);
    if ($signed) {
        valid($raw!=='' && hash_equals(sha1($raw.$session),$args['signature']??''),'state');
        $url=jsonObject($raw)['avatarUrl']??'';
    } else {
        // Some versions provide only userInfo. Label this as the photo
        // selected in the native UI, never as a verified profile.
        $url=$args['avatarUrl']??'';
    }
    $url=httpsPhoto($url);
    valid(allowed($url,RED_CDN) && strlen($url)<=1600,'missing');
    return seal(['type'=>'red-photo','app'=>challenge($app['id']),'signed'=>$signed,'url'=>$url,'time'=>time()],$key);
}
function redOpen(string $ticket,string $key,array $app): array {
    $data=unseal($ticket,$key);
    valid(($data['type']??'')==='red-photo' && ($data['app']??'')===challenge($app['id']) &&
        $data['time']<=time() && $data['time']>time()-60 && allowed($data['url'],RED_CDN),'state');
    return $data;
}
function redPhoto(callable $send,string $url): string {
    $large=preg_replace('~/(w|h)/[0-9]{1,3}(?=/|$|[?&])~','/$1/1024',$url);
    return photo($send,[$large,$url],RED_CDN);
}
