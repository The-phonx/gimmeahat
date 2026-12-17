<?php
declare(strict_types=1);
// Discord OAuth2. This endpoint uses PKCE and never sends a token or a
// Discord profile to the editor. Only the current user's image is returned.
const STUDIO_ORIGIN='https://dazezhang.com';
const CALLBACK=STUDIO_ORIGIN.'/santa/';
const FLOW_COOKIE='__Host-SantaDiscord';
const FLOW_LIFETIME=600;
const APP_FILE='/var/lib/santa-studio/discord-client-id';

function b64url(string $bytes): string {
    return rtrim(strtr(base64_encode($bytes),'+/','-_'),'=');
}
function emitResult(int $status,array $data=[]): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    if ($status!==204) echo json_encode($data,JSON_UNESCAPED_SLASHES);
    exit;
}
function flowCookie(string $value,int $expires): void {
    setcookie(FLOW_COOKIE,$value,[
        'expires'=>$expires,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax'
    ]);
}
function csrfState(string $flow): string {
    return 'sdc-'.b64url(hash('sha256',"santa-discord-state\0".$flow,true));
}
function beginFlow(string $app,bool $consent): array {
    $verifier=b64url(random_bytes(48));
    $flow=time().'.'.$verifier;
    $args=[
        'response_type'=>'code','client_id'=>$app,'scope'=>'identify',
        'redirect_uri'=>CALLBACK,'state'=>csrfState($flow),
        'code_challenge_method'=>'S256','code_challenge'=>b64url(hash('sha256',$verifier,true))
    ];
    if (!$consent) $args['prompt']='none';
    return [$flow,'https://discord.com/oauth2/authorize?'.http_build_query($args,'','&',PHP_QUERY_RFC3986)];
}
function verifierFor(string $flow,string $state,string $issuer): string {
    if (!preg_match('/\A(\d{10})\.([a-zA-Z0-9_-]{64})\z/D',$flow,$m)
        || (int)$m[1]>time() || time()-(int)$m[1]>FLOW_LIFETIME
        || ($issuer!=='' && $issuer!=='https://discord.com')
        || !hash_equals(csrfState($flow),$state)) throw new RuntimeException('state');
    return $m[2];
}
function discordRequest(string $url,?array $form=null,?string $bearer=null,bool $picture=false): string {
    $handle=curl_init($url);
    $buffer='';
    $limit=$picture?12000000:128000;
    $headers=['Accept: '.($picture?'image/png, image/jpeg, image/webp':'application/json')];
    if ($bearer!==null) $headers[]='Authorization: Bearer '.$bearer;
    curl_setopt_array($handle,[
        CURLOPT_FOLLOWLOCATION=>false,CURLOPT_PROTOCOLS=>CURLPROTO_HTTPS,
        CURLOPT_HTTPHEADER=>$headers,CURLOPT_USERAGENT=>'DiscordBot (https://dazezhang.com/santa/, 1.0)',
        CURLOPT_SSL_VERIFYPEER=>true,CURLOPT_SSL_VERIFYHOST=>2,
        CURLOPT_CONNECTTIMEOUT_MS=>2500,CURLOPT_TIMEOUT_MS=>5500,
        CURLOPT_WRITEFUNCTION=>static function($c,string $chunk) use (&$buffer,$limit): int {
            if(strlen($buffer)+strlen($chunk)>$limit)return 0;
            $buffer.=$chunk;return strlen($chunk);
        }
    ]);
    if($form!==null)curl_setopt($handle,CURLOPT_POSTFIELDS,http_build_query($form,'','&',PHP_QUERY_RFC3986));
    $ok=curl_exec($handle);
    $status=curl_getinfo($handle,CURLINFO_RESPONSE_CODE);
    curl_close($handle);
    if(!$ok||$status!==200)throw new RuntimeException('discord');
    return $buffer;
}
function discordAvatar(string $app,string $code,string $verifier,callable $request): ?string {
    $token=json_decode($request('https://discord.com/api/oauth2/token',[
        'grant_type'=>'authorization_code','client_id'=>$app,'code'=>$code,
        'redirect_uri'=>CALLBACK,'code_verifier'=>$verifier
    ]),true,8,JSON_THROW_ON_ERROR);
    if(strtolower($token['token_type']??'')!=='bearer'||!in_array('identify',explode(' ',$token['scope']??''),true)
       ||!preg_match('/\A[\x21-\x7e]{8,2048}\z/D',$token['access_token']??''))throw new RuntimeException('scope');
    $profile=json_decode($request('https://discord.com/api/v10/users/@me',null,$token['access_token']),true,32,JSON_THROW_ON_ERROR);
    unset($token);
    $id=$profile['id']??'';
    $avatar=$profile['avatar']??null;
    if(!is_string($id)||!preg_match('/\A[1-9]\d{14,20}\z/D',$id))throw new RuntimeException('user');
    if($avatar===null)return null;
    if(!is_string($avatar)||!preg_match('/\A(?:a_)?[a-f0-9]{32}\z/D',$avatar))throw new RuntimeException('avatar');
    $cdn='https://cdn.discordapp.com/avatars/'.$id.'/'.$avatar.'.png?size=';
    try{return $request($cdn.'4096',null,null,true);}
    catch(RuntimeException $e){
        // A large PNG may hit the download/time limit. Keep the same account
        // and avatar hash, and only retry the image request.
        return $request($cdn.'2048',null,null,true);
    }
}
function runDiscord(): never {
    ini_set('display_errors','0');
    header('Cache-Control: private, no-store, max-age=0');
    header('Cross-Origin-Resource-Policy: same-origin');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
    if(($_SERVER['REQUEST_METHOD']??'')!=='POST') {header('Allow: POST');emitResult(405);}
    if(($_SERVER['HTTP_ORIGIN']??'')!==STUDIO_ORIGIN||($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin')!=='same-origin'
        ||($_SERVER['HTTP_X_SANTA_AVATAR']??'')!=='discord')emitResult(403);
    if(($_SERVER['QUERY_STRING']??'')!==''||(int)($_SERVER['CONTENT_LENGTH']??0)>2048
        ||($_SERVER['CONTENT_TYPE']??'')!=='application/json')emitResult(400);
    $args=json_decode(file_get_contents('php://input',false,null,0,2049),true,4);
    if(!is_array($args)||!in_array($args['action']??'',['begin','finish','cancel'],true))emitResult(400);
    foreach($args as $value)if(!is_string($value))emitResult(400);
    $app=trim((string)@file_get_contents(APP_FILE));
    if(!preg_match('/\A[1-9]\d{14,20}\z/D',$app))emitResult(204);
    if($args['action']==='begin'){
        [$flow,$url]=beginFlow($app,($_COOKIE['__Host-SantaApproved']??'')!=='yes');
        flowCookie($flow,time()+FLOW_LIFETIME);
        emitResult(200,['url'=>$url]);
    }
    $flow=$_COOKIE[FLOW_COOKIE]??'';
    try{$verifier=verifierFor($flow,$args['state']??'',$args['iss']??'');}
    catch(Throwable $e){emitResult(403);}
    flowCookie('',1);
    if($args['action']==='cancel'){
        setcookie('__Host-SantaApproved','',['expires'=>1,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
        emitResult(204);
    }
    $code=$args['code']??'';
    if(!preg_match('/\A[A-Za-z0-9._~-]{6,512}\z/D',$code))emitResult(400);
    try{
        $data=discordAvatar($app,$code,$verifier,'discordRequest');
        if($data===null)emitResult(404);
        $info=@getimagesizefromstring($data);
        if(!$info||min($info[0],$info[1])<200||max($info[0],$info[1])>4096
            ||!in_array($info[2],[IMAGETYPE_PNG,IMAGETYPE_JPEG,IMAGETYPE_WEBP],true))emitResult(422);
        // This marker remembers consent only. Always resolve the current account at Discord.
        setcookie('__Host-SantaApproved','yes',['expires'=>time()+30*86400,'path'=>'/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
        header('Content-Type: '.$info['mime']);header('Content-Length: '.strlen($data));
        echo $data;exit;
    }catch(Throwable $e){emitResult(502);}
}
if(PHP_SAPI!=='cli')runDiscord();
