const TOKEN_REFRESH_BEFORE_EXPIRY = 3 * 60;
const MAX_SSML_BYTES = 8 * 1024;
const MAX_SINGLE_PAUSE_MS = 5000;
const MAX_TOTAL_PAUSE_MS = 30000;
const MAX_DIRECTIVES = 50;

let tokenInfo = {
    endpoint: null,
    token: null,
    expiredAt: null
};

export default {
    async fetch(request, env, ctx) {
        return handleRequest(request, env);
    }
};

async function handleRequest(request, env) {
    if (request.method === "OPTIONS") {
        return handleOptions(request);
    }

    const requestUrl = new URL(request.url);
    const path = requestUrl.pathname;

    if (path === "/v1/audio/transcriptions") {
        try {
            return await handleAudioTranscription(request, env);
        } catch (error) {
            console.error("Audio transcription error:", error);
            return jsonError(error.message || "语音转录处理失败", 500, "transcription_error");
        }
    }

    if (path === "/v1/audio/speech") {
        try {
            const contentType = request.headers.get("content-type") || "";
            if (contentType.includes("multipart/form-data")) {
                return await handleFileUpload(request);
            }

            const requestBody = await request.json();
            const {
                input = "",
                ssml = "",
                inputMode = "text",
                voice = "zh-CN-XiaoxiaoNeural",
                speed = "1.0",
                volume = "0",
                pitch = "0",
                style = "general"
            } = requestBody;

            if (inputMode === "ssml" || (ssml && ssml.trim())) {
                const rawSsml = (ssml || input || "").trim();
                return await synthesizeRawSsml(rawSsml, voice);
            }

            const { rate, numPitch, numVolume } = normalizeProsodyParams(speed, pitch, volume);
            return await getVoice(
                input,
                voice,
                formatRate(rate),
                formatPitch(numPitch),
                formatVolume(numVolume),
                style,
                "audio-24khz-48kbitrate-mono-mp3"
            );
        } catch (error) {
            console.error("Error:", error);
            return jsonError(error.message || "语音合成失败", 500, "edge_tts_error");
        }
    }

    // 托管静态前端资源（public/index.html、css、js、images）
    if (env && env.ASSETS) {
        const assetRes = await env.ASSETS.fetch(request);
        if (assetRes.status !== 404) {
            const headers = new Headers(assetRes.headers);
            Object.entries(makeCORSHeaders()).forEach(([k, v]) => headers.set(k, v));
            return new Response(assetRes.body, {
                status: assetRes.status,
                statusText: assetRes.statusText,
                headers
            });
        }
    }

    return new Response("Not Found", { status: 404, headers: makeCORSHeaders() });
}

function normalizeProsodyParams(speed, pitch, volume) {
    const parsedSpeed = Number.isFinite(parseFloat(speed)) ? parseFloat(speed) : 1.0;
    const parsedPitch = Number.isFinite(parseFloat(pitch)) ? parseFloat(pitch) : 0;
    const parsedVolume = Number.isFinite(parseFloat(volume)) ? parseFloat(volume) : 0;

    return {
        rate: Math.round((parsedSpeed - 1.0) * 100),
        numPitch: Math.round(parsedPitch),
        numVolume: Math.round(parsedVolume * 100)
    };
}

function formatRate(rate) {
    return rate >= 0 ? `+${rate}%` : `${rate}%`;
}

function formatPitch(pitch) {
    return pitch >= 0 ? `+${pitch}Hz` : `${pitch}Hz`;
}

function formatVolume(volume) {
    return volume >= 0 ? `+${volume}%` : `${volume}%`;
}

function jsonError(message, status = 400, code = "api_error", param = null) {
    return new Response(JSON.stringify({
        error: {
            message,
            type: status >= 500 ? "api_error" : "invalid_request_error",
            param,
            code
        }
    }), {
        status,
        headers: {
            "Content-Type": "application/json",
            ...makeCORSHeaders()
        }
    });
}

async function handleOptions(request) {
    return new Response(null, {
        status: 204,
        headers: {
            ...makeCORSHeaders(),
            "Access-Control-Allow-Methods": "GET,HEAD,POST,OPTIONS",
            "Access-Control-Allow-Headers": request.headers.get("Access-Control-Request-Headers") || "Content-Type, Authorization, x-api-key"
        }
    });
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function optimizedTextSplit(text, maxChunkSize = 1500) {
    const chunks = [];
    const sentences = text.split(/([。！？!?；;\n]+)/);
    let currentChunk = "";

    for (let i = 0; i < sentences.length; i += 2) {
        const body = (sentences[i] || "").trim();
        const punct = (sentences[i + 1] || "").trim();
        const unit = `${body}${punct}`.trim();
        if (!unit) continue;

        if (unit.length > maxChunkSize) {
            if (currentChunk) {
                chunks.push(currentChunk.trim());
                currentChunk = "";
            }
            for (let j = 0; j < unit.length; j += maxChunkSize) {
                chunks.push(unit.slice(j, j + maxChunkSize));
            }
        } else if ((currentChunk + unit).length > maxChunkSize) {
            if (currentChunk) {
                chunks.push(currentChunk.trim());
            }
            currentChunk = unit;
        } else {
            currentChunk += unit;
        }
    }

    if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
    }

    return chunks.filter(chunk => chunk.length > 0);
}

async function processBatchedAudioChunks(chunks, voiceName, rate, pitch, volume, style, outputFormat, batchSize = 3, delayMs = 800) {
    const audioChunks = [];

    for (let i = 0; i < chunks.length; i += batchSize) {
        const batch = chunks.slice(i, i + batchSize);
        const batchPromises = batch.map(async (chunk, index) => {
            if (index > 0) {
                await delay(index * 200);
            }
            return await getAudioChunk(chunk, voiceName, rate, pitch, volume, style, outputFormat);
        });

        const batchResults = await Promise.all(batchPromises);
        audioChunks.push(...batchResults);

        if (i + batchSize < chunks.length) {
            await delay(delayMs);
        }
    }

    return audioChunks;
}

async function getVoice(text, voiceName = "zh-CN-XiaoxiaoNeural", rate = "+0%", pitch = "+0Hz", volume = "+0%", style = "general", outputFormat = "audio-24khz-48kbitrate-mono-mp3") {
    const cleanText = String(text || "").trim();
    if (!cleanText) {
        throw new Error("文本内容为空");
    }

    if (cleanText.length <= 1500) {
        const audioBlob = await getAudioChunk(cleanText, voiceName, rate, pitch, volume, style, outputFormat);
        return new Response(audioBlob, {
            headers: {
                "Content-Type": "audio/mpeg",
                ...makeCORSHeaders()
            }
        });
    }

    const chunks = optimizedTextSplit(cleanText, 1500);
    if (chunks.length > 40) {
        throw new Error(`文本过长，分块数量(${chunks.length})超过限制。请缩短文本或分批处理。`);
    }

    const audioChunks = await processBatchedAudioChunks(
        chunks,
        voiceName,
        rate,
        pitch,
        volume,
        style,
        outputFormat,
        3,
        800
    );

    const concatenatedAudio = new Blob(audioChunks, { type: "audio/mpeg" });
    return new Response(concatenatedAudio, {
        headers: {
            "Content-Type": "audio/mpeg",
            ...makeCORSHeaders()
        }
    });
}

async function synthesizeRawSsml(rawSsml, fallbackVoice = "zh-CN-XiaoxiaoNeural", outputFormat = "audio-24khz-48kbitrate-mono-mp3") {
    if (!rawSsml) {
        throw new Error("SSML 内容不能为空");
    }

    const byteLength = new TextEncoder().encode(rawSsml).length;
    if (byteLength > MAX_SSML_BYTES) {
        throw new Error(`SSML 大小超过限制（最大 ${MAX_SSML_BYTES / 1024}KB）`);
    }

    if (!rawSsml.includes("<speak") || !rawSsml.includes("</speak>")) {
        throw new Error("无效的 SSML 格式：必须包含 <speak>...</speak> 根节点");
    }

    let finalSsml = rawSsml;
    if (!/<voice\b/i.test(finalSsml)) {
        finalSsml = finalSsml.replace(
            /<speak([^>]*)>/i,
            `<speak$1><voice name="${escapeXmlAttr(fallbackVoice)}">`
        ).replace(/<\/speak>/i, "</voice></speak>");
    }

    const endpoint = await getEndpoint();
    const url = `https://${endpoint.r}.tts.speech.microsoft.com/cognitiveservices/v1`;

    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Authorization": endpoint.t,
            "Content-Type": "application/ssml+xml",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36 Edg/127.0.0.0",
            "X-Microsoft-OutputFormat": outputFormat
        },
        body: finalSsml
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`SSML 合成失败 (${response.status}): ${errorText}`);
    }

    const audioBlob = await response.blob();
    return new Response(audioBlob, {
        headers: {
            "Content-Type": "audio/mpeg",
            ...makeCORSHeaders()
        }
    });
}

async function getAudioChunk(text, voiceName, rate, pitch, volume, style, outputFormat = "audio-24khz-48kbitrate-mono-mp3", maxRetries = 3) {
    const retryDelay = 500;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            const endpoint = await getEndpoint();
            const url = `https://${endpoint.r}.tts.speech.microsoft.com/cognitiveservices/v1`;

            let workingText = text;
            let trailingPauseMs = 0;
            const trailingMatch = workingText.match(/\[(\d+)\]\s*$/);
            if (trailingMatch) {
                trailingPauseMs = Math.min(parseInt(trailingMatch[1], 10), MAX_SINGLE_PAUSE_MS);
                workingText = workingText.replace(trailingMatch[0], "");
            }

            if (!workingText.trim() && trailingPauseMs === 0) {
                throw new Error("文本块为空");
            }

            if (workingText.length > 2000) {
                throw new Error(`文本块过长: ${workingText.length} 字符，最大支持2000字符`);
            }

            const ssmlBody = buildSsmlFromDirectives(workingText, voiceName, rate, pitch, volume, style, trailingPauseMs);

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Authorization": endpoint.t,
                    "Content-Type": "application/ssml+xml",
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36 Edg/127.0.0.0",
                    "X-Microsoft-OutputFormat": outputFormat
                },
                body: ssmlBody
            });

            if (!response.ok) {
                const errorText = await response.text();
                if (response.status === 429 && attempt < maxRetries) {
                    await delay(retryDelay * (attempt + 1));
                    continue;
                }
                if (response.status >= 500 && attempt < maxRetries) {
                    await delay(retryDelay * (attempt + 1));
                    continue;
                }
                throw new Error(`Edge TTS API错误: ${response.status} ${errorText}`);
            }

            return await response.blob();
        } catch (error) {
            if (attempt === maxRetries) {
                throw new Error(`音频生成失败（已重试${maxRetries}次）: ${error.message}`);
            }
            if (error.message.includes("fetch") || error.message.includes("network")) {
                await delay(retryDelay * (attempt + 1));
                continue;
            }
            throw error;
        }
    }
}

function escapeXmlText(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function escapeXmlAttr(value) {
    return escapeXmlText(value);
}

/**
 * 解析行内语音指令：
 * - [pause], [pause:500ms], [pause:1.5s], [pause:weak|medium|strong|x-weak|x-strong]
 * - [emphasis:level]text[/emphasis]
 * - [rate:val]text[/rate], [pitch:val]text[/pitch], [volume:val]text[/volume]
 * - [style:name]text[/style], [style:name:degree]text[/style]
 * - [say-as:interpretAs]text[/say-as]
 * - [sub:alias]text[/sub]
 */
function parseInlineDirectivesToSsml(input) {
    let directiveCount = 0;
    let totalPauseMs = 0;

    function addPause(ms) {
        const clamped = Math.min(Math.max(0, ms), MAX_SINGLE_PAUSE_MS);
        if (totalPauseMs + clamped > MAX_TOTAL_PAUSE_MS) {
            const allowed = Math.max(0, MAX_TOTAL_PAUSE_MS - totalPauseMs);
            totalPauseMs += allowed;
            return allowed;
        }
        totalPauseMs += clamped;
        return clamped;
    }

    function parsePauseArg(rawArg) {
        if (!rawArg) return `<break strength="medium" />`;
        const val = rawArg.trim().toLowerCase();

        if (/^\d+(\.\d+)?ms$/.test(val)) {
            const ms = addPause(parseFloat(val));
            return `<break time="${Math.round(ms)}ms" />`;
        }
        if (/^\d+(\.\d+)?s$/.test(val)) {
            const ms = addPause(parseFloat(val) * 1000);
            return `<break time="${Math.round(ms)}ms" />`;
        }
        if (/^\d+$/.test(val)) {
            const ms = addPause(parseInt(val, 10));
            return `<break time="${Math.round(ms)}ms" />`;
        }
        if (["x-weak", "weak", "medium", "strong", "x-strong", "none"].includes(val)) {
            return `<break strength="${val}" />`;
        }
        return null;
    }

    function transformSegment(segment) {
        let out = "";
        let cursor = 0;

        while (cursor < segment.length) {
            const openIdx = segment.indexOf("[", cursor);
            if (openIdx === -1) {
                out += escapeXmlText(segment.slice(cursor));
                break;
            }

            if (openIdx > cursor) {
                out += escapeXmlText(segment.slice(cursor, openIdx));
            }

            const closeBracketIdx = segment.indexOf("]", openIdx + 1);
            if (closeBracketIdx === -1) {
                out += escapeXmlText(segment.slice(openIdx));
                break;
            }

            const tagInner = segment.slice(openIdx + 1, closeBracketIdx);

            // 自闭合 [pause] 或 [pause:xxx]
            if (/^pause(?::(.+))?$/i.test(tagInner)) {
                const match = tagInner.match(/^pause(?::(.+))?$/i);
                const breakXml = parsePauseArg(match[1]);
                if (breakXml && directiveCount < MAX_DIRECTIVES) {
                    directiveCount++;
                    out += breakXml;
                } else {
                    out += escapeXmlText(segment.slice(openIdx, closeBracketIdx + 1));
                }
                cursor = closeBracketIdx + 1;
                continue;
            }

            // 配对标签 [name:arg]content[/name]
            const tagNameMatch = tagInner.match(/^(emphasis|rate|pitch|volume|style|say-as|sub):(.+)$/i);
            if (tagNameMatch) {
                const tagName = tagNameMatch[1].toLowerCase();
                const tagArg = tagNameMatch[2].trim();
                const closeTag = `[/${tagName}]`;
                const closeIdx = findMatchingCloseTag(segment, closeBracketIdx + 1, tagName);

                if (closeIdx !== -1 && directiveCount < MAX_DIRECTIVES) {
                    const innerContent = segment.slice(closeBracketIdx + 1, closeIdx);
                    const rendered = renderPairedDirective(tagName, tagArg, innerContent);
                    if (rendered !== null) {
                        directiveCount++;
                        out += rendered;
                        cursor = closeIdx + closeTag.length;
                        continue;
                    }
                }
            }

            // 未闭合或非法标签，原样保留为文本
            out += escapeXmlText(segment.slice(openIdx, closeBracketIdx + 1));
            cursor = closeBracketIdx + 1;
        }

        return out;
    }

    function findMatchingCloseTag(str, startIndex, tagName) {
        const openPrefix = `[${tagName}`;
        const closeToken = `[/${tagName}]`;
        let depth = 1;
        let pos = startIndex;

        while (pos < str.length) {
            const nextOpen = str.indexOf(openPrefix, pos);
            const nextClose = str.indexOf(closeToken, pos);

            if (nextClose === -1) return -1;

            if (nextOpen !== -1 && nextOpen < nextClose) {
                const afterChar = str[nextOpen + openPrefix.length];
                if (afterChar === ":" || afterChar === "]") {
                    depth++;
                }
                pos = nextOpen + openPrefix.length;
            } else {
                depth--;
                if (depth === 0) return nextClose;
                pos = nextClose + closeToken.length;
            }
        }
        return -1;
    }

    function renderPairedDirective(tagName, tagArg, innerContent) {
        const innerXml = transformSegment(innerContent);

        switch (tagName) {
            case "emphasis": {
                const level = tagArg.toLowerCase();
                if (!["reduced", "moderate", "strong", "x-strong", "none"].includes(level)) return null;
                return `<emphasis level="${escapeXmlAttr(level)}">${innerXml}</emphasis>`;
            }
            case "rate": {
                if (!/^(x-slow|slow|medium|fast|x-fast|[+-]?\d+(\.\d+)?%)$/i.test(tagArg)) return null;
                return `<prosody rate="${escapeXmlAttr(tagArg)}">${innerXml}</prosody>`;
            }
            case "pitch": {
                if (!/^(x-low|low|medium|high|x-high|[+-]?\d+(\.\d+)?(Hz|%|st))$/i.test(tagArg)) return null;
                return `<prosody pitch="${escapeXmlAttr(tagArg)}">${innerXml}</prosody>`;
            }
            case "volume": {
                if (!/^(silent|x-soft|soft|medium|loud|x-loud|[+-]?\d+(\.\d+)?dB)$/i.test(tagArg)) return null;
                return `<prosody volume="${escapeXmlAttr(tagArg)}">${innerXml}</prosody>`;
            }
            case "style": {
                const parts = tagArg.split(":");
                const styleName = (parts[0] || "").trim();
                if (!styleName) return null;
                let degreeAttr = "";
                if (parts[1] !== undefined) {
                    const deg = parseFloat(parts[1]);
                    if (!Number.isFinite(deg) || deg < 0.01 || deg > 2.0) return null;
                    degreeAttr = ` styledegree="${deg}"`;
                }
                return `<mstts:express-as style="${escapeXmlAttr(styleName)}"${degreeAttr}>${innerXml}</mstts:express-as>`;
            }
            case "say-as": {
                const interpretAs = tagArg.toLowerCase();
                if (!["digits", "telephone", "date", "time", "characters", "spell-out", "cardinal", "ordinal"].includes(interpretAs)) {
                    return null;
                }
                return `<say-as interpret-as="${escapeXmlAttr(interpretAs)}">${innerXml}</say-as>`;
            }
            case "sub": {
                if (!tagArg) return null;
                return `<sub alias="${escapeXmlAttr(tagArg)}">${innerXml}</sub>`;
            }
            default:
                return null;
        }
    }

    return transformSegment(input);
}

function buildSsmlFromDirectives(text, voiceName, rate, pitch, volume, style, trailingPauseMs = 0) {
    const parsedInner = parseInlineDirectivesToSsml(text);
    const trailingBreak = trailingPauseMs > 0 ? `<break time="${trailingPauseMs}ms" />` : "";

    return `<speak xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="http://www.w3.org/2001/mstts" version="1.0" xml:lang="zh-CN">
                <voice name="${escapeXmlAttr(voiceName)}">
                    <mstts:express-as style="${escapeXmlAttr(style)}" styledegree="2.0" role="default">
                        <prosody rate="${escapeXmlAttr(rate)}" pitch="${escapeXmlAttr(pitch)}" volume="${escapeXmlAttr(volume)}">${parsedInner}</prosody>
                    </mstts:express-as>
                    ${trailingBreak}
                </voice>
            </speak>`;
}

async function getEndpoint() {
    const now = Date.now() / 1000;

    if (tokenInfo.token && tokenInfo.expiredAt && now < tokenInfo.expiredAt - TOKEN_REFRESH_BEFORE_EXPIRY) {
        return tokenInfo.endpoint;
    }

    const endpointUrl = "https://dev.microsofttranslator.com/apps/endpoint?api-version=1.0";
    const clientId = crypto.randomUUID().replace(/-/g, "");

    try {
        const response = await fetch(endpointUrl, {
            method: "POST",
            headers: {
                "Accept-Language": "zh-Hans",
                "X-ClientVersion": "4.0.530a 5fe1dc6c",
                "X-UserId": "0f04d16a175c411e",
                "X-HomeGeographicRegion": "zh-Hans-CN",
                "X-ClientTraceId": clientId,
                "X-MT-Signature": await sign(endpointUrl),
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36 Edg/127.0.0.0",
                "Content-Type": "application/json; charset=utf-8",
                "Content-Length": "0",
                "Accept-Encoding": "gzip"
            }
        });

        if (!response.ok) {
            throw new Error(`获取endpoint失败: ${response.status}`);
        }

        const data = await response.json();
        const jwt = data.t.split(".")[1];
        const decodedJwt = JSON.parse(atob(jwt));

        tokenInfo = {
            endpoint: data,
            token: data.t,
            expiredAt: decodedJwt.exp
        };

        return data;
    } catch (error) {
        console.error("获取endpoint失败:", error);
        if (tokenInfo.token) {
            return tokenInfo.endpoint;
        }
        throw error;
    }
}

function makeCORSHeaders() {
    return {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,HEAD,POST,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, x-api-key",
        "Access-Control-Max-Age": "86400"
    };
}

async function hmacSha256(key, data) {
    const cryptoKey = await crypto.subtle.importKey(
        "raw",
        key,
        { name: "HMAC", hash: { name: "SHA-256" } },
        false,
        ["sign"]
    );
    const signature = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(data));
    return new Uint8Array(signature);
}

async function base64ToBytes(base64) {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

async function bytesToBase64(bytes) {
    return btoa(String.fromCharCode.apply(null, bytes));
}

function uuid() {
    return crypto.randomUUID().replace(/-/g, "");
}

async function sign(urlStr) {
    const url = urlStr.split("://")[1];
    const encodedUrl = encodeURIComponent(url);
    const uuidStr = uuid();
    const formattedDate = dateFormat();
    const bytesToSign = `MSTranslatorAndroidApp${encodedUrl}${formattedDate}${uuidStr}`.toLowerCase();
    const decode = await base64ToBytes("oik6PdDdMnOXemTbwvMn9de/h9lFnfBaCWbGMMZqqoSaQaqUOqjVGm5NqsmjcBI1x+sS9ugjB55HEJWRiFXYFw==");
    const signData = await hmacSha256(decode, bytesToSign);
    const signBase64 = await bytesToBase64(signData);
    return `MSTranslatorAndroidApp::${signBase64}::${formattedDate}::${uuidStr}`;
}

function dateFormat() {
    const formattedDate = (new Date()).toUTCString().replace(/GMT/, "").trim() + " GMT";
    return formattedDate.toLowerCase();
}

async function handleFileUpload(request) {
    const formData = await request.formData();
    const file = formData.get("file");
    const voice = formData.get("voice") || "zh-CN-XiaoxiaoNeural";
    const speed = formData.get("speed") || "1.0";
    const volume = formData.get("volume") || "0";
    const pitch = formData.get("pitch") || "0";
    const style = formData.get("style") || "general";

    if (!file) {
        return jsonError("未找到上传的文件", 400, "missing_file", "file");
    }

    if (!file.type.includes("text/") && !file.name.toLowerCase().endsWith(".txt")) {
        return jsonError("不支持的文件类型，请上传txt文件", 400, "invalid_file_type", "file");
    }

    if (file.size > 500 * 1024) {
        return jsonError("文件大小超过限制（最大500KB）", 400, "file_too_large", "file");
    }

    const text = await file.text();
    if (!text.trim()) {
        return jsonError("文件内容为空", 400, "empty_file", "file");
    }

    if (text.length > 10000) {
        return jsonError("文本内容过长（最大10000字符）", 400, "text_too_long", "file");
    }

    const { rate, numPitch, numVolume } = normalizeProsodyParams(speed, pitch, volume);
    return await getVoice(
        text,
        voice,
        formatRate(rate),
        formatPitch(numPitch),
        formatVolume(numVolume),
        style,
        "audio-24khz-48kbitrate-mono-mp3"
    );
}

async function handleAudioTranscription(request, env) {
    if (request.method !== "POST") {
        return jsonError("只支持POST方法", 405, "method_not_allowed", "method");
    }

    const contentType = request.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
        return jsonError("请求必须使用multipart/form-data格式", 400, "invalid_content_type", "content-type");
    }

    const formData = await request.formData();
    const audioFile = formData.get("file");
    const customToken = formData.get("token");

    if (!audioFile) {
        return jsonError("未找到音频文件", 400, "missing_file", "file");
    }

    if (audioFile.size > 10 * 1024 * 1024) {
        return jsonError("音频文件大小不能超过10MB", 400, "file_too_large", "file");
    }

    const allowedTypes = [
        "audio/mpeg", "audio/mp3", "audio/wav", "audio/m4a", "audio/flac", "audio/aac",
        "audio/ogg", "audio/webm", "audio/amr", "audio/3gpp"
    ];

    const isValidType = allowedTypes.some(type =>
        audioFile.type.includes(type) ||
        audioFile.name.toLowerCase().match(/\.(mp3|wav|m4a|flac|aac|ogg|webm|amr|3gp)$/i)
    );

    if (!isValidType) {
        return jsonError("不支持的音频文件格式，请上传mp3、wav、m4a、flac、aac、ogg、webm、amr或3gp格式的文件", 400, "invalid_file_type", "file");
    }

    const fallbackToken = (env && env.SILICONFLOW_DEFAULT_TOKEN) || "sk-wtldsvuprmwltxpbspbmawtolbacghzawnjhtlzlnujjkfhh";
    const token = (customToken && String(customToken).trim()) || fallbackToken;

    const apiFormData = new FormData();
    apiFormData.append("file", audioFile);
    apiFormData.append("model", "FunAudioLLM/SenseVoiceSmall");

    const apiResponse = await fetch("https://api.siliconflow.cn/v1/audio/transcriptions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${token}`
        },
        body: apiFormData
    });

    if (!apiResponse.ok) {
        const errorText = await apiResponse.text();
        console.error("硅基流动API错误:", apiResponse.status, errorText);

        let errorMessage = "语音转录服务暂时不可用";
        if (apiResponse.status === 401) {
            errorMessage = "API Token无效，请检查您的配置";
        } else if (apiResponse.status === 429) {
            errorMessage = "请求过于频繁，请稍后再试";
        } else if (apiResponse.status === 413) {
            errorMessage = "音频文件太大，请选择较小的文件";
        }

        return jsonError(errorMessage, apiResponse.status, "transcription_api_error");
    }

    const transcriptionResult = await apiResponse.json();
    return new Response(JSON.stringify(transcriptionResult), {
        headers: {
            "Content-Type": "application/json",
            ...makeCORSHeaders()
        }
    });
}
