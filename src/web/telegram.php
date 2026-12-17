<?php
declare(strict_types=1);
namespace Hat;
const TG='https://oauth.telegram.org';
const TG_SIGNING_KEY='e7bf03a2fa4602af4580703d88dda5bb59f32ed8b02a56c187fe7d34caed242d';
const TG_DOMAINS=['t.me','telegram.org','telesco.pe','telegram-cdn.org'];
function dec(string $data): string {
    valid((bool)preg_match('/\A[-_a-zA-Z0-9]+={0,2}\z/D',$data),'state');
    $decoded=base64_decode(strtr($data,'-_','+/'),true);
    valid($decoded!==false,'state');
    return $decoded;
}
// Mini Apps: signed initData, bound to the configured bot and production key.
// No bot token is requested. Discard all other fields after verification.
function tgMini(string $raw,string $bot,string $publicKey=TG_SIGNING_KEY): string {
    $args=[];
    foreach(explode('&',$raw) as $pair) {
        $kv=explode('=',$pair,2);
        valid(count($kv)===2,'state');
        $name=urldecode($kv[0]); $value=urldecode($kv[1]);
        valid(preg_match('/\A[a-z_0-9]+\z/D',$name)===1 && !isset($args[$name]) && !strpbrk($value,"\r\n"),'state');
        $args[$name]=$value;
    }
    $signature=dec($args['signature']??'');
    valid(strlen($signature)===64 && ctype_digit($args['auth_date']??''),'state');
    $age=time()-(int)$args['auth_date'];
    valid($age>=-30 && $age<300,'state');
    unset($args['hash'],$args['signature']);
    ksort($args,SORT_STRING);
    $pairs=[];
    foreach($args as $key=>$val) $pairs[]=$key.'='.$val;
    $signed=$bot.":WebAppData\n".implode("\n",$pairs);
    valid(sodium_crypto_sign_verify_detached($signature,$signed,hex2bin($publicKey)),'state');
    $user=jsonObject($args['user']??'');
    linkedId($user['id']??null);
    return $user['photo_url']??'';
}
// Construct SubjectPublicKeyInfo from Telegram's fixed HTTPS JWKS.
// OpenSSL and libsodium perform all signature verification.
function asn(string $type,string $bytes): string {
    $n=strlen($bytes);
    valid($n<65536);
    $length=$n<128 ? chr($n) : ($n<256?"\x81".chr($n):"\x82".pack('n',$n));
    return $type.$length.$bytes;
}
function integerBytes(string $x): string {
    $x=ltrim($x,"\x00");
    if ($x==='' || ord($x[0])>=128) $x="\x00".$x;
    return asn("\x02",$x);
}
function tgCheck(array $jwk,string $alg,string $input,string $sig): bool {
    if (($jwk['alg']??'')!==$alg || ($jwk['use']??'sig')!=='sig') return false;
    $type=$jwk['kty']??'';
    if ($alg==='EdDSA' && $type==='OKP' && ($jwk['crv']??'')==='Ed25519') {
        $key=dec($jwk['x']);
        return strlen($sig)===64 && strlen($key)===32 && sodium_crypto_sign_verify_detached($sig,$input,$key);
    }
    if ($alg==='RS256' && $type==='RSA') {
        $n=dec($jwk['n']);
        valid(strlen($n)>=256);
        $oid=hex2bin('300d06092a864886f70d0101010500');
        $bytes=asn("\x30",integerBytes($n).integerBytes(dec($jwk['e'])));
    } elseif ($type==='EC' && strlen($sig)===64 &&
        (($alg==='ES256' && $jwk['crv']==='P-256') || ($alg==='ES256K' && $jwk['crv']==='secp256k1'))) {
        $oid=hex2bin($alg==='ES256'?'301306072a8648ce3d020106082a8648ce3d030107':'301006072a8648ce3d020106052b8104000a');
        $bytes="\x04".dec($jwk['x']).dec($jwk['y']);
        valid(strlen($bytes)===65);
        $sig=asn("\x30",integerBytes(substr($sig,0,32)).integerBytes(substr($sig,32)));
    } else return false;
    $spki=asn("\x30",$oid.asn("\x03","\0".$bytes));
    $pem="-----BEGIN PUBLIC KEY-----\n".chunk_split(base64_encode($spki),64,"\n")."-----END PUBLIC KEY-----\n";
    return openssl_verify($input,$sig,$pem,OPENSSL_ALGO_SHA256)===1;
}
function telegramLogin(callable $send,array $app,array $ctx,string $jwt): string {
    $parts=explode('.',$jwt);
    valid(count($parts)===3,'token');
    [$h,$p,$s]=$parts;
    $header=jsonObject(dec($h));
    valid(isset($header['alg'],$header['kid']) && !isset($header['crit']),'token');
    $jwks=api($send,TG.'/.well-known/jwks.json');
    $ok=false;
    foreach ($jwks['keys']??[] as $jwk) {
        if (($jwk['kid']??'')===$header['kid'] && tgCheck($jwk,$header['alg'],$h.'.'.$p,dec($s))) {
            $ok=true; break;
        }
    }
    valid($ok,'token');
    $data=jsonObject(dec($p));
    valid(($data['iss']??'')===TG && (string)($data['aud']??'')===$app['id'] && !empty($data['sub'])
        && ($data['exp']??0)>time() && ($data['iat']??0)>=($ctx['time']-30) && $data['iat']<=time()+30
        && ($data['nbf']??0)<=time()+30 && isset($ctx['nonce']) && hash_equals($ctx['nonce'],$data['nonce']??''),'token');
    return photo($send,[$data['picture']??''],TG_DOMAINS);
}
