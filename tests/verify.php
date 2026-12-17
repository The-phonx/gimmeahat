<?php
declare(strict_types=1);
if (PHP_SAPI!=='cli') exit;
require __DIR__.'/../dist/web/discord.php';
function check(bool $value,string $what):void{
    if(!$value)throw new Exception($what);
}
function denied(callable $fn,string $reason):void{
    try{$fn();}catch(RuntimeException $e){check($e->getMessage()===$reason,'wrong rejection');return;}
    throw new Exception('missed rejection: '.$reason);
}
$app='123456789123456789';
[$flow,$url]=beginFlow($app,true);
parse_str(parse_url($url,PHP_URL_QUERY),$q);
[$flow2,$url2]=beginFlow($app,false);
parse_str(parse_url($url2,PHP_URL_QUERY),$q2);
check($flow2!==$flow && $q['state']!==$q2['state'],'nonce');
check($q['scope']==='identify' && $q['response_type']==='code' && !isset($q['prompt']) && $q2['prompt']==='none','scope');
check($q['redirect_uri']==='https://dazezhang.com/santa/' && $q['client_id']===$app,'redirect');
$v=verifierFor($flow,$q['state'],'https://discord.com');
check($q['code_challenge_method']==='S256' && b64url(hash('sha256',$v,true))===$q['code_challenge'] && !str_contains($url,$v),'PKCE');
denied(fn()=>verifierFor($flow,$q2['state'],''),'state');
denied(fn()=>verifierFor($flow,$q['state'],'https://example.org'),'state');
$old=(time()-701).'.'.$v;
denied(fn()=>verifierFor($old,csrfState($old),''),'state');
$avatar='a_'.str_repeat('f',32);
$scope='identify';
$calls=[];
$mock=function($url,$form=null,$bearer=null,$picture=false)use(&$calls,&$avatar,&$scope,$v,$app){
    $calls[]=$url;
    if($url==='https://discord.com/api/oauth2/token'){
        check($form===['grant_type'=>'authorization_code','client_id'=>$app,'code'=>'mock-code','redirect_uri'=>CALLBACK,'code_verifier'=>$v]&&$bearer===null,'code exchange');
        return json_encode(['token_type'=>'Bearer','access_token'=>'mock-token','scope'=>$scope]);
    }
    if($url==='https://discord.com/api/v10/users/@me'){
        check($bearer==='mock-token' && !$picture && $form===null,'current identity');
        return json_encode(['id'=>'987654321987654321','avatar'=>$avatar]);
    }
    check($url==='https://cdn.discordapp.com/avatars/987654321987654321/'.$avatar.'.png?size=4096'&&$form===null&&$bearer===null&&$picture,'CDN');
    return 'unmodified-png';
};
check(discordAvatar($app,'mock-code',$v,$mock)==='unmodified-png' && count($calls)===3,'read');
$sizes=[];
$retry=function($url,$form=null,$bearer=null,$picture=false)use($mock,&$sizes){
    if(!$picture)return $mock($url,$form,$bearer,$picture);
    check($bearer===null && $form===null,'token not sent to CDN');
    $sizes[]=$url;
    if(count($sizes)===1)throw new RuntimeException('discord');
    return 'fallback';
};
check(discordAvatar($app,'mock-code',$v,$retry)==='fallback' && count($calls)===5
    && $sizes===[$calls[2],str_replace('size=4096','size=2048',$calls[2])],'CDN retry');
$avatar=null;
check(discordAvatar($app,'mock-code',$v,$mock)===null && count($calls)===7,'no photo');
$avatar='../other';
denied(fn()=>discordAvatar($app,'mock-code',$v,$mock),'avatar');
$scope='email';
denied(fn()=>discordAvatar($app,'mock-code',$v,$mock),'scope');
echo "PASS: PKCE, consent, callback, state, expiry, issuer, identify, current account, CDN, missing and invalid avatar, invalid scope (mock HTTP)\n";
