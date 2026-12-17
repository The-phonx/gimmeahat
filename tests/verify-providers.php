<?php
declare(strict_types=1);
namespace Hat;
if(PHP_SAPI!=='cli') exit;
require __DIR__.'/../dist/web/social.php';
error_reporting(E_ALL);
set_error_handler(static function($level,$message,$file,$line){if(error_reporting()&$level)throw new \ErrorException($message,0,$level,$file,$line);});
$count=0;
function test(bool $ok,string $message): void {
    global $count;
    if (!$ok) throw new \Exception($message);
    $count++;
}
function denied(callable $fn,string $why): void {
    try{$fn();}catch(\RuntimeException $e){test($e->getMessage()===$why,'wrong reason '.$e->getMessage().' should be '.$why);return;}
    throw new \Exception('did not reject '.$why);
}
$sealkey=random_bytes(32);
$img=(string)file_get_contents(__DIR__.'/../dist/web/preview.png');
inspectPhoto($img);
$mock='test-access-token';
$secret='test-secret';
$app=['active'=>true,'id'=>'1234567890','secret'=>$secret];
$kid='qa-key'; $pair=sodium_crypto_sign_keypair();
$public=sodium_crypto_sign_publickey($pair);
$private=sodium_crypto_sign_secretkey($pair);
function jwt(array $payload): string {
    global $private,$kid;
    $b=enc(json_encode(['alg'=>'EdDSA','kid'=>$kid])).'.'.enc(json_encode($payload));
    return $b.'.'.enc(sodium_crypto_sign_detached($b,$private));
}
$token=['access_token'=>$mock,'openid'=>'open1','uid'=>'123456','open_id'=>'open1'];
$profileCases=[
    'wechat'=>['openid'=>'open1','headimgurl'=>'http://thirdwx.qlogo.cn/mmopen/item/132'],
    'qq'=>['ret'=>0,'figureurl_qq_2'=>'http://q.qlogo.cn/qqapp/1234567890/open1/100'],
    'weibo'=>['idstr'=>'123456','avatar_hd'=>'https://tvax1.sinaimg.cn/large/avatar.jpg'],
    'douyin'=>['data'=>['open_id'=>'open1','error_code'=>'0','avatar'=>'https://p3.douyinpic.com/large.jpg']],
    'bilibili'=>['code'=>0,'data'=>['openid'=>'open1','face'=>'http://i0.hdslb.com/bfs/face/p.jpg']],
    'x'=>['data'=>['id'=>'8765','profile_image_url'=>'https://pbs.twimg.com/profile_images/42/pic_normal.jpg']],
    'github'=>['id'=>21,'avatar_url'=>'https://avatars.githubusercontent.com/u/21?v=4'],
    'youtube'=>['items'=>[['snippet'=>['thumbnails'=>[
        'low'=>['width'=>88,'url'=>'https://yt3.ggpht.com/low'],
        'high'=>['width'=>800,'url'=>'https://yt3.ggpht.com/high']]]]]],
    'telegram'=>['keys'=>[['kty'=>'OKP','crv'=>'Ed25519','alg'=>'EdDSA','kid'=>$kid,'x'=>enc($public)]]],
    'line'=>['userId'=>'U90','pictureUrl'=>'https://profile.line-scdn.net/line'],
    'reddit'=>['id'=>'rd45','icon_img'=>'https://styles.redditmedia.com/avatar.jpg?a=1&amp;b=2'],
    'instagram'=>['id'=>'5421','profile_picture_url'=>'https://instagram.abc.cdninstagram.com/avatar.jpg'],
    'facebook'=>['id'=>'555','picture'=>['data'=>['is_silhouette'=>false,'url'=>'https://pic.fbcdn.net/large.png']]],
    'threads'=>['id'=>'555','threads_profile_picture_url'=>'https://pic.fbcdn.net/avatar.png'],
    'tiktok'=>['data'=>['user'=>['open_id'=>'open1','avatar_large_url'=>'https://p1.tiktokcdn-us.com/l.jpg','avatar_url'=>'https://p1.tiktokcdn-us.com/s.jpg']]]
];
$ends=['wechat'=>'/0','qq'=>'/640','tiktok'=>'/l.jpg','github'=>'&s=1024','youtube'=>'/high','x'=>'/pic.jpg','reddit'=>'?a=1&b=2'];
foreach (['line', 'bluesky', 'github', 'youtube', 'reddit', 'x', 'instagram', 'threads', 'weibo', 'bilibili', 'whatsapp'] as $removed) test(!provider($removed,[$removed=>$app]) && !provider($removed,[$removed=>$app],true),'retired '.$removed);
denied(fn()=>profile('strlen','wechat',$app,[],['is_snapshotuser'=>1]),'missing');
foreach (APPS as $p=>[$authorize,$tokenUrl,$scope,$pkce]) {
    test(!provider($p,[]) && !provider($p,[$p=>['active'=>false]+$app]),$p.' gated');
    test(provider($p,[$p=>$app])===$app,$p.' configured');
    $ctx=newFlow($p,$app['id']);
    $start=begin('strlen',$p,$app,$ctx,false);
    parse_str(parse_url($start,PHP_URL_QUERY),$args);
    test(str_starts_with($start,$authorize.'?') && !str_contains($start,$secret) && !str_contains($start,$ctx['verifier']),$p.' authorization');
    test(($args['scope']??'')===$scope && $args['state']===$ctx['state'] && ($args['gourl']??$args['redirect_uri'])===callback($p),$p.' attributes');
    test($pkce?($args['code_challenge']===challenge($ctx['verifier'])):!isset($args['code_challenge']),$p.' PKCE');
    $box=seal($ctx,$sealkey);
    test(restore($box,$sealkey,$p,$app['id'],$ctx['state'])===$ctx,$p.' state');
    denied(fn()=>restore($box,$sealkey,'other',$app['id'],$ctx['state']),'state');
    denied(fn()=>restore($box,$sealkey,$p,'other',$ctx['state']),'state');
    denied(fn()=>restore($box,$sealkey,$p,$app['id'],'altered'),'state');
    denied(fn()=>restore(seal(['time'=>time()-601]+$ctx,$sealkey),$sealkey,$p,$app['id'],$ctx['state']),'state');
    denied(fn()=>restore(($box[0]==='B'?'C':'B').substr($box,1),$sealkey,$p,$app['id'],$ctx['state']),'state');
    $stage=0;
    $send=static function($url,$post=null,$headers=[],$image=false)use(&$stage,$app,$ctx,$p,$token,$tokenUrl,$pkce,$profileCases,$ends,$img,$secret,$mock) {
        if ($stage++===0) {
            test(strtok($url,'?')===$tokenUrl,$p.' token endpoint');
            parse_str(parse_url($url,PHP_URL_QUERY)??'',$q);
            $input=$q+($post??[]);
            test($input['code']==='some-auth-code' && $input['grant_type']==='authorization_code',$p.' exchange');
            if ($pkce) test($input['code_verifier']===$ctx['verifier'],$p.' verifier sent');
            $reply=$token;
            if ($p==='douyin') $reply=['code'=>0,'data'=>$token];
            if ($p==='telegram') $reply=['id_token'=>jwt(['iss'=>TG,'aud'=>$app['id'],'sub'=>'123','nonce'=>$ctx['nonce'],'iat'=>time(),'exp'=>time()+30,'picture'=>'https://cdn4.telesco.pe/file/abc.jpg'])];
            return [200,json_encode($reply),[]];
        }
        if ($image) {
            test($headers===[]&&$post===null&&!str_contains($url,$mock)&&!str_contains($url,$secret),$p.' private CDN');
            if(isset($ends[$p])) test(str_ends_with($url,$ends[$p]),$p.' large photo');
            return [200,$img,[]];
        }
        if ($p==='qq'&&str_contains($url,'oauth2.0/me?'))return [200,json_encode(['client_id'=>$app['id'],'openid'=>'open1']),[]];
        return [200,json_encode($profileCases[$p]),[]];
    };
    denied(fn()=>finish($send,$p,$app,$ctx,['iss'=>'https://wrong.invalid','code'=>'valid']),'state');
    test(finish($send,$p,$app,$ctx,['code'=>'some-auth-code'])===$img,$p.' unchanged bytes');
    echo $p," ok\n";
}

$tgData=['auth_date'=>(string)time(),'query_id'=>'fake','user'=>json_encode(['id'=>'1234567','photo_url'=>'https://t.me/i/userpic/320/abc.jpg'])];
$signed="123456:WebAppData\n".implode("\n",array_map(fn($name)=>$name.'='.$tgData[$name],array_keys($tgData)));
$raw=form(['hash'=>'x','signature'=>enc(sodium_crypto_sign_detached($signed,$private))]+$tgData);
test(tgMini($raw,'123456',bin2hex($public))==='https://t.me/i/userpic/320/abc.jpg','mini');
denied(fn()=>tgMini($raw,'123457',bin2hex($public)),'state');
denied(fn()=>tgMini($raw,'123456'),'state');
denied(fn()=>tgMini($raw.'&user=x','123456',bin2hex($public)),'state');
denied(fn()=>tgMini(str_replace('fake','fake2',$raw),'123456',bin2hex($public)),'state');
foreach(['http://pbs.twimg.com/x','https://pbs.twimg.com.example.org/x','https://pbs.twimg.com@untrusted.invalid/a','https://pbs.twimg.com:8022/','https://127.0.0.1/x','https://pbs.twimg.com\@untrusted.invalid/x','https://pbs.twimg.com/%1#abc'] as $url) {
    test(!allowed($url,['pbs.twimg.com']),'address filtering');
}
$hops=0;
$redirect=static function() use(&$hops){$hops++;return [302,'',['location'=>'https://untrusted.invalid/']];};
try {photo($redirect,['https://pbs.twimg.com/source'],['pbs.twimg.com']);}catch(\RuntimeException $e){}
test($hops===1,'redirect guard');
denied(fn()=>inspectPhoto('bad image'),'invalid');
$tiny=base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+EnWEAAAAASUVORK5CYII=');
denied(fn()=>inspectPhoto($tiny),'size');
denied(fn()=>profile(fn()=>[200,'{"id":"555","picture":{"data":{"is_silhouette":true}}}',[]],'facebook',$app,[],$token),'missing');
denied(fn()=>profile(fn()=>[200,'{"data":{"user":{"open_id":"another"}}}',[]],'tiktok',$app,[],$token),'subject');
$session=fn()=>[200,json_encode(['success'=>true,'data'=>['openid'=>'visitor','session_key'=>'session123']]),[]];
$redJson=json_encode(['avatarUrl'=>'https://sns-avatar-qc.xhscdn.com/test/w/100/h/100']);
$redArgs=['code'=>'test-code','rawData'=>$redJson,'signature'=>sha1($redJson.'session123')];
$red=redTicket($session,$app,'application',$redArgs,$sealkey);
$ticket=redOpen($red,$sealkey,$app);
test($ticket['signed']===true && !str_contains($red,'test-code'),'rednote signed');
denied(fn()=>redTicket($session,$app,'application',['signature'=>'forged']+$redArgs,$sealkey),'state');
denied(fn()=>redTicket($session,$app,'application',['code'=>'test-code','avatarUrl'=>'https://untrusted.invalid/x'],$sealkey),'missing');
denied(fn()=>redOpen($red,$sealkey,['id'=>'other']),'state');
denied(fn()=>redOpen(seal(['time'=>time()-61]+$ticket,$sealkey),$sealkey,$app),'state');
$unsigned=redTicket($session,$app,'application',['code'=>'test-code','avatarUrl'=>$ticket['url']],$sealkey);
test(!redOpen($unsigned,$sealkey,$app)['signed'],'rednote selection labelled separately');
test(redPhoto(function($url)use($img){test(str_ends_with($url,'/w/1024/h/1024'),'rednote large');return [200,$img,[]];},$ticket['url'])===$img,'rednote picture');
$bot=['active'=>true,'bot_id'=>'135790','bot_name'=>'GimmeTestBot','mini_name'=>'Santa'];
test(!nativeLaunch('telegram',['telegram'=>['bot_name'=>'OtherBot?next=1']+$bot]),'invalid bot name');
test(!nativeLaunch('telegram',['telegram'=>['mini_name'=>'../../']+$bot]),'invalid app name');
test(!nativeLaunch('telegram',['telegram'=>['active'=>false]+$bot]),'disabled bot');
test(nativeLaunch('telegram',['telegram'=>$bot])==='https://t.me/GimmeTestBot/Santa?startapp','telegram named mini app');
test(nativeLaunch('telegram',['telegram'=>['mini_name'=>'']+$bot])==='https://t.me/GimmeTestBot?startapp','telegram main app');
echo 'Checks passed: ',$count,PHP_EOL;
