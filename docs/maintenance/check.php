<?php
// Usage: php check.php /absolute/path/to/santa [path/to/candidate.json]
// Read-only. Prints setup state and callback URLs, never IDs, keys or tokens.
declare(strict_types=1);
namespace Hat;
if (PHP_SAPI!=='cli') {http_response_code(404);exit;}
ini_set('display_errors','0');
ini_set('zend.exception_ignore_args','1');
$site=realpath($argv[1]??'/var/www/dazezhang.com/santa');
if (!$site || !is_file($site.'/social.php')) {fwrite(STDERR,"找不到站点目录。\n");exit(2);}
require_once $site.'/social.php';
$path=$argv[2]??PRIVATE_DIR.'providers.json';
$error=false;
try{
    $config=isset($argv[2])||is_file($path)?jsonObject((string)@file_get_contents($path)):[];
    if(array_diff(array_keys($config),[...array_keys(APPS),'xhs']))throw new \Exception();
    foreach($config as $p=>$row){
        if(!is_array($row) || !is_bool($row['active']??null))throw new \Exception();
        $keys=['id','active','secret'];
        if($p==='telegram')$keys=[...$keys,'bot_id','bot_name','mini_name'];
        if(array_diff(array_keys($row),$keys))throw new \Exception();
        foreach($row as $field=>$v)if($field!=='active'&&!is_string($v))throw new \Exception();
    }
}catch(\Throwable $e){fwrite(STDERR,"配置校验未通过。请检查 JSON、平台名称、布尔开关及字符串字段。\n");exit(2);}
echo "配置预检，仅检查本地条件。未连接平台或验证账号。\n";
foreach(['curl','sodium','openssl'] as $ext)if(!extension_loaded($ext)){
    echo "缺少扩展 ",$ext,"\n";$error=true;
}
if(!isset($argv[2])){
    $ok=@filesize(PRIVATE_DIR.'flow.key')===32&&is_readable(PRIVATE_DIR.'flow.key')&&is_writable(PRIVATE_DIR);
    echo 'flow.key / 私有目录  ', $ok?'已就绪':'检查密钥和 PHP 进程读写权限',"\n";
    if(!$ok)$error=true;
    $dc=trim((string)@file_get_contents(PRIVATE_DIR.'discord-client-id'));
    echo 'discord  ',preg_match('/\A[1-9][0-9]{14,20}\z/D',$dc)?'已配置':'未配置','  ',HOME,"\n";

}
foreach([...array_keys(APPS),'xhs'] as $p){
    $row=$config[$p]??[];
    $active=$row['active']??false;
    $web=provider($p,$config)!==null;
    $mini=($p==='xhs'?redApp($config):provider($p,$config,true))!==null;
    $bad=($active&&!$web&&!$mini);
    if($active&&$p==='telegram'&&(!empty($row['bot_name'])||!empty($row['mini_name']))&&!nativeLaunch($p,$config))$bad=true;
    if($bad)$error=true;
    $label=$bad?'配置不完整':(!$active?'未启用':trim(($web?'OAuth ':'').($mini?'应用内':'')));
    $route=match($p){'xhs'=>HOME.'xhs.php','telegram'=>callback($p).'  Mini App '.HOME,default=>callback($p)};
    echo $p,'  ',$label,'  ',$route,"\n";
}
exit($error?1:0);
