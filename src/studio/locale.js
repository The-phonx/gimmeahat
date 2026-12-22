// The same labels serve the icon tooltips and screen readers.
const translations={
 discordCancel:['已取消 Discord 授权。','Discord sign-in cancelled.','Discord の認証をキャンセルしました。'],
 discordExpired:['Discord 授权已失效。','Discord sign-in expired.','Discord の認証が切れました。'],
 discordMissing:['Discord 没有自定义头像，请选择本机图片。','No custom Discord avatar. Choose a photo instead.','Discord のアバターが未設定です。画像を選択してください。'],
 discordSmall:['Discord 头像太小，请选择原图。','Discord avatar too small. Choose the original photo.','Discord の画像が小さすぎます。元画像を選択してください。'],
 discordInactive:['暂时无法使用 Discord，请选择本机图片。','Discord is unavailable. Choose a photo instead.','Discord を利用できません。端末の画像を選択してください。'],
 discordEmbedded:['请在浏览器中打开此页。','Open this page in your browser.','ブラウザで開いてください。'],
 preparingPhoto:['正在准备头像…','Preparing photo…','画像を準備中…'],
 promoTitle:['宣传片','Trailer','紹介動画'],
 biliFilm:['在哔哩哔哩观看宣传片','Watch the trailer on Bilibili','Bilibili で紹介動画を見る'],
 xFilm:['在 X 观看宣传片','Watch the trailer on X','X で紹介動画を見る'],
 connectingDiscord:['正在连接 Discord…','Connecting to Discord…','Discord に接続中…'],
 fetchingDiscord:['正在获取 Discord 头像…','Loading Discord avatar…','Discord の画像を取得中…'],
 shareFailed:['分享失败，请下载图片。','Sharing failed. Download the image instead.','共有できません。画像を保存してください。'],
 expiredReturn:['授权已失效，请重新选择平台。','Sign-in expired. Choose a platform to retry.','認証の有効期限が切れました。もう一度サービスを選択してください。'],
 cropTitle:['裁剪头像','Crop photo','画像を切り抜く'],
 cropHint:['拖动选框调整位置，拖动四角调整大小。','Drag the frame to move it. Drag a corner to resize.','枠をドラッグして移動し、四隅でサイズを調整します。'],
 saveHelp:['也可以长按图片保存。','You can also press and hold the image to save it.','画像を長押しして保存することもできます。'],
 keepOutside:['保留框外帽子','Include the entire hat','枠外の帽子も含める'],
 hideLink:['收起链接输入框','Hide URL field','入力欄を閉じる'],
 accountName:['用户名或主页链接','Username or profile URL','ユーザー名またはプロフィールURL'],
 qqNumber:['QQ 号','QQ number','QQ番号'],
 connectError:['未能获取头像，请重试或选择本机图片。','Couldn’t load the avatar. Try again or choose a photo.','画像を取得できません。再試行するか端末の画像を選択してください。'],
 retry:['重新授权','Reconnect','再認証'],lookup:['获取头像','Fetch avatar','画像を取得'],moreSources:['更多来源','More sources','他の方法'],useLink:['图片链接','Image URL','画像リンク'],handleInput:['账号或头像图片链接','Account or image URL','アカウントまたは画像URL'],
 language:['语言','Language','言語'],importImage:['拖入或选择图片','Drop or choose an image','画像をドロップまたは選択'],
 load:['换头像','Change photo','画像を変更'],save:['保存头像','Save avatar','アバターを保存'],saveHat:['保存帽子','Save hat','帽子を保存'],
 addHat:['添加新帽子','Add a hat','帽子を追加'],removeHat:['删除选中帽子','Delete selected hat','選択中の帽子を削除'],
 handle:['倾斜与缩放','Rotate and resize','回転と拡大縮小'],tilt:['倾斜','Rotate','回転'],turn:['转向与俯仰','Turn and tilt','向きと仰角'],
 undo:['撤销','Undo','元に戻す'],redo:['重做','Redo','やり直す'],grips:['显示帽子控件','Show hat controls','操作ボタンを表示'],
 compare:['按住看原图','Hold to see original','長押しで元画像を表示'],model:['3D 预览','3D preview','3D プレビュー'],back:['返回试戴','Back to photo','試着に戻る'],
 random:['随机帽身、打光、褶皱和毛纹','Shuffle shape, light, folds and fur','形・光・しわ・毛並みをランダムに変更'],
 rerollFur:['随机毛纹','Shuffle fur texture','毛並みを変える'],
 rerollFurHelp:['只换白边和绒球的毛纹，保留毛绒度。','Change the trim and pom-pom texture while keeping fluffiness.','毛足を保ち、白い縁とポンポンの毛並みだけを変えます。'],
 lightTab:['光影与褶皱','Light & folds','光としわ'],shapeTab:['帽型','Shape','帽子の形'],
 lightingHelp:['调整光源和布料褶皱。','Adjust lighting and fabric folds.','光としわを調整します。'],
 lightAngle:['光源方向','Light angle','光の方向'],lightPower:['光照强度','Intensity','光の強さ'],
 foldDepth:['褶皱深浅','Fold depth','しわの深さ'],foldWidth:['褶皱宽度','Fold width','しわの幅'],
 lightAngleHelp:['0° 从上方打光，正值向右转。','0° is overhead. Turn clockwise for positive angles.','0° は真上で、正の値で右に回ります。'],
 lightPowerHelp:['调节明暗对比，平面画风无阴影。','Adjust contrast. Flat style has no shading.','明暗差を調整します。フラットでは影はつきません。'],
 foldDepthHelp:['调到 0% 可抚平褶皱。','Set to 0% to smooth out the folds.','0% でしわを伸ばします。'],
 foldWidthHelp:['调节每道褶皱的宽度。','Widen or narrow each crease.','しわの幅を調整します。'],
 rerollLight:['换个打光','New light','光を変える'],rerollFolds:['换组褶皱','New folds','しわを変える'],
 rerollLightHelp:['只改变光源方向和强度。','Change only the light angle and intensity.','光の方向と強さだけを変えます。'],
 rerollFoldsHelp:['只换褶皱分布，保留深浅和宽度。','Keep fold depth and width. Change the pattern.','深さと幅を保ち、しわの配置を変えます。'],adjust:['调整参数','Settings','設定'],full:['保存完整图','Save uncropped image','全体を保存'],
 settingsHelp:['调整当前选中的帽子。','Adjust the selected hat.','選択中の帽子を調整します。'],
 lenHelp:['改变帽身从帽口到帽尖的长度。','Change the length from brim to tip.','帽子の縁から先端までの長さを変えます。'],
 circumferenceHelp:['调整帽口大小，让它贴合头型。','Fit the opening to the head.','頭の大きさに合わせてかぶり口を調整します。'],
 bandHelp:['调整帽口白色绒边的宽度。','Adjust the width of the white trim.','白い縁の幅を変えます。'],
 pomHelp:['调整帽尖绒球的大小。','Resize the pom-pom at the tip.','先端のポンポンの大きさを変えます。'],
 furHelp:['调高后，白边和绒球会更蓬松。','Fluff up the trim and pom-pom.','白い縁とポンポンをふんわりさせます。'],
 patinaHelp:['增加压缩痕迹，让帽子更贴近原图质感。','Add compression artifacts to match the photo.','圧縮による粗さを元画像に近づけます。'],
 matchHelp:['根据原图的压缩程度自动调整包浆。','Match compression to the photo automatically.','元画像の圧縮具合に自動で合わせます。'],
 virtualHeadHelp:['隐藏垂在脑后的帽身。','Hide fabric that falls behind the head.','頭の後ろに垂れた部分を隠します。'],
 autoLabel:['自动','Auto','自動'],
 fullHelp:['保留超出照片的帽子，周围补透明留白。','Adds transparent space for hats beyond the photo.','写真からはみ出した帽子も、透明な余白を加えて保存します。'],
 clearDraft:['清除本机草稿','Clear local draft','端末の下書きを削除'],
 clearDraftHelp:['删除本机保存的图片和进度。','Remove the saved photo and edits from this device.','この端末に保存した画像と編集内容を削除します。'],
 clearConfirm:['清除本机草稿？当前图片仍可编辑，重新选图后恢复自动保存。','Clear the local draft? You can keep editing. Autosave resumes when you choose a new image.','下書きを削除しますか？編集は続けられます。次の画像から自動保存を再開します。'],
 draftError:['无法在本机保存草稿','Local draft unavailable','下書きを保存できません'],
 virtualHead:['虚拟头型','Virtual head','仮想ヘッド'],reset:['重置本组','Reset group','この項目をリセット'],match:['自动匹配','Auto match','自動調整'],
 resetHelp:['只重置当前选项卡，不改变位置、大小和画风。','Reset only this tab. Keep placement, scale and style.','このタブのみリセット。位置、大きさ、画風は維持します。'],
 len:['帽身长度','Length','長さ'],circumference:['头围','Head size','頭囲'],band:['白边宽度','Trim width','縁の幅'],pom:['绒球大小','Pom-pom size','ポンポンの大きさ'],fur:['毛绒度','Fluffiness','毛足'],patina:['包浆','Wear','画質劣化'],
 style:['画风','Style','画風'],presets:['帽型','Hat shapes','帽子の形'],looks:['画风预设','Style presets','画風プリセット'],
 preview:['在画布任意处拖动当前帽子，轻点切换图层，双指缩放旋转','Drag anywhere to move the selected hat. Tap a hat to select its layer. Pinch to resize and rotate.','どこからでもドラッグで選択中の帽子を移動。タップでレイヤーを選択、ピンチで拡大縮小と回転'],
 face:['当前头像','Current photo','現在の画像'],stage:['试戴预览','Preview','プレビュー'],tools:['编辑工具','Tools','ツール'],dock:['帽子选项','Hat options','帽子の設定'],
 album:['选头像原图','Choose photo','画像を選択'],screenshot:['从截图提取','Crop screenshot','スクリーンショットを切り抜く'],platform:['选择平台','Choose platform','サービスを選択'],link:['分享链接','Share link','リンクを共有'],
 closeResult:['完成','Done','完了'],resultImg:['成品预览','Image preview','仕上がりプレビュー'],fileDownload:['下载图片','Download image','画像を保存'],nativeShare:['分享图片','Share image','画像を共有'],
 cancelCrop:['取消','Cancel','キャンセル'],cut:['使用头像','Use photo','決定'],shrink:['缩小选框','Shrink crop','選択範囲を縮小'],enlarge:['放大选框','Enlarge crop','選択範囲を拡大'],cutPreview:['裁剪预览','Crop preview','切り抜きプレビュー'],cropScreen:['拖动裁剪框','Drag to crop','ドラッグで切り抜き'],
 success:['完成','Done','完了'],error:['操作失败，请重试','Could not complete. Try again.','もう一度お試しください'],invalid:['请换一张有效图片','Choose a valid image','別の画像を選択してください'],small:['图片分辨率较低','Low image resolution','画像の解像度が低いです'],
 shapes:['经典 尖短 扁短 厚绒 长垂 超长','Classic Pointed Folded Plush Drooping Extra-long','定番 とんがり 折り返し ふわふわ 垂れ帽子 ロング'],
 styles:['毛绒 卡通 平面 像素风','Plush Cartoon Flat Pixel','毛皮 カートゥーン フラット ドット絵']
};
const languages=['zh','en','ja'];
let language=navigator.language.split('-')[0];
try{language=localStorage.getItem('hat-language')||language}catch{}
if(!languages.includes(language))language='en';
function tr(key){return translations[key][languages.indexOf(language)]}
function labelControl(node,text){
 if(!node)return;
 if(node.tagName==='IMG')node.alt=text;
 else node.setAttribute('aria-label',text);
 if(node.matches('button,a,select,label'))node.title=text
}
function localize(){
 labelControl($('#adjust'),tr(panel==='parameters'?'closeResult':'adjust'));
 labelControl($('#parameterTabs'),tr('adjust'));
 for(const key of ['save','model','handle','load']){
  const node=$('#'+key);
  const label=!avatar?({save:'saveHat',model:'back',handle:'tilt'}[key]||key):key;
  labelControl(node,tr(label))
 }
 labelControl(preview,tr(avatar?'preview':'turn'));
}
function setLanguage(lang){
 language=lang;document.documentElement.lang=lang==='zh'?'zh-CN':lang;
 $('#language').value=lang;
 for(const key of Object.keys(translations))labelControl($('#'+key),tr(key));
 for(const key of ['stage','tools','dock'])labelControl($('.'+key),tr(key));
 for(const [key,nodes] of [['shapes',hats.map(h=>h.btn)],['styles',looks]]){
  const names=tr(key).split(' ');nodes.forEach((btn,i)=>labelControl(btn,names[i]))
 }
 for(const node of document.querySelectorAll('[data-text]'))node.textContent=tr(node.dataset.text);
 for(const node of document.querySelectorAll('[data-placeholder]'))node.placeholder=tr(node.dataset.placeholder);
 const link=$('#useLink');
 if(link?.dataset.text)labelControl(link,tr(link.dataset.text));
 labelControl($('.language'),tr('language'));
 if($('#platform'))$('#platform').options[0].textContent=tr('platform');
 localize()
}
function installLanguage(){
 for(const [id,name] of Object.entries({moreSources:'layers',link:'share'})){
  const el=$('#'+id);if(el)el.innerHTML=icon(name)
 }
 setLanguage(language);
 $('#language').onchange=e=>{
  setLanguage(e.target.value);try{localStorage.setItem('hat-language',language)}catch{}
  controls()
 }
}
