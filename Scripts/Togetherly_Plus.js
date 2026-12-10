(function () {
    var CFG = {
        color: true,
        time: true,
        size: true,
        contentType: true,
        headers: false,
        compactBody: false,
        maxPrintLength: 4000,
        highlight: ['plus', 'premium', 'subscri', 'owned_', 'trial', 'grant'],
        counter: true,
        ignoreTypes: ['image/', 'video/', 'audio/', 'font/'],
        showUrlParts: true,
        repairMojibake: true,
        showChanges: true,
        showPremiumSubset: true,
        maxChangesLog: 200,
        maxLogChars: 16000,
        dryRun: false,
        onlySuccessStatus: false
    };

    var t0 = Date.now();
    var url = $request.url;
    var method = $request.method;
    var reqHeaders = $request.headers;
    var hasResponse = typeof $response !== 'undefined' && $response !== null;
    var resStatus = hasResponse ? $response.status : null;
    var resHeaders = hasResponse ? $response.headers : null;
    var originalReqBody = $request.body;
    var originalResBody = hasResponse ? $response.body : null;

    var safeString = function (v) {
        if (v === null || v === undefined) return '';
        if (typeof v === 'string') return v;
        try { return String(v); } catch (e) { return ''; }
    };

    var bytesToUtf8 = function (bytes) {
        try {
            if (typeof TextDecoder !== 'undefined') {
                return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
            }
        } catch (e1) {}
        try {
            var bin = '';
            for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i] & 0xff);
            return decodeURIComponent(escape(bin));
        } catch (e2) {
            var out = '';
            for (var j = 0; j < bytes.length; j++) out += String.fromCharCode(bytes[j] & 0xff);
            return out;
        }
    };

    var stringToBytes = function (str) {
        var arr = new Uint8Array(str.length);
        for (var i = 0; i < str.length; i++) arr[i] = str.charCodeAt(i) & 0xff;
        return arr;
    };

    var repairMojibake = function (text) {
        var s = safeString(text);
        if (!s) return s;
        if (!/[ÃÂÐÑØÙ]/.test(s)) return s;
        try { return bytesToUtf8(stringToBytes(s)); } catch (e) { return s; }
    };

    var decodeBody = function (body) {
        if (body === null || body === undefined) return '';
        if (typeof body === 'string') return CFG.repairMojibake ? repairMojibake(body) : body;
        if (body instanceof Uint8Array) return bytesToUtf8(body);
        if (body instanceof ArrayBuffer) return bytesToUtf8(new Uint8Array(body));
        if (body && body.buffer instanceof ArrayBuffer && typeof body.byteLength === 'number') {
            try { return bytesToUtf8(new Uint8Array(body.buffer, body.byteOffset || 0, body.byteLength)); } catch (e1) {}
        }
        var fb = safeString(body);
        return CFG.repairMojibake ? repairMojibake(fb) : fb;
    };

    var reqBodyText = decodeBody(originalReqBody);
    var resBodyText = hasResponse ? decodeBody(originalResBody) : null;

    var getHeaderValue = function (headers, name) {
        if (!headers) return '';
        var target = name.toLowerCase();
        for (var k in headers) if (Object.prototype.hasOwnProperty.call(headers, k)) {
            if (safeString(k).toLowerCase() === target) return headers[k];
        }
        return '';
    };

    var getContentType = function (headers) {
        return safeString(getHeaderValue(headers, 'Content-Type'));
    };

    var checkIgnored = function (headers, list) {
        if (!list || !list.length || !headers) return false;
        var ct = getContentType(headers).toLowerCase();
        if (!ct) return false;
        for (var i = 0; i < list.length; i++) {
            var p = safeString(list[i]).toLowerCase();
            if (p && ct.indexOf(p) === 0) return true;
        }
        return false;
    };

    var formatSize = function (bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(2) + ' MB';
    };

    var getMethodPrefix = function (m) {
        var map = { GET: '[GET]', POST: '[POST]', PUT: '[PUT]', DELETE: '[DEL]', PATCH: '[PATCH]', HEAD: '[HEAD]', OPTIONS: '[OPT]', CONNECT: '[CON]' };
        return map[m] || '[ANY]';
    };

    var getStatusPrefix = function (s) {
        if (!s) return '';
        var c = Math.floor(s / 100);
        return c === 2 ? '[OK]' : c === 3 ? '[REDIR]' : c === 4 ? '[ERR]' : c === 5 ? '[FAIL]' : '[?]';
    };

    var formatUrlParts = function (rawUrl) {
        var m = safeString(rawUrl).match(/^(https?):\/\/([^\/\?#]+)([^\?#]*)(\?[^#]*)?(#.*)?$/i);
        if (!m) return '';
        var parts = ['scheme=' + m[1].toLowerCase(), 'host=' + m[2], 'path=' + (m[3] || '/')];
        if (m[4]) parts.push('query=' + m[4].substring(1));
        if (m[5]) parts.push('hash=' + m[5].substring(1));
        return parts.join(' ');
    };

    var stringifyValue = function (v) {
        if (v === null) return 'null';
        if (v === undefined) return 'undefined';
        if (typeof v === 'string') return JSON.stringify(v);
        if (typeof v === 'boolean' || typeof v === 'number') return String(v);
        try {
            var s = JSON.stringify(v);
            if (s === undefined) return String(v);
            return s.length > 200 ? s.substring(0, 200) + '…' : s;
        } catch (e) { return '[unserializable]'; }
    };

    var premiumKeyRegex = /^(plus|is_?plus|has_?plus|premium|is_?premium|pro|is_?pro|subscriber|is_?subscriber|vip|is_?vip|plus_platform|plus_platform_id|plus_trial_until|plus_trial_end|plus_expires|plus_expires_at|plus_expire_at|last_plus_grant_ms|subscription_?until|sub_?until|subscription_?expires|entitlement|entitlements|owned_?\w+|ad_grants|ad_rewards_date|ad_rewards_today|ad_views_date|ad_views_today|wear_ad_views|paid|is_?paid|tier|plan|membership|purchase_date|purchased|receipt|receipts|product_?id|storefront)/i;

    var setPremiumValue = function (lower, oldV) {
        if (lower === 'plus' || lower === 'is_plus' || lower === 'has_plus' ||
            lower === 'premium' || lower === 'is_premium' ||
            lower === 'subscriber' || lower === 'is_subscriber' ||
            lower === 'pro' || lower === 'is_pro' ||
            lower === 'vip' || lower === 'is_vip' ||
            lower === 'paid' || lower === 'is_paid') {
            if (typeof oldV === 'boolean') return oldV === true ? { skip: true } : { value: true };
            if (typeof oldV === 'number') return oldV === 1 ? { skip: true } : { value: 1 };
            if (typeof oldV === 'string') {
                if (oldV === 'true' || oldV === '1') return { skip: true };
                return { value: 'true' };
            }
            if (oldV === null || oldV === undefined) return { value: true };
        }
        if (lower === 'plus_platform' || lower === 'plus_platform_id') {
            if (typeof oldV === 'string' && oldV !== 'ios' && oldV !== 'apple' && oldV !== 'appstore') return { value: 'ios' };
            if (oldV === null || oldV === '') return { value: 'ios' };
        }
        if (lower === 'plus_trial_until' || lower === 'plus_trial_end' ||
            lower === 'plus_expires' || lower === 'plus_expires_at' || lower === 'plus_expire_at' ||
            lower === 'subscription_until' || lower === 'sub_until' || lower === 'subscription_expires') {
            var future = 9999999999999;
            if (typeof oldV === 'number' && oldV < future) return { value: future };
            if (oldV === null || oldV === 0) return { value: future };
        }
        if (lower === 'last_plus_grant_ms') {
            if (typeof oldV === 'number' && oldV === 0) return { value: Date.now() };
            if (oldV === null) return { value: Date.now() };
        }
        if (lower === 'ad_grants') {
            if (oldV !== null) return { value: null };
        }
        if (lower === 'ad_rewards_today' || lower === 'ad_views_today') {
            if (typeof oldV === 'number' && oldV !== 0) return { value: 0 };
        }
        if (lower === 'wear_ad_views') {
            if (oldV !== null) return { value: null };
        }
        return null;
    };

    var applyChanges = function (target, changes, path) {
        if (target === null || typeof target !== 'object') return;
        if (Array.isArray(target)) {
            for (var i = 0; i < target.length; i++) applyChanges(target[i], changes, path + '[' + i + ']');
            return;
        }
        for (var key in target) {
            if (!Object.prototype.hasOwnProperty.call(target, key)) continue;
            var lower = key.toLowerCase();
            var p = path ? path + '.' + key : key;
            var oldV = target[key];
            var res = setPremiumValue(lower, oldV);
            if (res && !res.skip) {
                if (!CFG.dryRun) target[key] = res.value;
                changes.push({ path: p, from: oldV, to: res.value });
            }
            if (target[key] !== null && typeof target[key] === 'object') {
                applyChanges(target[key], changes, p);
            }
        }
    };

    var collectPremiumFields = function (obj) {
        var out = [];
        var seen = [];
        var walk = function (o, path) {
            if (!o || typeof o !== 'object') return;
            for (var i = 0; i < seen.length; i++) if (seen[i] === o) return;
            seen.push(o);
            for (var k in o) {
                if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
                var p = path ? path + '.' + k : k;
                if (premiumKeyRegex.test(k)) out.push(p + ' = ' + stringifyValue(o[k]));
                if (o[k] && typeof o[k] === 'object') walk(o[k], p);
            }
        };
        walk(obj, '');
        return out;
    };

    var counter = '';
    if (CFG.counter) {
        try {
            var c = $persistentStore.read('spy_counter');
            c = (c && parseInt(c, 10)) ? parseInt(c, 10) + 1 : 1;
            $persistentStore.write('spy_counter', c.toString());
            counter = ' #' + c;
        } catch (e) {}
    }

    var lines = [];
    var timeStr = CFG.time ? ' [' + new Date().toISOString() + ']' : '';
    var methodPrefix = CFG.color ? getMethodPrefix(method) + ' ' : '';
    var statusPrefix = hasResponse && CFG.color ? ' ' + getStatusPrefix(resStatus) : '';

    lines.push('+---' + counter + ' [Spylog] ' + methodPrefix + method + ' ' + url + statusPrefix + timeStr);
    lines.push(hasResponse ? ('| [REQ/RES] ЗАПРОС И ОТВЕТ (статус: ' + resStatus + ')') : '| [REQ] ИСХОДЯЩИЙ ЗАПРОС');

    if (CFG.showUrlParts) {
        var up = formatUrlParts(url);
        if (up) lines.push('| URL: ' + up);
    }

    if (CFG.headers && resHeaders) {
        var hp = [];
        for (var hk in resHeaders) if (Object.prototype.hasOwnProperty.call(resHeaders, hk)) hp.push(hk + ': ' + safeString(resHeaders[hk]));
        if (hp.length) lines.push('| < Заголовки ответа: {' + hp.join('; ') + '}');
    }

    var ct = hasResponse ? getContentType(resHeaders) : '';
    if (CFG.contentType && ct) lines.push('| TYPE: ' + ct);
    if (CFG.size) {
        lines.push('| SIZE (Req): ' + formatSize(reqBodyText.length) +
                   '  (Res): ' + formatSize((resBodyText || '').length) +
                   (resBodyText && reqBodyText ? '  Δ: ' + (resBodyText.length - reqBodyText.length) : ''));
    }

    lines.push('| > Body: ' + (reqBodyText ? (function () {
        var t = reqBodyText;
        if (CFG.maxPrintLength > 0 && t.length > CFG.maxPrintLength) t = t.substring(0, CFG.maxPrintLength) + '…';
        return t;
    })() : ''));

    lines.push('|');

    var modifications = [];
    var finalResBody = originalResBody;
    var parsedOk = false;
    var obj = null;
    var parseError = '';

    var statusAllowed = !CFG.onlySuccessStatus || !resStatus || (resStatus >= 200 && resStatus < 300);

    if (hasResponse && resBodyText && statusAllowed && !checkIgnored(resHeaders, CFG.ignoreTypes)) {
        try {
            obj = JSON.parse(resBodyText);
            parsedOk = true;
        } catch (e) {
            try {
                obj = JSON.parse(resBodyText.replace(/^[0-9]+/, ''));
                parsedOk = true;
            } catch (e2) {
                parseError = e2.message || String(e2);
            }
        }
    }

    if (parsedOk && obj && typeof obj === 'object') {
        applyChanges(obj, modifications, '');
        if (!CFG.dryRun && modifications.length > 0) {
            try {
                var newBody = JSON.stringify(obj);
                finalResBody = newBody;
            } catch (e) {
                lines.push('| ⚠ serialize error: ' + (e.message || e));
            }
        }
    }

    if (CFG.showChanges) {
        if (!hasResponse) {
            lines.push('| ✏ Изменения: (нет $response)');
        } else if (!statusAllowed) {
            lines.push('| ✏ Изменения: статус ' + resStatus + ' не в разрешённом диапазоне');
        } else if (!resBodyText) {
            lines.push('| ✏ Изменения: пустое тело');
        } else if (!parsedOk) {
            lines.push('| ✏ Изменения: тело не JSON' + (parseError ? ' (' + parseError + ')' : ''));
        } else if (modifications.length === 0) {
            lines.push('| ✏ Изменения: 0 (все premium-поля уже в нужном состоянии или не найдены)');
        } else {
            lines.push('| ✏ Изменено полей: ' + modifications.length + (CFG.dryRun ? ' (dryRun)' : ''));
            var maxLog = Math.min(modifications.length, CFG.maxChangesLog);
            for (var mi = 0; mi < maxLog; mi++) {
                var ch = modifications[mi];
                lines.push('|   ' + ch.path + ': ' + stringifyValue(ch.from) + ' → ' + stringifyValue(ch.to));
            }
            if (modifications.length > maxLog) lines.push('|   ... ещё ' + (modifications.length - maxLog));
        }
    }

    if (hasResponse && CFG.showPremiumSubset && parsedOk) {
        lines.push('|');
        try {
            var subset = collectPremiumFields(obj);
            if (subset.length === 0) {
                lines.push('| < Premium-поля после правок: (не найдено)');
            } else {
                lines.push('| < Premium-поля после правок (' + subset.length + '):');
                for (var si = 0; si < subset.length; si++) lines.push('|   ' + subset[si]);
            }
        } catch (e) {
            lines.push('| < Premium-подмножество: ошибка ' + (e.message || e));
        }
    }

    if (hasResponse && CFG.showPremiumSubset && parsedOk === false) {
        var preview = resBodyText || '';
        if (CFG.maxPrintLength > 0 && preview.length > CFG.maxPrintLength) preview = preview.substring(0, CFG.maxPrintLength) + '…';
        lines.push('| < Body: ' + preview);
    }

    lines.push('| ⏱ ' + (Date.now() - t0) + ' ms');
    lines.push('+---');

    var finalLog = lines.join('\n');
    if (CFG.maxLogChars > 0 && finalLog.length > CFG.maxLogChars) {
        finalLog = finalLog.substring(0, CFG.maxLogChars) + '\n| ... (лог усечён, было ' + finalLog.length + ' символов)\n+---';
    }
    console.log(finalLog);

    if (hasResponse) {
        if (modifications.length > 0 && !CFG.dryRun) {
            $done({ body: finalResBody });
        } else {
            $done({});
        }
    } else {
        $done({});
    }
})();
