(function () {
    if (typeof $response === 'undefined' || !$response || $response.body === null || $response.body === undefined) { $done({}); return; }

    var T0 = Date.now();
    var ARG = {}; try { if (typeof $argument !== 'undefined' && $argument) ARG = JSON.parse($argument); } catch (e) {}
    var META = ['debug','logMax','maxLogBytes','futureTs','coins','ownedThemes','ownedIcons','ownedToys','ownedWear','unlockPremium','unlockAds','unlockDaily','unlockRewards','unlockBoosts','unlockOwned','fields','identify','dryRun','onlyPaths','skipPaths','maxRecords','changesMode','onlySuccessStatus','onlyIfResponseStatus','createMissing','dumpFields','urlExclude','onlyForUrls','skipIfBodyContains','persistCoins','persistKey','persistVersion','onlyUserIds','skipUserIds','autoDetect','notifyOnFirst','notifyTitle','notifyBody','notifyOnlyChanges'];

    var CFG = {
        debug: ARG.debug === true,
        logMax: typeof ARG.logMax === 'number' ? ARG.logMax : 8000,
        maxLogBytes: typeof ARG.maxLogBytes === 'number' ? ARG.maxLogBytes : 12000,
        futureTs: typeof ARG.futureTs === 'number' ? ARG.futureTs : 9999999999999,
        coins: ARG.coins !== undefined ? ARG.coins : 99999,
        ownedThemes: Array.isArray(ARG.ownedThemes) ? ARG.ownedThemes : [1,200],
        ownedIcons: Array.isArray(ARG.ownedIcons) ? ARG.ownedIcons : [1,200],
        ownedToys: Array.isArray(ARG.ownedToys) ? ARG.ownedToys : [1,100],
        ownedWear: Array.isArray(ARG.ownedWear) ? ARG.ownedWear : [1,100],
        unlockPremium: ARG.unlockPremium !== false,
        unlockAds: ARG.unlockAds !== false,
        unlockDaily: ARG.unlockDaily !== false,
        unlockRewards: ARG.unlockRewards !== false,
        unlockBoosts: ARG.unlockBoosts !== false,
        unlockOwned: ARG.unlockOwned !== false,
        fields: (ARG.fields && typeof ARG.fields === 'object' && !Array.isArray(ARG.fields)) ? ARG.fields : {},
        dryRun: ARG.dryRun === true,
        onlyPaths: Array.isArray(ARG.onlyPaths) ? ARG.onlyPaths : null,
        skipPaths: Array.isArray(ARG.skipPaths) ? ARG.skipPaths : null,
        maxRecords: typeof ARG.maxRecords === 'number' && ARG.maxRecords > 0 ? ARG.maxRecords : 1000000,
        changesMode: ARG.changesMode === 'none' ? 'none' : 'diff',
        onlySuccessStatus: ARG.onlySuccessStatus !== false,
        onlyIfResponseStatus: Array.isArray(ARG.onlyIfResponseStatus) ? ARG.onlyIfResponseStatus : null,
        createMissing: ARG.createMissing !== false,
        urlExclude: typeof ARG.urlExclude === 'string' ? ARG.urlExclude : null,
        onlyForUrls: Array.isArray(ARG.onlyForUrls) ? ARG.onlyForUrls : null,
        skipIfBodyContains: Array.isArray(ARG.skipIfBodyContains) ? ARG.skipIfBodyContains : null,
        persistCoins: ARG.persistCoins !== false,
        persistKey: typeof ARG.persistKey === 'string' ? ARG.persistKey : 'tl_coins',
        persistVersion: typeof ARG.persistVersion === 'string' ? ARG.persistVersion : 'v1',
        onlyUserIds: Array.isArray(ARG.onlyUserIds) ? ARG.onlyUserIds : null,
        skipUserIds: Array.isArray(ARG.skipUserIds) ? ARG.skipUserIds : null,
        autoDetect: ARG.autoDetect !== false,
        notifyOnFirst: ARG.notifyOnFirst === true,
        notifyTitle: typeof ARG.notifyTitle === 'string' ? ARG.notifyTitle : 'Togetherly+',
        notifyBody: typeof ARG.notifyBody === 'string' ? ARG.notifyBody : 'Активирован',
        notifyOnlyChanges: ARG.notifyOnlyChanges !== false,
        dumpFields: Array.isArray(ARG.dumpFields) ? ARG.dumpFields : ['plus','coins','ad_rewards_today','ad_views_today','last_daily_bonus_ms','last_memory_reward_ms','owned_themes','owned_icons','owned_toys','owned_wear','streak_shield_until','spa_until','sunrise_until','secrets_until'],
        identify: {
            byCollectionName: (ARG.identify && ARG.identify.byCollectionName) || 'users',
            byCollectionId: (ARG.identify && ARG.identify.byCollectionId) || '_pb_users_auth_',
            byFields: (ARG.identify && Array.isArray(ARG.identify.byFields)) ? ARG.identify.byFields : ['id','email','plus']
        }
    };

    if (CFG.urlExclude && new RegExp(CFG.urlExclude).test($request.url)) { $done({}); return; }
    if (CFG.onlyForUrls && CFG.onlyForUrls.length) {
        var urlOk = false;
        for (var ui = 0; ui < CFG.onlyForUrls.length; ui++) {
            try { if (new RegExp(CFG.onlyForUrls[ui]).test($request.url)) { urlOk = true; break; } } catch (e) {}
        }
        if (!urlOk) { $done({}); return; }
    }
    if (CFG.onlyIfResponseStatus) {
        var statusOk = false;
        for (var si = 0; si < CFG.onlyIfResponseStatus.length; si++) if (CFG.onlyIfResponseStatus[si] === $response.status) { statusOk = true; break; }
        if (!statusOk) { $done({}); return; }
    } else if (CFG.onlySuccessStatus && $response.status && ($response.status < 200 || $response.status >= 300)) {
        $done({}); return;
    }

    try {
        var vKey = CFG.persistKey + '_v';
        var vCur = $persistentStore.read(vKey) || '';
        if (vCur !== CFG.persistVersion) {
            $persistentStore.write(CFG.persistVersion, vKey);
            $persistentStore.write('0', CFG.persistKey);
        }
    } catch (e) {}

    var FUTURE = CFG.futureTs, NOW = Date.now(), changes = [], recordsSeen = 0, recordsPatched = 0, lastPatchedRecord = null, logLines = [];

    function has(o,k){return Object.prototype.hasOwnProperty.call(o,k);}
    function pushChange(p,f,t){changes.push({path:p,from:f,to:t});}
    function shouldSkip(k){ if(CFG.onlyPaths&&CFG.onlyPaths.length&&CFG.onlyPaths.indexOf(k)===-1)return true; if(CFG.skipPaths&&CFG.skipPaths.indexOf(k)!==-1)return true; return false; }
    function userIdMatches(t){ if(!t||typeof t!=='object')return false; var uid=t.id; if(CFG.onlyUserIds&&CFG.onlyUserIds.length){ if(!uid||CFG.onlyUserIds.indexOf(uid)===-1)return false; } if(CFG.skipUserIds&&CFG.skipUserIds.length){ if(uid&&CFG.skipUserIds.indexOf(uid)!==-1)return false; } return true; }

    function autoDetectOp(k) {
        if (!CFG.autoDetect) return null;
        if (/^ad_(rewards|views)_(today|date)$/i.test(k)) return k.indexOf('date') !== -1 ? { mode:'set', value:'' } : { mode:'max', value:0 };
        if (/^ad_grants$/i.test(k)) return { mode:'set', value:null };
        if (/^wear_ad_views$/i.test(k)) return { mode:'set', value:null };
        if (/^last_daily_bonus_(ms|at)$/i.test(k)) return k.indexOf('ms') !== -1 ? { mode:'max', value:0 } : { mode:'set', value:'' };
        if (/^last_memory_reward_(ms|at)$/i.test(k)) return k.indexOf('ms') !== -1 ? { mode:'max', value:0 } : { mode:'set', value:'' };
        if (/^task_rewards_(date|ids)$/i.test(k)) return { mode:'set', value:'' };
        if (/(streak_shield|spa|sunrise|secrets)_until$/i.test(k)) return { mode:'future' };
        return null;
    }

    function applyOp(t,k,op){
        if(shouldSkip(k))return;
        var exists=has(t,k), oldV=exists?t[k]:undefined;
        var isObjOp=op!==null&&typeof op==='object'&&!Array.isArray(op)&&(has(op,'mode')||has(op,'value')||has(op,'from')||has(op,'to')||has(op,'ms')||has(op,'min')||has(op,'max'));
        function setV(nv){ if(exists&&JSON.stringify(oldV)===JSON.stringify(nv))return; if(!exists&&!CFG.createMissing)return; pushChange(k,oldV,nv); t[k]=nv; }
        if(!isObjOp){setV(op);return;}
        var m=op.mode||'set';
        if(m==='keep')return;
        if(m==='set'){if(has(op,'value'))setV(op.value);return;}
        if(m==='future'){if(exists&&typeof oldV==='number'&&oldV>=FUTURE)return;setV(FUTURE);return;}
        if(m==='now'){if(exists&&typeof oldV==='number'&&oldV>0)return;setV(NOW);return;}
        if(m==='range'){var f=typeof op.from==='number'?op.from:1,to=typeof op.to==='number'?op.to:100;if(to<f)return;if(exists&&Array.isArray(oldV)&&oldV.length===(to-f+1)&&oldV[0]===f&&oldV[oldV.length-1]===to)return;var a=[];for(var i=f;i<=to;i++)a.push(i);setV(a);return;}
        if(m==='empty'){if(exists&&Array.isArray(oldV)&&oldV.length===0)return;setV([]);return;}
        if(m==='append'){if(!has(op,'value'))return;var ta=Array.isArray(op.value)?op.value:[op.value],cur=exists&&Array.isArray(oldV)?oldV.slice():[],added=false;for(var j=0;j<ta.length;j++)if(cur.indexOf(ta[j])===-1){cur.push(ta[j]);added=true;}if(!added&&exists)return;setV(cur);return;}
        if(m==='merge'){if(!has(op,'value'))return;var mv=Array.isArray(op.value)?op.value:[op.value],mc=exists&&Array.isArray(oldV)?oldV.slice():[],madded=false;for(var mi=0;mi<mv.length;mi++)if(mc.indexOf(mv[mi])===-1){mc.push(mv[mi]);madded=true;}if(!madded&&exists)return;setV(mc);return;}
        if(m==='min'){if(!has(op,'value'))return;if(exists&&typeof oldV==='number'&&oldV>=op.value)return;setV(op.value);return;}
        if(m==='max'){if(!has(op,'value'))return;if(exists&&typeof oldV==='number'&&oldV<=op.value)return;setV(op.value);return;}
        if(m==='if-null'){if(!has(op,'value'))return;if(exists&&oldV!==null)return;setV(op.value);return;}
        if(m==='if-empty'){if(!has(op,'value'))return;var em=!exists||oldV===null||oldV===undefined||oldV===''||(Array.isArray(oldV)&&oldV.length===0)||(typeof oldV==='object'&&!Array.isArray(oldV)&&Object.keys(oldV).length===0);if(!em)return;setV(op.value);return;}
        if(m==='if-absent'){if(!has(op,'value'))return;if(exists)return;pushChange(k,undefined,op.value);t[k]=op.value;return;}
        if(m==='invert'){if(!exists||typeof oldV!=='boolean')return;setV(!oldV);return;}
        if(m==='clamp'){if(!exists||typeof oldV!=='number')return;var lo=typeof op.min==='number'?op.min:oldV,hi=typeof op.max==='number'?op.max:oldV;var cl=Math.min(Math.max(oldV,lo),hi);if(cl===oldV)return;setV(cl);return;}
        if(m==='relative'){var ms=typeof op.ms==='number'?op.ms:86400000;setV(NOW+ms);return;}
        if(m==='persist-min'){var stored=0;try{stored=parseInt($persistentStore.read(CFG.persistKey)||'0',10)||0;}catch(e){}var tv=Math.max(stored,typeof op.value==='number'?op.value:0);if(exists&&typeof oldV==='number'&&oldV>=tv)return;setV(tv);return;}
    }

    var ops={};
    if(CFG.unlockPremium){ops.plus={mode:'set',value:true};ops.plus_platform={mode:'set',value:'ios'};ops.plus_trial_until={mode:'future'};ops.last_plus_grant_ms={mode:'now'};}
    if(CFG.unlockAds){ops.ad_rewards_today={mode:'max',value:0};ops.ad_views_today={mode:'max',value:0};ops.ad_rewards_date={mode:'set',value:''};ops.ad_views_date={mode:'set',value:''};ops.ad_grants={mode:'set',value:null};ops.wear_ad_views={mode:'set',value:null};}
    if(CFG.unlockDaily){ops.last_daily_bonus_ms={mode:'max',value:0};ops.last_daily_bonus_at={mode:'set',value:''};}
    if(CFG.unlockRewards){ops.last_memory_reward_ms={mode:'max',value:0};ops.last_memory_reward_at={mode:'set',value:''};ops.task_rewards_date={mode:'set',value:''};ops.task_rewards_ids={mode:'set',value:''};}
    if(CFG.unlockBoosts){ops.streak_shield_until={mode:'future'};ops.spa_until={mode:'future'};ops.sunrise_until={mode:'future'};ops.secrets_until={mode:'future'};ops.mute_until={mode:'max',value:0};}
    if(CFG.unlockOwned){ops.owned_themes={mode:'range',from:CFG.ownedThemes[0],to:CFG.ownedThemes[1]};ops.owned_icons={mode:'range',from:CFG.ownedIcons[0],to:CFG.ownedIcons[1]};ops.owned_toys={mode:'range',from:CFG.ownedToys[0],to:CFG.ownedToys[1]};ops.owned_wear={mode:'range',from:CFG.ownedWear[0],to:CFG.ownedWear[1]};ops.owned_features={mode:'empty'};}

    for(var ak in ARG){if(!has(ARG,ak))continue;if(META.indexOf(ak)!==-1)continue;if(ak.indexOf('.')!==-1)continue;ops[ak]=ARG[ak];}
    for(var fk in CFG.fields){if(!has(CFG.fields,fk))continue;ops[fk]=CFG.fields[fk];}
    if(CFG.coins!==undefined&&CFG.coins!==null&&!has(ops,'coins')){
        if(typeof CFG.coins==='number')ops.coins={mode:'persist-min',value:CFG.coins};
        else if(typeof CFG.coins==='object')ops.coins=CFG.coins;
    }

    var OPKEYS=[];for(var ok2 in ops)if(has(ops,ok2))OPKEYS.push(ok2);
    function isUserRecord(t){if(!t||typeof t!=='object')return false;if(t.collectionName===CFG.identify.byCollectionName)return true;if(t.collectionId===CFG.identify.byCollectionId)return true;if(CFG.identify.byFields&&CFG.identify.byFields.length){var all=true;for(var i=0;i<CFG.identify.byFields.length;i++)if(!has(t,CFG.identify.byFields[i])){all=false;break;}if(all)return true;}return false;}
    function patchRecord(t){
        if(!userIdMatches(t))return;
        for(var i=0;i<OPKEYS.length;i++){var k=OPKEYS[i];try{applyOp(t,k,ops[k]);}catch(e){if(CFG.debug)logLines.push('| op error '+k+': '+e);}}
        if(CFG.autoDetect){
            for(var kk in t){if(!has(t,kk))continue;if(shouldSkip(kk))continue;if(has(ops,kk))continue;var ad=autoDetectOp(kk);if(ad){try{applyOp(t,kk,ad);}catch(e){}}}
        }
    }
    function walk(t){if(!t||typeof t!=='object')return;if(Array.isArray(t)){for(var i=0;i<t.length;i++)walk(t[i]);return;}if(isUserRecord(t)){recordsSeen++;if(recordsPatched<CFG.maxRecords){patchRecord(t);recordsPatched++;lastPatchedRecord=t;}}for(var k in t){if(!has(t,k))continue;if(t[k]&&typeof t[k]==='object')walk(t[k]);}}

    var raw=$response.body,text='';
    if(typeof raw==='string')text=raw;
    else{try{var u8;if(raw instanceof Uint8Array)u8=raw;else if(raw instanceof ArrayBuffer)u8=new Uint8Array(raw);else if(raw&&raw.buffer instanceof ArrayBuffer)u8=new Uint8Array(raw.buffer,raw.byteOffset||0,raw.byteLength);if(u8){try{text=new TextDecoder('utf-8').decode(u8);}catch(e){var bin='';for(var bi=0;bi<u8.length;bi++)bin+=String.fromCharCode(u8[bi]&0xff);text=decodeURIComponent(escape(bin));}}}catch(e){$done({});return;}}
    if(!text){$done({});return;}
    if(CFG.skipIfBodyContains){for(var sk=0;sk<CFG.skipIfBodyContains.length;sk++){try{if(text.indexOf(CFG.skipIfBodyContains[sk])!==-1){$done({});return;}}catch(e){}}}
    text=text.replace(/^\uFEFF/,'').replace(/^\s+/,'').replace(/^\)\]\}',?\s*/,'').replace(/^while\s*\(\s*1\s*\)\s*;?\s*/,'');

    var obj;
    try{obj=JSON.parse(text);}catch(e){try{obj=JSON.parse(text.replace(/^[0-9]+\s*/,''));}catch(e2){
        if(CFG.debug){var ct=($response.headers&&($response.headers['Content-Type']||$response.headers['content-type']))||'?';console.log('+--- Togetherly (response)\n| '+$request.method+' '+$request.url+'\n| non-json type='+ct+' len='+text.length+'\n| preview: '+text.substring(0,200)+'\n+---');}
        $done({});return;}}
    if(!obj||typeof obj!=='object'){$done({});return;}

    try{walk(obj);}catch(e){if(CFG.debug)logLines.push('| walk error: '+e);}

    if(lastPatchedRecord&&CFG.persistCoins&&has(ops,'coins')&&has(lastPatchedRecord,'coins')&&typeof lastPatchedRecord.coins==='number'){
        try{$persistentStore.write(String(lastPatchedRecord.coins),CFG.persistKey);}catch(e){}
    }

    if(CFG.notifyOnFirst&&changes.length>0&&(!CFG.notifyOnlyChanges||changes.length>0)){
        try{
            var nKey=CFG.persistKey+'_notified_'+CFG.persistVersion;
            if(!$persistentStore.read(nKey)){
                $persistentStore.write('1',nKey);
                $notification.post(CFG.notifyTitle,CFG.notifyBody,'Изменений: '+changes.length);
            }
        }catch(e){}
    }

    if(CFG.debug){
        function dv(v){if(v===null)return'null';if(v===undefined)return'undefined';if(Array.isArray(v)){if(v.length===0)return'[]';if(v.length>10)return'['+v.length+': '+JSON.stringify(v.slice(0,3))+'…'+JSON.stringify(v.slice(-1))+']';return JSON.stringify(v);}if(typeof v==='number'){if(v===FUTURE)return'∞';if(v>1e12&&v<1e13){try{return v+' ('+new Date(v).toISOString().replace('T',' ').substring(0,19)+')';}catch(e){return String(v);}}return String(v);}if(typeof v==='object'){try{var s=JSON.stringify(v);return s.length>100?s.substring(0,100)+'…':s;}catch(e){return'[obj]';}}var str=String(v);return str.length>100?str.substring(0,100)+'…':str;}
        var lines=[];lines.push('+--- Togetherly (response)');lines.push('| '+$request.method+' '+$request.url);lines.push('| status='+$response.status+'  records='+recordsPatched+'/'+recordsSeen+'  changes='+changes.length+'  time='+(Date.now()-T0)+'ms'+(CFG.dryRun?'  [dry-run]':''));
        if(CFG.changesMode!=='none'){if(changes.length===0)lines.push('| (no changes)');else{var ml=Math.min(changes.length,300);for(var ci=0;ci<ml;ci++){var ch=changes[ci];lines.push('|   '+ch.path+': '+dv(ch.from)+' → '+dv(ch.to));}if(changes.length>ml)lines.push('|   ... +'+(changes.length-ml)+' more');}}
        if(lastPatchedRecord&&CFG.dumpFields.length>0){lines.push('| SNAPSHOT:');for(var di=0;di<CFG.dumpFields.length;di++){var fn=CFG.dumpFields[di];if(!has(lastPatchedRecord,fn))continue;lines.push('|   '+fn+' = '+dv(lastPatchedRecord[fn]));}}
        if(CFG.persistCoins){var ps='0';try{ps=$persistentStore.read(CFG.persistKey)||'0';}catch(e){}lines.push('| persist['+CFG.persistKey+'] = '+ps+'  ver='+CFG.persistVersion);}
        lines.push('+---');var ls=lines.join('\n');
        if(CFG.maxLogBytes>0&&ls.length>CFG.maxLogBytes)ls=ls.substring(0,CFG.maxLogBytes)+'\n| ...truncated (bytes)\n+---';
        if(CFG.logMax>0&&ls.length>CFG.logMax)ls=ls.substring(0,CFG.logMax)+'\n| ...truncated\n+---';
        console.log(ls);
    }

    if(changes.length>0&&!CFG.dryRun){try{$done({body:JSON.stringify(obj)});}catch(e){$done({});}}else{$done({});}
})();
