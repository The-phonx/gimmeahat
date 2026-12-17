<?php
declare(strict_types=1);
namespace Hat;
// Fixed endpoints, no configuration of remote URLs. Disabled applications are
// never handed a public client ID, visitor, authorization code or profile.
const APPS = [
    // [authorization endpoint, token endpoint, scope, PKCE]
    'telegram'=>['https://oauth.telegram.org/auth','https://oauth.telegram.org/token','openid profile',true],
    'tiktok'=>['https://www.tiktok.com/v2/auth/authorize/','https://open.tiktokapis.com/v2/oauth/token/','user.info.basic',false],
    'facebook'=>['https://www.facebook.com/v27.0/dialog/oauth','https://graph.facebook.com/v27.0/oauth/access_token','public_profile',false],
    'wechat'=>['https://open.weixin.qq.com/connect/oauth2/authorize','https://api.weixin.qq.com/sns/oauth2/access_token','snsapi_userinfo',false],
    'qq'=>['https://graph.qq.com/oauth2.0/authorize','https://graph.qq.com/oauth2.0/token','get_user_info',false],
    'douyin'=>['https://open.douyin.com/platform/oauth/connect/','https://open.douyin.com/oauth/access_token/','user_info',false],
];
function callback(string $p): string {
    // TikTok requires a static URI with no query string. The other providers
    // have distinct return addresses, checked against the protected flow.
    return match($p) {
        'tiktok'=>HOME.'index.html',
        default=>HOME.'?via='.$p
    };
}
function provider(string $p,array $config,bool $mini=false): ?array {
    $app=$config[$p]??null;
    if (!isset(APPS[$p]) || !is_array($app) || ($app['active']??false)!==true) return null;
    if ($mini) {
        if ($p==='telegram' && preg_match('/\A[1-9]\d{4,17}\z/D',$app['bot_id']??'')) return $app;
        return null;
    }
    if (!is_string($app['id']??null) || !preg_match('/\A[A-Za-z0-9._~-]{3,300}\z/D',$app['id'])
        || !is_string($app['secret']??null) || !preg_match('/\A[\x21-\x7e]{6,1024}\z/D',$app['secret'])) return null;
    return $app;
}
// App links contain only the public Mini App ID. Never share the original
// entry URL: the host may have supplied credentials or a signed profile.
function nativeLaunch(string $p,array $config): ?string {
    $app=provider($p,$config,true);
    if (!$app) return null;
    $name=$app['bot_name']??'';
    $mini=$app['mini_name']??'';
    if (!preg_match('/\A[A-Za-z][A-Za-z0-9_]{1,28}bot\z/iD',$name) ||
        ($mini!=='' && !preg_match('/\A[A-Za-z0-9_]{3,30}\z/D',$mini))) return null;
    return 'https://t.me/'.$name.($mini!==''?'/'.$mini:'').'?startapp';
}
function clientField(string $p): string {
    return match($p) {
        'wechat'=>'appid', 'tiktok','douyin'=>'client_key', default=>'client_id'
    };
}
function newFlow(string $p,string $id): array {
    return ['provider'=>$p,'app'=>challenge($id),'time'=>time(),'state'=>'ssa1'.$p.'z'.bin2hex(random_bytes(20)),
        'verifier'=>enc(random_bytes(48))];
}
function begin(callable $send,string $p,array $app,array &$ctx,bool $mobile): string {
    [$url,,$scope,$pkce]=APPS[$p];
    $redirect=callback($p);
    $params=[clientField($p)=>$app['id'],'response_type'=>'code','state'=>$ctx['state'],'redirect_uri'=>$redirect];
    if ($scope!=='') $params['scope']=$scope;
    if ($pkce) $params+=['code_challenge_method'=>'S256','code_challenge'=>challenge($ctx['verifier'])];
    if ($p==='telegram') $params['nonce']=$ctx['nonce']=enc(random_bytes(24));
    if ($p==='qq' && $mobile) $params['display']='mobile';
    return $url.'?'.form($params).($p==='wechat'?'#wechat_redirect':'');
}
function exchange(callable $send,string $p,array $app,array $ctx,string $code): array {
    [, $url, , $pkce]=APPS[$p];
    $payload=['grant_type'=>'authorization_code','code'=>$code,'redirect_uri'=>callback($p)];
    $headers=[];
    if ($p==='telegram') {
        $headers[]='Authorization: Basic '.base64_encode($app['id'].':'.$app['secret']);
    } else {
        $payload[clientField($p)]=$app['id'];
        $payload[$p==='wechat'?'secret':'client_secret']=$app['secret'];
    }
    if ($pkce) $payload['code_verifier']=$ctx['verifier'];
    if (in_array($p,['wechat','douyin'],true)) unset($payload['redirect_uri']);
    if ($p==='qq') $payload['fmt']='json';
    if ($p==='wechat' || $p==='qq') {
        $result=api($send,$url.'?'.form($payload));
    } else {
        $result=api($send,$url,$payload,$headers);
    }
    if ($p==='douyin') $result=$result['data']??[];
    if ($p==='telegram') {
        valid(is_string($result['id_token']??null),'token');
    } else {
        valid(is_string($result['access_token']??null) && preg_match('/\A[\x21-\x7e]{6,8192}\z/D',$result['access_token'])===1,'token');
    }
    return $result;
}
function httpsPhoto(string $url): string {
    return preg_replace('~^http://~i','https://',$url);
}
function linkedId(mixed $id): string {
    valid((is_string($id)||is_int($id)) && preg_match('/\A[A-Za-z0-9._~-]{1,256}\z/D',(string)$id)===1,'subject');
    return (string)$id;
}

// A token is used only with its own platform's fixed API. Do not mix a
// channel, a profile on a different service, or a public name with /me.
function profile(callable $send,string $p,array $app,array $ctx,array $token): string {
    $t=$token['access_token']??'';
    $auth=['Authorization: Bearer '.$t];
    switch ($p) {
        case 'telegram':
            return telegramLogin($send,$app,$ctx,$token['id_token']);
        case 'tiktok':
            $reply=api($send,'https://open.tiktokapis.com/v2/user/info/?fields=open_id,avatar_large_url,avatar_url',null,$auth);
            $user=$reply['data']['user']??[];
            valid(linkedId($user['open_id']??null)===linkedId($token['open_id']??null),'subject');
            return photo($send,[$user['avatar_large_url']??'',$user['avatar_url']??''],
                ['tiktokcdn.com','tiktokcdn-us.com','tiktokcdn-eu.com','tiktokv.com','tiktok.com','byteoversea.com']);
        case 'facebook':
            $user=api($send,'https://graph.facebook.com/v27.0/me?fields=id,picture.width(2048).height(2048)',null,$auth);
            linkedId($user['id']??null);
            $picture=$user['picture']['data']??[];
            valid(($picture['is_silhouette']??true)===false,'missing');
            return photo($send,[$picture['url']??''],['fbcdn.net','fbsbx.com','cdninstagram.com']);
        case 'wechat':
            valid(empty($token['is_snapshotuser']),'missing');
            $id=linkedId($token['openid']??null);
            $user=api($send,'https://api.weixin.qq.com/sns/userinfo?'.form(['access_token'=>$t,'openid'=>$id,'lang'=>'zh_CN']));
            valid(($user['openid']??'')===$id,'subject');
            $url=httpsPhoto($user['headimgurl']??'');
            return photo($send,[preg_replace('~/(?:46|64|96|132)$~','/0',$url),$url],['qlogo.cn','wx.qpic.cn']);
        case 'qq':
            $who=api($send,'https://graph.qq.com/oauth2.0/me?'.form(['access_token'=>$t,'fmt'=>'json']));
            valid((string)($who['client_id']??'')===$app['id'],'subject');
            $id=linkedId($who['openid']??null);
            $reply=api($send,'https://graph.qq.com/user/get_user_info?'.form([
                'access_token'=>$t,'oauth_consumer_key'=>$app['id'],'openid'=>$id,'format'=>'json'
            ]));
            valid(($reply['ret']??-1)===0);
            $url=httpsPhoto($reply['figureurl_qq_2']??$reply['figureurl_qq_1']??'');
            $urls=[$url];
            // Try only the current app and openid from QQ Connect. Accept a
            // larger rendition only if the CDN really supplies enough pixels.
            if (preg_match('~\Ahttps://[a-z0-9.-]+/qqapp/([0-9]+)/([A-Za-z0-9_-]+)/(?:100|40)\z~D',$url,$m)
                && $m[1]===$app['id'] && $m[2]===$id) array_unshift($urls,preg_replace('~/(?:100|40)$~','/640',$url));
            return photo($send,$urls,['qlogo.cn']);
        case 'douyin':
            $openid=linkedId($token['open_id']??null);
            $data=api($send,'https://open.douyin.com/oauth/userinfo/',['access_token'=>$t,'open_id'=>$openid])['data']??[];
            valid(($data['open_id']??'')===$openid && (string)($data['error_code']??0)==='0','subject');
            return photo($send,[$data['avatar']??''],['douyinpic.com','douyincdn.com','douyinstatic.com','byteimg.com','douyin.com','pstatp.com']);

    }
    throw new \RuntimeException('inactive');
}
