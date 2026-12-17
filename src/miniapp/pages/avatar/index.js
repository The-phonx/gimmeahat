const origin='https://dazezhang.com/santa/';
Page({
 data:{url:'',ready:false,busy:false,error:'',retry:false},
 onLoad(){this.prepare()},
 onShow(){if(this.data.ready&&!this.data.busy&&!this.data.url&&Date.now()-this.at>240000)this.prepare()},
 onUnload(){clearTimeout(this.timer);this.code=''},
 prepare(){
  clearTimeout(this.timer);
  this.code='';
  this.setData({ready:false,error:'',retry:false,busy:false});
  xhs.login({
   success:r=>{
    if(!r.code){this.fail('未获取到小红书登录信息。');return}
    this.code=r.code;
    this.at=Date.now();
    this.setData({ready:true});
    this.timer=setTimeout(()=>{if(!this.data.url&&!this.data.busy)this.prepare()},245000)
   },
   fail:()=>this.fail('暂时无法连接小红书。')
  })
 },
 fail(error){clearTimeout(this.timer);this.code='';this.setData({error,ready:false,busy:false,retry:true})},
 onAvatar(event){
  if(this.data.busy||!this.code)return;
  const d=event.detail||{},data={code:this.code};
  if(d.rawData&&d.signature){data.rawData=d.rawData;data.signature=d.signature}
  else if(d.userInfo&&d.userInfo.avatarUrl)data.avatarUrl=d.userInfo.avatarUrl;
  else{this.setData({error:'没有取得头像。'});return}
  this.code='';clearTimeout(this.timer);
  this.setData({busy:true,error:''});
  xhs.request({
   url:origin+'xhs.php',method:'POST',header:{'content-type':'application/json','X-Santa-Avatar':'xhs'},data,
   success:r=>{
    const ticket=r.data&&r.data.ticket;
    if(r.statusCode!==200||!ticket||!/^[a-zA-Z0-9_-]{40,3500}$/.test(ticket)){
     this.fail(r.statusCode===204?'小程序暂未开通。':'这次未能读取头像。');return
    }
    this.setData({url:origin+'?from=xhs#xhsTicket='+ticket,ready:false,busy:false})
   },
   fail:()=>this.fail('连接失败，请重试。')
  })
 },
 onShareAppMessage(){return {title:'给头像戴顶圣诞帽',path:'/pages/avatar/index'}}
});
