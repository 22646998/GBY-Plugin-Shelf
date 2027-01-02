// GBY-Plugin Shelf — menu launcher. Independent Sketch plugin, no external dependencies.
var railKey='local.pluginshelf.sketch.panel', ownID='local.pluginshelf.sketch';
var ui=require('sketch/ui');
// Use the AppKit window and the visible split panes only. Never change a
// divider, Sketch's view constraints, or the size of a document view.
function activeHost(){
  var ctrl=NSDocumentController.sharedDocumentController();
  var doc=ctrl.currentDocument(),docs=ctrl.documents();
  if(!doc&&docs.count()===1)doc=docs.firstObject();
  if(!doc){
    var app=NSApplication.sharedApplication(),ordered=app.orderedWindows();
    for(var j=0;j<ordered.count();j++){
      var candidate=ordered.objectAtIndex(j);
      if(!candidate.isVisible()||!candidate.windowController())continue;
      var source=candidate.windowController().document();
      if(source&&docs.containsObject(source))return candidate;
    }
  }
  if(!doc)return null;
  var ctrls=doc.windowControllers();
  var main=NSApplication.sharedApplication().mainWindow(),visible=null;
  for(var i=0;i<ctrls.count();i++){
    var w=ctrls.objectAtIndex(i).window();
    if(w && w.isVisible()){
      if(main && w.windowNumber()===main.windowNumber())return w;
      if(!visible)visible=w;
    }
  }
  return visible;
}
// The same split can report [sidebar, canvas, inspector] or
// [sidebar, inspector, canvas]. Never infer geometry from subview indices.
function gbyCanvas(root){
  var bounds=root.bounds(),left=Number(bounds.origin.x),right=left+Number(bounds.size.width);
  function box(view){
    var f=view.convertRect_toView(view.bounds(),root);
    var x=Number(f.origin.x),width=Number(f.size.width);
    if(width<15 || x+width<=left || x>=right)return null;
    return {left:Math.max(left,x),right:Math.min(right,x+width)};
  }
  try{
    var host=root.window(),doc=host.windowController().document();
    var view=doc&&doc.contentDrawView();
    if(view&&view.window()&&view.window().isEqual(host)&&!view.isHidden()){
      var canvas=box(view);
      if(canvas)return canvas;
    }
  }catch(ignore){}
  // A document may still be attaching its drawing view during tab switches.
  var subs=root.subviews();
  for(var i=0;i<subs.count();i++){
    var split=subs.objectAtIndex(i);
    if(!split.isKindOfClass(NSSplitView.class())||!split.isVertical()||split.isHidden())continue;
    var items=split.subviews(),visible=[];
    for(var j=0;j<items.count();j++){
      var item=items.objectAtIndex(j);
      if(item.isHidden()||split.isSubviewCollapsed(item))continue;
      var rect=box(item);
      if(rect)visible.push(rect);
    }
    visible.sort(function(a,b){return a.left-b.left});
    if(visible.length===3)return visible[1];
    if(visible.length===2){
      var first=visible[0],last=visible[1];
      return first.right-first.left>last.right-last.left?first:last;
    }
    if(visible.length===1)return visible[0];
  }
  return {left:left,right:right-Math.min(262,(right-left)*.29)};
}

function rightEdge(root){return Math.floor(gbyCanvas(root).right)}
// Only commands actually present in Sketch's Plugins menu are launchable.
// Neither script paths nor selectors are accepted from the WebView.
function pluginMenu(){
  var main=NSApplication.sharedApplication().mainMenu();
  var localized=main&&(main.itemWithTitle('插件')||main.itemWithTitle('Plugins')||main.itemWithTitle('プラグイン'));
  if(localized&&localized.submenu())return localized.submenu();
  for(var i=0;main&&i<main.numberOfItems();i++){
    var sub=main.itemAtIndex(i).submenu();
    if(!sub)continue;
    for(var j=0;j<sub.numberOfItems();j++){
      if(String(sub.itemAtIndex(j).identifier())==='openPluginPreferences:')return sub;
    }
  }
  return null;
}
function pluginMap(){
  try{return NSApplication.sharedApplication().delegate().pluginManager().plugins()}catch(e){return null}
}
function inventory(validate){
  var root=pluginMenu(),plugins=pluginMap(),groups=[],byID=Object.create(null),management=[];
  if(!root)return {groups:groups,management:management};
  function walk(m,parents,depth){
    if(depth>9)return;
    if(validate)m.update();
    for(var i=0;i<m.numberOfItems();i++){
      var it=m.itemAtIndex(i);
      if(it.isHidden()||it.isSeparatorItem())continue;
      var sub=it.submenu(),key=String(it.identifier()),title=String(it.title());
      if(sub){walk(sub,parents.concat([title]),depth+1);continue}
      if(depth===0&&(key==='openPluginPreferences:'||key==='revealPlugins:'))management.push(it);
      var spec=it.representedObject();
      if(key!=='runPlugin:'||!spec||!spec.respondsToSelector('pluginBundleIdentifier')||!spec.respondsToSelector('commandIdentifier'))continue;
      var id=String(spec.pluginBundleIdentifier()),cmd=String(spec.commandIdentifier());
      if(!id||!cmd)continue;
      var bundle=plugins&&plugins.objectForKey(spec.pluginBundleIdentifier());
      if(plugins&&!bundle)continue;
      var group=byID[id];
      if(!group){
        var label=parents.length?parents[0]:String(bundle?bundle.name():title);
        group=byID[id]={id:id,name:label,plugin:bundle,entries:[]};
        groups.push(group)
      }
      var path=parents.length>1?parents.slice(1).concat([title]).join(' › '):title;
      group.entries.push({cmd:cmd,label:path,item:it,menu:m,index:i});
    }
  }
  walk(root,[],0);
  return {groups:groups,management:management}
}
function iconFor(group){
  if(group.id==='local.iconshelf.sketch')return 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyOSIgaGVpZ2h0PSIyOSIgdmlld0JveD0iMCAwIDMyIDMyIiBmaWxsPSJub25lIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImJnIiB4Mj0iLjQ1IiB5Mj0iMSI+PHN0b3Agc3RvcC1jb2xvcj0iIzYzQUVGRiIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzIxNTBFOSIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxyZWN0IHg9IjEiIHk9IjEiIHdpZHRoPSIzMCIgaGVpZ2h0PSIzMCIgcng9IjguNSIgZmlsbD0idXJsKCNiZykiLz48ZyBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjxwYXRoIGQ9Im03IDE5IDggNGEyIDIgMCAwIDAgMiAwbDgtNCIgc3Ryb2tlPSJ3aGl0ZSIgb3BhY2l0eT0iLjYiIHN0cm9rZS13aWR0aD0iMi4zIi8+PHBhdGggZD0ibTcgMTUgOCA0YTIgMiAwIDAgMCAyIDBsOC00IiBzdHJva2U9IndoaXRlIiBvcGFjaXR5PSIuODUiIHN0cm9rZS13aWR0aD0iMi4zIi8+PHBhdGggZD0iTTcuMjUgMTAuNzUgMTUgNi45YTIuMyAyLjMgMCAwIDEgMiAwbDcuNzUgMy44NWEuNy43IDAgMCAxIDAgMS4yNUwxNyAxNS44YTIuNSAyLjUgMCAwIDEtMiAwTDcuMjUgMTJhLjcuNyAwIDAgMSAwLTEuMjVaIiBmaWxsPSIjZmZmIi8+PC9nPjwvc3ZnPg==';
  try{
    var p=group.plugin,img=p&&p.icon();
    if(!img)img=group.entries[0].item.image();
    if(!img&&p){
      var url=p.url().URLByAppendingPathComponent('Contents/Sketch/manifest.json');
      var raw=String(NSString.stringWithContentsOfURL_encoding_error(url,4,null)||'');
      if(raw.length<1000000){
        var meta=JSON.parse(raw.replace(new RegExp(',\\s*([}\\]])','g'),'$1'));
        var files=[meta.icon].concat((meta.commands||[]).map(function(c){return c.icon}));
        for(var i=0;!img&&i<files.length;i++){
          var file=files[i];
          if(typeof file!=='string'||file.length>255||file.indexOf('..')!==-1||!new RegExp('^[a-zA-Z0-9_@ -][a-zA-Z0-9._@ /-]*[.](png|icns|jpg|jpeg)$','i').test(file))continue;
          var source=p.urlForResourceNamed(file);
          if(!source||!source.isFileURL())continue;
          var base=String(p.url().URLByResolvingSymlinksInPath().path())+'/Contents/Resources/';
          if(String(source.URLByResolvingSymlinksInPath().path()).indexOf(base)!==0)continue;
          img=NSImage.alloc().initWithContentsOfURL(source);
        }
      }
    }
    if(img&&img.size().width<=2048&&img.size().height<=2048){
      var rep=NSBitmapImageRep.imageRepWithData(img.TIFFRepresentation());
      var data=rep.representationUsingType_properties(4,NSDictionary.dictionary());
      if(data&&Number(data.length())<1300000)return 'data:image/png;base64,'+String(data.base64EncodedStringWithOptions(0));
    }
  }catch(ignore){}
  return '';
}
function installStartupSwitch(item,delegate){
 var width=206,height=32;
 var row=NSView.alloc().initWithFrame(NSMakeRect(0,0,width,height));
 var label=NSTextField.labelWithString('随 Sketch 启动');
 label.setFont(NSFont.menuFontOfSize(0));
 label.setTextColor(NSColor.labelColor());
 label.sizeToFit();
 label.setFrameOrigin(NSMakePoint(24,Math.floor((height-label.frame().size.height)/2)));
 row.addSubview(label);
 var sw=NSClassFromString('NSSwitch').alloc().initWithFrame(NSMakeRect(0,0,48,24));
 sw.setControlSize(1);sw.sizeToFit();
 sw.setFrameOrigin(NSMakePoint(width-sw.frame().size.width-10,Math.round((height-sw.frame().size.height)/2)));
 sw.setAutoresizingMask(1);
 sw.setState(enabledOnLaunch()?1:0);
 if(sw.respondsToSelector('setAccessibilityLabel:'))sw.setAccessibilityLabel('随 Sketch 启动');
 sw.setTarget(delegate);sw.setAction(NSSelectorFromString('gbyStartupChanged:'));
 row.addSubview(sw);
 item.setState(0);item.setView(row);
 return sw
}
function onSwitchChanged(control){
 try{
  var enabled=Number(control.state())===1;
  prefs.setSettingForKey(startupKey,enabled);
  if(enabled)suppressAuto(false)
 }catch(e){control.setState(enabledOnLaunch()?1:0)}
}
function chooseCommands(items,management,host,anchor,delegate){
  var popup=NSMenu.alloc().initWithTitle('GBY-Plugin Shelf');
  popup.setAutoenablesItems(false);
  for(var i=0;i<items.length;i++){
    var entry=items[i],dup=entry.item.copy();
    dup.setTitle(entry.label);
    if(entry.cmd==='rail.startup')installStartupSwitch(dup,delegate);
    if(i&&entry.menu.isEqual(items[i-1].menu)&&entry.index>items[i-1].index+1)popup.addItem(NSMenuItem.separatorItem());
    popup.addItem(dup)
  }
  if(management.length&&items.length)popup.addItem(NSMenuItem.separatorItem());
  for(var j=0;j<management.length;j++)popup.addItem(management[j].copy());
  if(popup.numberOfItems()===0){ui.message('请通过 Sketch 的插件菜单管理插件');return}
  var box=host.contentView(),w=Number(popup.size().width);
  var point=NSMakePoint(Math.max(4,anchor.x-w-6),anchor.y+(box.isFlipped()?-13:13));
  popup.popUpMenuPositioningItem_atLocation_inView(null,point,box)
}
// Only the registered sidebar commands are single-click shortcuts. All other
// plugins keep their menu behavior. Never infer commands from display names.
var prefs=require('sketch/settings'),orderKey='launchOrder.v1';
var panels=[
 {id:'local.iconshelf.sketch',cmd:'shelf.open',label:'图标库',key:'local.iconshelf.sketch.shelf2',bridge:'iconShelf',toggle:'window.toggleShelf()'},
 {id:'local.gby.sketch.projection25d',cmd:'iso.open',label:'等轴测投影',key:'local.gby.sketch.projection25d.shelf',bridge:'isoView',toggle:'window.toggleIso()'},
 {id:'local.gby.sketch.chart',cmd:'chart.open',label:'饼图与环形图',key:'local.gby.sketch.chart.shelf',bridge:'chartView',toggle:'window.toggleChart()'},
 {id:'local.gby.sketch.splitshape',cmd:'split.open',label:'分割图形',key:'local.gby.sketch.splitshape.shelf',bridge:'splitView',toggle:'window.toggleSplit()'},
 {id:'local.gby.sketch.rename',cmd:'rename.open',label:'批量重命名',key:'local.gby.sketch.rename.shelf',bridge:'renameView',toggle:'window.toggleRename()'},
 {id:'local.gby.sketch.line',cmd:'line.open',label:'折线图',key:'local.gby.sketch.line.shelf',bridge:'lineView',toggle:'window.toggleLine()'},
 {id:'local.gby.sketch.cloud',cmd:'cloud.open',label:'词云',key:'local.gby.sketch.cloud.shelf',bridge:'cloudView',toggle:'window.toggleCloud()'},
 {id:'local.gby.sketch.bar',cmd:'bar.open',label:'柱状图',key:'local.gby.sketch.bar.shelf',bridge:'barView',toggle:'window.toggleBar()'},
 {id:'local.gby.sketch.heat',cmd:'heat.open',label:'关键词热度表',key:'local.gby.sketch.heat.shelf',bridge:'heatView',toggle:'window.toggleHeat()'},
 {id:'local.gby.sketch.thiings',cmd:'thiings.open',label:'3D 图标库',key:'local.gby.sketch.thiings.shelf',bridge:'thiingsView',toggle:'window.toggleThiings()'},
 {id:'local.gby.sketch.chinalogo',cmd:'logo.open',label:'中国品牌 Logo',key:'local.gby.sketch.chinalogo.shelf',bridge:'chinaLogoView',toggle:'window.toggleLogo()'},
 {id:'local.gby.sketch.worldlogo',cmd:'worldlogo.open',label:'GBY-世界Logo',key:'local.gby.sketch.worldlogo.shelf',bridge:'worldLogoView',toggle:'window.toggleWorldLogo()'},
 {id:'local.gby.sketch.jelly',cmd:'jelly.open',label:'果冻动态图标',key:'local.gby.sketch.jelly.shelf',bridge:'jellyView',toggle:'window.toggleJelly()'}
];
function matchPanel(id){
 for(var n=0;n<panels.length;n++)if(panels[n].id===id)return panels[n];
 return null
}
function savedOrder(){
 var ids=[];
 try{ids=prefs.settingForKey(orderKey)}catch(e){}
 return Array.isArray(ids)?ids.filter(function(v){return typeof v==='string'}):[]
}
function ordered(list,ids){
 var result=[],indexed=Object.create(null);
 list.forEach(function(g){indexed[g.id]=g});
 function add(id){if(indexed[id]){result.push(indexed[id]);delete indexed[id]}}
 ids.forEach(add);
 panels.slice(0,2).forEach(function(p){add(p.id)});
 list.forEach(function(g){add(g.id)});
 return result
}
// Only Sketch's own plugin events are used. The welcome window has no canvas.
var startupKey='showOnStartup.v1',manualKey=ownID+'.hiddenThisSession',pendingKey=ownID+'.waitingForCanvas';
function enabledOnLaunch(){return prefs.settingForKey(startupKey)!==false}
function session(){return NSThread.mainThread().threadDictionary()}
function suppressAuto(hide){
 if(hide)session().setObject_forKey(NSString.stringWithString('yes'),manualKey);
 else session().removeObjectForKey(manualKey)
}
function onStartupToggle(context){
 var enabled=!enabledOnLaunch();
 prefs.setSettingForKey(startupKey,enabled);
 if(enabled){suppressAuto(false);onAuto(context)}
 ui.message(enabled?'已开启随 Sketch 启动':'已关闭随 Sketch 启动')
}
function onAuto(context){
 var d=session();
 if(d.objectForKey(railKey)||d.objectForKey(pendingKey)||d.objectForKey(manualKey)||!enabledOnLaunch())return;
 var fiber=require('sketch/async').createFiber(),timer=null,token=String(NSUUID.UUID().UUIDString());
 d.setObject_forKey(NSString.stringWithString(token),pendingKey);
 function clear(){
  if(timer!==null)clearTimeout(timer);
  if(String(d.objectForKey(pendingKey))===token)d.removeObjectForKey(pendingKey)
 }
 fiber.onCleanup(clear);
 function check(){
   if(d.objectForKey(railKey)||d.objectForKey(manualKey)||!enabledOnLaunch()||String(d.objectForKey(pendingKey))!==token){clear();fiber.cleanup();return}
   var host=null;
   try{host=activeHost()}catch(ignore){}
   if(!host){timer=setTimeout(check,850);return}
   clear();
   try{if(!d.objectForKey(railKey))showRail(context,false)}finally{fiber.cleanup()}
 }
 timer=setTimeout(check,350)
}
// Explicit close applies only to our known panels, including folded ones.
// Dispatch to each panel's own cleanup path, never run third-party commands.
function closeGBYPanels(){
  var handles=session();
  panels.forEach(function(panel){
    var mounted=handles.objectForKey(panel.key);
    if(!mounted)return;
    try{
      var js="window.webkit.messageHandlers."+panel.bridge+".postMessage(JSON.stringify({op:'close'}))";
      mounted.evaluateJavaScript_completionHandler(js,null);
    }catch(ignore){}
  });
}
function onClose(context){
  suppressAuto(true);
  var view=session().objectForKey(railKey);
  if(view)view.evaluateJavaScript_completionHandler("window.closeRail()",null);
  else closeGBYPanels();
}
function onRun(context){
  if(session().objectForKey(railKey)){onClose(context);return}
  suppressAuto(false);showRail(context,false)
}
function onRefresh(context){suppressAuto(false);showRail(context,true)}
function showRail(context,refreshOnly){
  var handles=NSThread.mainThread().threadDictionary(),prev=handles.objectForKey(railKey);
  if(prev){
    prev.evaluateJavaScript_completionHandler(refreshOnly?'window.refreshRail()':'window.closeRail()',null);
    return
  }
  var first=activeHost();
  if(!first){ui.message('请先打开一个 Sketch 设计稿');return}
  var fiber=require('sketch/async').createFiber(),timer=null,view=null,ctl=null,handler=null,tip=null;
  var closed=false,ready=false,inMenu=false,nextScan=0,misses=0,oldLayout='',oldList='',rows=[],cached=Object.create(null);
  function hideTip(){if(tip)tip.removeFromSuperview();tip=null}
  function cleanup(){
    if(closed)return;
    closed=true;releaseTabs();
    if(timer!==null)clearInterval(timer);
    hideTip();
    try{if(ctl)ctl.removeScriptMessageHandlerForName('pluginShelf')}catch(ignore){}
    if(view){view.stopLoading();view.removeFromSuperview()}
    handles.removeObjectForKey(railKey)
  }
  function finish(){if(closed)return;cleanup();setTimeout(function(){fiber.cleanup()},20)}
  function send(js){if(!closed)view.evaluateJavaScript_completionHandler(js,null)}
  var order=savedOrder(),activeID='',hiddenTabs=Object.create(null);
  function unhide(id){
    var old=hiddenTabs[id];
    if(old){old.setHidden(false);delete hiddenTabs[id]}
  }
  function releaseTabs(){panels.forEach(function(p){unhide(p.id)})}
  function locate(host){
    var r=host.contentView(),b=r.bounds(),edge=rightEdge(r),canvasRight=edge,top=50,active='';
    panels.forEach(function(p){
      var other=handles.objectForKey(p.key);
      if(hiddenTabs[p.id]&&(!other||!hiddenTabs[p.id].isEqual(other)))unhide(p.id);
      if(!other||!other.window()||!other.window().isEqual(host)||!other.superview())return;
      var frame=other.convertRect_toView(other.bounds(),r);
      var folded=Number(frame.size.width)<65;
      var managed=ready&&rows.some(function(g){return g.id===p.id&&g.panel});
      if(folded&&managed){
        if(!other.isHidden()){other.setHidden(true);hiddenTabs[p.id]=other}
      }else{
        unhide(p.id);
        if(folded)top+=Math.round(frame.size.height)+6;
        else{
          // Ignore stale x coordinates while a panel is moving between documents.
          edge=Math.min(edge,Math.floor(canvasRight-frame.size.width));active=p.id
        }
      }
    });
    if(activeID!==active){activeID=active;if(ready)send('window.activePanel('+JSON.stringify(activeID)+')')}
    return {root:r,bounds:b,edge:edge,top:top}
  }
  function scan(force){
    var available=ordered(inventory(false).groups.filter(function(g){return g.id!==ownID}),order);
    var sig=JSON.stringify(available.map(function(g){return [g.id,g.name,g.entries.map(function(e){return e.cmd})]}));
    nextScan=Date.now()+2500;
    if(sig===oldList&&!force)return;
    if(force)cached=Object.create(null);
    var keep=Object.create(null);
    rows=available.map(function(g){
      var img=Object.prototype.hasOwnProperty.call(cached,g.id)?cached[g.id]:iconFor(g);
      keep[g.id]=img;
      var panel=matchPanel(g.id);
      return {id:g.id,name:(panel&&panel.label)||g.name,multi:g.entries.length>1,icon:img,panel:!!panel&&g.entries.some(function(e){return e.cmd===panel.cmd})}
    });
    cached=keep;oldList=sig;hideTip();
    if(ready&&rows.length){
      var next=order.slice();
      rows.forEach(function(row){if(next.indexOf(row.id)<0)next.push(row.id)});
      if(next.length!==order.length){try{prefs.setSettingForKey(orderKey,next);order=next}catch(ignore){}}
    }
    if(ready)send('window.loadTools('+JSON.stringify(rows)+','+JSON.stringify(activeID)+')')
  }
  function reorder(ids){
    if(!Array.isArray(ids)||ids.length!==rows.length){scan(true);return}
    var valid=Object.create(null);
    rows.forEach(function(g){valid[g.id]=1});
    for(var n=0;n<ids.length;n++){
      var id=ids[n];
      if(typeof id!=='string'||!valid[id]){scan(true);return}
      delete valid[id]
    }
    try{
      prefs.setSettingForKey(orderKey,ids);
      order=ids.slice();
      rows=ordered(rows,order);
      hideTip()
    }catch(e){ui.message('未能保存插件顺序');scan(true)}
  }
  function fit(host,force){
    if(force||Date.now()>=nextScan)scan(force);
    var pos=locate(host),root=pos.root,b=pos.bounds;
    var height=Math.max(40,Math.min(40*rows.length+40,Math.floor(b.size.height-pos.top-12)));
    var y=b.origin.y+(root.isFlipped()?pos.top:b.size.height-pos.top-height);
    var frame=NSMakeRect(pos.edge-44,Math.round(y),44,height);
    var signature=String(host.windowNumber())+String(NSStringFromRect(frame));
    if(signature===oldLayout&&view.superview()&&view.superview().isEqual(root)&&String(NSStringFromRect(view.frame()))===String(NSStringFromRect(frame)))return;
    hideTip();
    if(!view.superview()||!view.superview().isEqual(root)){
      view.removeFromSuperview();view.setFrame(frame);root.addSubview(view)
    }
    view.setAutoresizingMask(root.isFlipped()?33:9);view.setFrame(frame);
    var layer=view.layer();
    if(layer&&layer.respondsToSelector('setMaskedCorners:')){
      layer.setMaskedCorners(5);layer.setCornerRadius(11);layer.setMasksToBounds(true)
    }
    oldLayout=signature
  }
  function loop(){
    if(closed||inMenu)return;
    try{
      var current=activeHost();
      if(current){fit(current,false);misses=0;return}
      if(++misses>5&&NSDocumentController.sharedDocumentController().documents().count()===0)finish()
    }catch(e){if(++misses===6){ui.message('插件栏无法读取当前画布，请重新打开');finish()}}
  }
  function anchor(y){
    var root=view.window().contentView(),height=view.bounds().size.height;
    var n=Math.min(height-1,Math.max(1,Number(y)||1));
    return view.convertPoint_toView(NSMakePoint(0,view.isFlipped()?n:height-n),root)
  }
  function hint(label,y){
    hideTip();
    var root=view.window().contentView(),pt=anchor(y);
    var text=NSTextField.labelWithString(label);
    text.setFont(NSFont.systemFontOfSize(12));text.setTextColor(NSColor.whiteColor());text.sizeToFit();
    var width=Math.min(260,Math.ceil(text.frame().size.width)+18),height=26;
    tip=NSBox.alloc().initWithFrame(NSMakeRect(Math.round(pt.x-width-7),Math.round(pt.y-height/2),width,height));
    tip.setBoxType(4);tip.setTitlePosition(0);tip.setBorderWidth(0);tip.setCornerRadius(7);tip.setTransparent(false);
    tip.setContentViewMargins(NSMakeSize(0,0));
    tip.setFillColor(NSColor.colorWithSRGBRed_green_blue_alpha(.13,.15,.19,.95));
    text.setFrame(NSMakeRect(9,5,width-18,16));tip.contentView().addSubview(text);root.addSubview(tip)
  }
  function launch(id,y,menuOnly){
    if(inMenu||closed||!view.window())return;
    var host=view.window(),current=activeHost();
    if(!current||!current.isEqual(host))return;
    hideTip();inMenu=true;
    try{
      var live=inventory(true),lookup=id||ownID,entry=null;
      for(var i=0;i<live.groups.length;i++)if(live.groups[i].id===lookup)entry=live.groups[i];
      if(id&&!entry){ui.message('该插件已停用或卸载');fit(host,true);return}
      var items=entry?entry.entries:[];
      var p=matchPanel(id);
      if(p&&!menuOnly){
        var open=null;
        for(var j=0;j<items.length;j++)if(items[j].cmd===p.cmd)open=items[j];
        if(open){
          if(!open.item.isEnabled()){ui.message('请先打开设计稿');return}
          var mounted=handles.objectForKey(p.key);
          if(mounted&&mounted.window())mounted.evaluateJavaScript_completionHandler(p.toggle,null);
          else open.menu.performActionForItemAtIndex(open.index);
          setTimeout(loop,65);
          return
        }
      }
      if(id&&items.length===1){

        var command=items[0];
        if(!command.item.isEnabled()){ui.message('此命令在当前选择下不可用');return}
        command.menu.performActionForItemAtIndex(command.index)
      }else chooseCommands(items,id?[]:live.management,host,anchor(y),handler)
    }catch(e){ui.message('无法打开此插件命令，请从 Sketch 的插件菜单重试')}
    finally{inMenu=false;nextScan=0}
  }
  function handle(raw){
    if(closed)return;
    var msg=JSON.parse(String(raw));
    if(msg.op==='syncDock'){loop();setTimeout(loop,70);return}
    if(msg.op==='order'){reorder(msg.ids);return}
    if(msg.op==='close'){suppressAuto(true);closeGBYPanels();finish();return}
    if(msg.op==='ready'||msg.op==='refresh'){
      ready=true;if(view.window())fit(view.window(),true);if(msg.op==='refresh')ui.message('已刷新插件栏');return
    }
    if(msg.op==='leave'){hideTip();return}
    var row=null;
    for(var i=0;i<rows.length;i++)if(rows[i].id===msg.id)row=rows[i];
    if(!row&&msg.id!=='')return;
    if(msg.op==='hover'&&!inMenu&&view.window()){hint(row?row.name:'管理与刷新插件',msg.y);return}
    if(msg.op==='launch'||(msg.op==='menu'&&row&&row.panel&&row.multi)){hideTip();setTimeout(function(){launch(msg.id,msg.y,msg.op==='menu')},10)}
  }
  try{
    var url=context.plugin.urlForResourceNamed('rail.html');
    var config=WKWebViewConfiguration.alloc().init();
    ctl=config.userContentController();
    var uid='PluginShelfBridge'+String(NSUUID.UUID().UUIDString()).split('-').join('');
    var desc=MOClassDescription.allocateDescriptionForClassWithName_superclass(uid,NSObject);
    desc.addInstanceMethodWithSelector_function('userContentController:didReceiveScriptMessage:',function(controller,message){
      if(!closed&&message.frameInfo().isMainFrame()){try{handle(message.body())}catch(e){hideTip()}}
    });
    desc.addInstanceMethodWithSelector_function('gbyStartupChanged:',onSwitchChanged);
    desc.registerClass();handler=NSClassFromString(uid).new();
    ctl.addScriptMessageHandler_name(handler,'pluginShelf');
    view=WKWebView.alloc().initWithFrame_configuration(NSMakeRect(0,0,44,40),config);
    handles.setObject_forKey(view,railKey);
    fiber.onCleanup(function(){if(!closed)cleanup()});
    fit(first,true);timer=setInterval(loop,350);
    view.loadFileURL_allowingReadAccessToURL(url,url.URLByDeletingLastPathComponent())
  }catch(e){cleanup();ui.message('无法打开插件栏，请检查安装文件');fiber.cleanup()}
}
