// Only the regular preview includes this sandbox guide. The existing OAuth
// flow handles all authorization and verifies the returned avatar.
(()=>{
 const guide=$('#wechatGuide'),next=$('#wxNext'),button=$('#wechatImport');
 const inWeChat=/MicroMessenger/i.test(navigator.userAgent);
 const copy=(zh,en,ja)=>({zh,en,ja})[language];
 function showEntry(entry){
  $('#wxFollow').hidden=entry;
  $('#wxEntry').hidden=!entry;
  $('#wxTitle').textContent=entry?copy('扫码导入微信头像','Import in WeChat','WeChat で取り込む'):copy('微信头像','WeChat avatar','WeChat アイコン');
  $('#wxHint').textContent=entry?
   copy('用微信扫一扫，在手机上授权并编辑头像。','Scan in WeChat to authorize and edit on your phone.','WeChat で読み取り、スマホで許可して編集します。'):
   inWeChat?copy('首次使用请长按二维码关注测试号，再返回此页。','Press and hold the code to follow the test account, then return here.','初回はコードを長押ししてテストアカウントをフォローし、ここに戻ります。'):
   copy('首次使用请用微信扫码关注测试号。已关注可直接继续。','Scan with WeChat to follow the test account. Already following? Continue below.','初回は WeChat でテストアカウントをフォローしてください。');
  next.textContent=entry?copy('返回关注二维码','Back to follow code','フォロー画面に戻る'):
   copy('已关注，导入头像','Already following · Import','フォロー済み・取り込む');
 }
 button.onclick=()=>{showEntry(false);guide.showModal()};
 $('#wxClose').onclick=()=>guide.close();
 next.onclick=()=>{
  if(inWeChat)location.assign('?connect=wechat');
  else showEntry($('#wxEntry').hidden)
 };
})();
