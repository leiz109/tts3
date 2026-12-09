(function () {
    let selectedFile = null;
    let currentInputMethod = "text"; // "text" | "file" | "ssml"
    let currentMode = "tts"; // "tts" | "transcription"
    let selectedAudioFile = null;
    let currentLanguage = "en";

    const translations = {
        en: {
            "page.title": "VoiceCraft - AI-Powered Voice Processing Platform",
            "page.description": "VoiceCraft is an AI-powered platform that converts text to speech and speech to text with 90+ voice options, lightning fast processing, completely free to use.",
            "page.keywords": "text to speech,AI voice synthesis,online TTS,voice generator,free voice tools,speech to text,voice transcription",
            "lang.current": "English",
            "lang.en": "English",
            "lang.zh": "中文",
            "wechat.follow": "WeChat",
            "wechat.scanCode": "Scan to follow",
            "tip.topLink": "Buy me a coffee",
            "tip.scanCaption": "WeChat Tip QR",
            "header.title": "VoiceCraft",
            "header.subtitle": "AI-Powered Voice Processing Platform",
            "header.feature1": "90+ Voice Options",
            "header.feature2": "Lightning Fast",
            "header.feature3": "Completely Free",
            "header.feature4": "Download Support",
            "mode.tts": "Text to Speech",
            "mode.transcription": "Speech to Text",
            "input.label": "Select Input Method",
            "input.manual": "Manual Input",
            "input.upload": "Upload File",
            "input.ssml": "SSML",
            "text.label": "Input Text",
            "text.placeholder": "Enter text to convert to speech, supports multiple languages and inline directives...",
            "marker.helpButton": "Directives",
            "file.label": "Upload txt file",
            "file.dropText": "Drag txt file here or click to select",
            "file.dropHint": "Supports txt format, max 500KB",
            "ssml.label": "SSML Markup",
            "ssml.exampleTitle": "Insert an SSML example",
            "ssml.exampleBtn": "Example",
            "ssml.hint": "SSML mode passes raw markup directly to Microsoft TTS. Voice/speed/pitch/style controls below are ignored. Max 8KB.",
            "voice.label": "Voice Selection",
            "style.label": "Voice Style",
            "style.general": "General",
            "style.assistant": "Assistant",
            "style.chat": "Chat",
            "style.customerservice": "Customer Service",
            "style.newscast": "Newscast",
            "style.affectionate": "Affectionate",
            "style.calm": "Calm",
            "style.cheerful": "Cheerful",
            "style.gentle": "Gentle",
            "style.lyrical": "Lyrical",
            "style.serious": "Serious",
            "speed.label": "Speed Adjustment",
            "pitch.label": "Pitch Adjustment",
            "btn.generate": "Generate Voice",
            "loading.generating": "Generating voice, please wait...",
            "btn.download": "Download Audio",
            "file.audioLabel": "Upload Audio File",
            "file.audioDropText": "Drag audio file here or click to select",
            "file.audioDropHint": "Supports mp3, wav, m4a, flac, aac, ogg, webm, amr, 3gp, max 10MB",
            "token.label": "API Token Configuration",
            "token.default": "Use Default Token",
            "token.custom": "Use Custom Token (SiliconFlow)",
            "token.placeholder": "Enter your API token (optional)",
            "btn.transcribe": "Start Transcription",
            "loading.transcribing": "Transcribing audio, please wait...",
            "result.label": "Transcription Result",
            "result.placeholder": "Transcription result will appear here...",
            "btn.copy": "Copy Text",
            "btn.edit": "Edit Text",
            "btn.useForTts": "Convert to Speech",
            "promo.title": "Generation successful! Like this tool?",
            "promo.subtitle": "Follow us for more AI tools and tech updates",
            "promo.accountName": "Follow our WeChat Account",
            "promo.accountDesc": "Get more practical AI tools, tutorials and exclusive resources",
            "promo.feature1": "Latest AI tool recommendations and tutorials",
            "promo.feature2": "Cutting-edge tech analysis and practical cases",
            "promo.feature3": "Exclusive resources and source code sharing",
            "promo.feature4": "Tech Q&A and community discussions",
            "tip.title": "Like this tool? Buy the author a coffee",
            "tip.desc": "This service is completely free; your support motivates ongoing maintenance",
            "disclaimer.title": "Disclaimer & Open Source",
            "disclaimer.deployAction": "Docker / Self-Host Guide",
            "disclaimer.content": "Built on Microsoft Edge TTS for personal technical research, learning, and non-commercial demos. Please do not use for commercial production, illegal activities, or abusive traffic.",
            "pause.dontShowAgain": "Don't show automatically again",
            "pause.gotIt": "Got it"
        },
        zh: {
            "page.title": "VoiceCraft - AI驱动的语音处理平台",
            "page.description": "VoiceCraft是一个AI驱动的平台，支持文字转语音和语音转文字，拥有90+种语音选项，闪电般的处理速度，完全免费使用。",
            "page.keywords": "文字转语音,AI语音合成,在线TTS,语音生成器,免费语音工具,语音转文字,语音转录",
            "lang.current": "中文",
            "lang.en": "English",
            "lang.zh": "中文",
            "wechat.follow": "微信公众号",
            "wechat.scanCode": "扫码关注公众号",
            "tip.topLink": "请作者喝杯咖啡",
            "tip.scanCaption": "微信扫码赞赏",
            "header.title": "VoiceCraft",
            "header.subtitle": "AI驱动的语音处理平台",
            "header.feature1": "90+种语音选项",
            "header.feature2": "闪电般快速",
            "header.feature3": "完全免费",
            "header.feature4": "支持下载",
            "mode.tts": "文字转语音",
            "mode.transcription": "语音转文字",
            "input.label": "选择输入方式",
            "input.manual": "手动输入",
            "input.upload": "上传文件",
            "input.ssml": "SSML",
            "text.label": "输入文本",
            "text.placeholder": "请输入要转换为语音的文本内容，支持多语言与行内语音指令...",
            "marker.helpButton": "语音指令",
            "file.label": "上传txt文件",
            "file.dropText": "拖拽txt文件到此处，或点击选择文件",
            "file.dropHint": "支持txt格式，最大500KB",
            "ssml.label": "SSML 标记直通",
            "ssml.exampleTitle": "插入 SSML 示例",
            "ssml.exampleBtn": "插入示例",
            "ssml.hint": "SSML 模式会将原始标记直接提交给微软 TTS，下方的语音/语速/音调/风格设置将被忽略，最大 8KB。",
            "voice.label": "语音选择",
            "style.label": "语音风格",
            "style.general": "通用风格",
            "style.assistant": "智能助手",
            "style.chat": "聊天对话",
            "style.customerservice": "客服专业",
            "style.newscast": "新闻播报",
            "style.affectionate": "亲切温暖",
            "style.calm": "平静舒缓",
            "style.cheerful": "愉快欢乐",
            "style.gentle": "温和柔美",
            "style.lyrical": "抒情诗意",
            "style.serious": "严肃正式",
            "speed.label": "语速调节",
            "pitch.label": "音调高低",
            "btn.generate": "开始生成语音",
            "loading.generating": "正在生成语音，请稍候...",
            "btn.download": "下载音频文件",
            "file.audioLabel": "上传音频文件",
            "file.audioDropText": "拖拽音频文件到此处，或点击选择文件",
            "file.audioDropHint": "支持mp3、wav、m4a、flac、aac、ogg、webm、amr、3gp格式，最大10MB",
            "token.label": "API Token配置",
            "token.default": "使用默认Token",
            "token.custom": "使用硅基流动自定义Token",
            "token.placeholder": "输入您的API Token（可选）",
            "btn.transcribe": "开始语音转录",
            "loading.transcribing": "正在转录音频，请稍候...",
            "result.label": "转录结果",
            "result.placeholder": "转录结果将在这里显示...",
            "btn.copy": "复制文本",
            "btn.edit": "编辑文本",
            "btn.useForTts": "转为语音",
            "promo.title": "生成成功！喜欢这个工具吗？",
            "promo.subtitle": "关注我们获取更多AI工具和技术分享",
            "promo.accountName": "关注「一只会飞的旺旺」公众号",
            "promo.accountDesc": "获取更多实用的AI工具、技术教程和独家资源分享",
            "promo.feature1": "最新AI工具推荐和使用教程",
            "promo.feature2": "前沿技术解析和实战案例",
            "promo.feature3": "独家资源和工具源码分享",
            "promo.feature4": "技术问题答疑和交流社群",
            "tip.title": "喜欢这个工具？请作者喝杯咖啡",
            "tip.desc": "本服务完全免费，您的赞赏是持续维护的最大动力",
            "disclaimer.title": "免责声明与开源说明",
            "disclaimer.deployAction": "Docker / 自建部署指引",
            "disclaimer.content": "本项目基于微软 Edge TTS 服务构建，旨在提供高效便捷的语音转换演示，仅供个人技术研究、编程学习与非商业用途体验。请勿用于商业生产营利、网络违法侵权或大规模恶意请求。语音技术与音频版权归属于原技术方。",
            "pause.dontShowAgain": "不再自动显示",
            "pause.gotIt": "知道了"
        }
    };

    document.addEventListener("DOMContentLoaded", () => {
        initTheme();
        initI18n();
        initPopupsAndLanguage();
        initModeSwitcher();
        initInputMethodTabs();
        initFileUpload();
        initSsmlHelper();
        initProsodyControls();
        initAudioUpload();
        initTokenConfig();
        initDirectiveModal();
        initTtsForm();
        initTranscriptionForm();
        initResultActions();
    });

    function initTheme() {
        const savedTheme = localStorage.getItem("voicecraft-theme");
        const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
        const theme = savedTheme || (prefersDark ? "dark" : "light");
        applyTheme(theme);

        const toggleBtn = document.getElementById("themeToggle");
        if (toggleBtn) {
            toggleBtn.addEventListener("click", () => {
                const current = document.documentElement.getAttribute("data-theme") || "light";
                applyTheme(current === "dark" ? "light" : "dark");
            });
        }
    }

    function applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("voicecraft-theme", theme);
    }

    function detectLanguage() {
        const navLang = (navigator.language || "").toLowerCase();
        return navLang.startsWith("zh") ? "zh" : "en";
    }

    function initI18n() {
        const saved = localStorage.getItem("voicecraft-language");
        setLanguage(saved && translations[saved] ? saved : detectLanguage());
    }

    function setLanguage(lang) {
        currentLanguage = translations[lang] ? lang : "en";
        localStorage.setItem("voicecraft-language", currentLanguage);
        document.documentElement.lang = currentLanguage === "zh" ? "zh-CN" : "en";

        const dict = translations[currentLanguage];
        document.querySelectorAll("[data-i18n]").forEach(el => {
            const key = el.getAttribute("data-i18n");
            if (dict[key] !== undefined) el.textContent = dict[key];
        });

        document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
            const key = el.getAttribute("data-i18n-placeholder");
            if (dict[key] !== undefined) el.setAttribute("placeholder", dict[key]);
        });

        document.querySelectorAll("[data-i18n-title]").forEach(el => {
            const key = el.getAttribute("data-i18n-title");
            if (dict[key] !== undefined) el.setAttribute("title", dict[key]);
        });

        document.querySelectorAll("[data-i18n-content]").forEach(el => {
            const key = el.getAttribute("data-i18n-content");
            if (dict[key] !== undefined) el.setAttribute("content", dict[key]);
        });

        if (dict["page.title"]) {
            document.title = dict["page.title"];
        }

        const isZh = currentLanguage === "zh";
        const tipTrigger = document.getElementById("tipTrigger");
        const tipSection = document.getElementById("tipSection");
        if (tipTrigger) tipTrigger.style.display = isZh ? "inline-flex" : "none";
        if (tipSection) tipSection.style.display = isZh ? "block" : "none";

        document.querySelectorAll(".language-option").forEach(opt => {
            opt.classList.toggle("active", opt.getAttribute("data-lang") === currentLanguage);
        });
    }

    function initPopupsAndLanguage() {
        const langBtn = document.getElementById("languageBtn");
        const langDropdown = document.getElementById("languageDropdown");
        const wechatBtn = document.getElementById("wechatBtn");
        const qrcodePopup = document.getElementById("qrcodePopup");
        const tipBtn = document.getElementById("tipBtn");
        const tipPopup = document.getElementById("tipPopup");

        langBtn?.addEventListener("click", e => {
            e.stopPropagation();
            qrcodePopup?.classList.remove("show");
            tipPopup?.classList.remove("show");
            langDropdown?.classList.toggle("show");
        });

        document.querySelectorAll(".language-option").forEach(opt => {
            opt.addEventListener("click", () => {
                setLanguage(opt.getAttribute("data-lang"));
                langDropdown?.classList.remove("show");
            });
        });

        wechatBtn?.addEventListener("click", e => {
            e.stopPropagation();
            langDropdown?.classList.remove("show");
            tipPopup?.classList.remove("show");
            qrcodePopup?.classList.toggle("show");
        });

        tipBtn?.addEventListener("click", e => {
            e.stopPropagation();
            langDropdown?.classList.remove("show");
            qrcodePopup?.classList.remove("show");
            tipPopup?.classList.toggle("show");
        });

        document.addEventListener("click", () => {
            langDropdown?.classList.remove("show");
            qrcodePopup?.classList.remove("show");
            tipPopup?.classList.remove("show");
        });
    }

    function initModeSwitcher() {
        document.getElementById("ttsMode")?.addEventListener("click", () => switchMode("tts"));
        document.getElementById("transcriptionMode")?.addEventListener("click", () => switchMode("transcription"));
    }

    function switchMode(mode) {
        currentMode = mode;
        const isTts = mode === "tts";
        document.getElementById("ttsMode")?.classList.toggle("active", isTts);
        document.getElementById("transcriptionMode")?.classList.toggle("active", !isTts);
        const mainContent = document.querySelector(".main-content");
        const transcriptionContainer = document.getElementById("transcriptionContainer");
        if (mainContent) mainContent.style.display = isTts ? "block" : "none";
        if (transcriptionContainer) transcriptionContainer.style.display = isTts ? "none" : "block";
        const promo = document.getElementById("wechatPromotion");
        if (promo) promo.style.display = "none";
    }

    function initInputMethodTabs() {
        const tabs = [
            { id: "textInputTab", mode: "text", areaId: "textInputArea" },
            { id: "fileUploadTab", mode: "file", areaId: "fileUploadArea" },
            { id: "ssmlInputTab", mode: "ssml", areaId: "ssmlInputArea" }
        ];

        tabs.forEach(tab => {
            document.getElementById(tab.id)?.addEventListener("click", () => {
                currentInputMethod = tab.mode;
                tabs.forEach(t => {
                    document.getElementById(t.id)?.classList.toggle("active", t.mode === tab.mode);
                    const area = document.getElementById(t.areaId);
                    if (area) area.style.display = t.mode === tab.mode ? "block" : "none";
                });
                const textEl = document.getElementById("text");
                const ssmlEl = document.getElementById("ssmlText");
                if (textEl) textEl.required = tab.mode === "text";
                if (ssmlEl) ssmlEl.required = tab.mode === "ssml";
            });
        });
    }

    function initFileUpload() {
        const dropZone = document.getElementById("fileDropZone");
        const input = document.getElementById("fileInput");
        const removeBtn = document.getElementById("fileRemoveBtn");

        dropZone?.addEventListener("click", () => input?.click());
        input?.addEventListener("change", e => {
            if (e.target.files?.[0]) handleTxtFileSelect(e.target.files[0]);
        });

        ["dragover", "dragleave", "drop"].forEach(evt => {
            dropZone?.addEventListener(evt, e => {
                e.preventDefault();
                if (evt === "dragover") dropZone.classList.add("dragover");
                if (evt === "dragleave" || evt === "drop") dropZone.classList.remove("dragover");
                if (evt === "drop" && e.dataTransfer?.files?.[0]) {
                    handleTxtFileSelect(e.dataTransfer.files[0]);
                }
            });
        });

        removeBtn?.addEventListener("click", () => {
            selectedFile = null;
            if (input) input.value = "";
            document.getElementById("fileInfo").style.display = "none";
            dropZone.style.display = "block";
        });
    }

    function handleTxtFileSelect(file) {
        if (!file.type.includes("text/") && !file.name.toLowerCase().endsWith(".txt")) {
            alert("请选择 txt 格式的文本文件");
            return;
        }
        if (file.size > 500 * 1024) {
            alert("文件大小不能超过 500KB");
            return;
        }
        selectedFile = file;
        document.getElementById("fileName").textContent = file.name;
        document.getElementById("fileSize").textContent = formatFileSize(file.size);
        document.getElementById("fileInfo").style.display = "flex";
        document.getElementById("fileDropZone").style.display = "none";
    }

    function initSsmlHelper() {
        document.getElementById("ssmlExampleBtn")?.addEventListener("click", () => {
            const voice = document.getElementById("voice")?.value || "zh-CN-XiaoxiaoNeural";
            const ssmlEl = document.getElementById("ssmlText");
            if (ssmlEl) {
                ssmlEl.value = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="http://www.w3.org/2001/mstts" xml:lang="zh-CN">
  <voice name="${voice}">
    <mstts:express-as style="cheerful" styledegree="1.5">
      你好，欢迎使用 VoiceCraft SSML 模式。
    </mstts:express-as>
    <break time="500ms"/>
    <prosody rate="+15%">现在语速加快了一点。</prosody>
  </voice>
</speak>`;
            }
        });
    }

    function initProsodyControls() {
        const speedInput = document.getElementById("speed");
        const pitchInput = document.getElementById("pitch");
        const speedValue = document.getElementById("speedValue");
        const pitchValue = document.getElementById("pitchValue");

        function syncSpeedUI(val) {
            const num = parseFloat(val);
            if (speedValue) speedValue.textContent = `${num.toFixed(2)}x`;
            document.querySelectorAll('.preset-btn[data-target="speed"]').forEach(btn => {
                btn.classList.toggle("active", Math.abs(parseFloat(btn.getAttribute("data-value")) - num) < 0.01);
            });
        }

        function syncPitchUI(val) {
            const num = parseInt(val, 10);
            if (pitchValue) pitchValue.textContent = `${num > 0 ? "+" : ""}${num}Hz`;
            document.querySelectorAll('.preset-btn[data-target="pitch"]').forEach(btn => {
                btn.classList.toggle("active", parseInt(btn.getAttribute("data-value"), 10) === num);
            });
        }

        speedInput?.addEventListener("input", e => syncSpeedUI(e.target.value));
        pitchInput?.addEventListener("input", e => syncPitchUI(e.target.value));

        document.querySelectorAll(".preset-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const target = btn.getAttribute("data-target");
                const value = btn.getAttribute("data-value");
                if (target === "speed" && speedInput) {
                    speedInput.value = value;
                    syncSpeedUI(value);
                } else if (target === "pitch" && pitchInput) {
                    pitchInput.value = value;
                    syncPitchUI(value);
                }
            });
        });

        if (speedInput) syncSpeedUI(speedInput.value);
        if (pitchInput) syncPitchUI(pitchInput.value);
    }

    function initAudioUpload() {
        const dropZone = document.getElementById("audioDropZone");
        const input = document.getElementById("audioFileInput");
        const removeBtn = document.getElementById("audioFileRemoveBtn");

        dropZone?.addEventListener("click", () => input?.click());
        input?.addEventListener("change", e => {
            if (e.target.files?.[0]) handleAudioFileSelect(e.target.files[0]);
        });

        ["dragover", "dragleave", "drop"].forEach(evt => {
            dropZone?.addEventListener(evt, e => {
                e.preventDefault();
                if (evt === "dragover") dropZone.classList.add("dragover");
                if (evt === "dragleave" || evt === "drop") dropZone.classList.remove("dragover");
                if (evt === "drop" && e.dataTransfer?.files?.[0]) {
                    handleAudioFileSelect(e.dataTransfer.files[0]);
                }
            });
        });

        removeBtn?.addEventListener("click", () => {
            selectedAudioFile = null;
            if (input) input.value = "";
            document.getElementById("audioFileInfo").style.display = "none";
            dropZone.style.display = "block";
        });
    }

    function handleAudioFileSelect(file) {
        const allowedTypes = [
            "audio/mpeg", "audio/mp3", "audio/wav", "audio/m4a", "audio/flac", "audio/aac",
            "audio/ogg", "audio/webm", "audio/amr", "audio/3gpp"
        ];
        const valid = allowedTypes.some(t =>
            file.type.includes(t) || file.name.toLowerCase().match(/\.(mp3|wav|m4a|flac|aac|ogg|webm|amr|3gp)$/i)
        );
        if (!valid) {
            alert("请选择支持的音频格式文件");
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            alert("音频文件大小不能超过 10MB");
            return;
        }
        selectedAudioFile = file;
        document.getElementById("audioFileName").textContent = file.name;
        document.getElementById("audioFileSize").textContent = formatFileSize(file.size);
        document.getElementById("audioFileInfo").style.display = "flex";
        document.getElementById("audioDropZone").style.display = "none";
    }

    function initTokenConfig() {
        const tokenInput = document.getElementById("tokenInput");
        document.querySelectorAll('input[name="tokenOption"]').forEach(radio => {
            radio.addEventListener("change", () => {
                const isCustom = radio.value === "custom" && radio.checked;
                if (tokenInput) {
                    tokenInput.style.display = isCustom ? "block" : "none";
                    tokenInput.required = isCustom;
                    if (!isCustom) tokenInput.value = "";
                }
            });
        });
    }

    function initDirectiveModal() {
        const modal = document.getElementById("pauseModal");
        const helpBtn = document.getElementById("pauseHelpBtn");
        const backdrop = document.getElementById("pauseModalBackdrop");
        const closeBtn = document.getElementById("pauseModalClose");
        const okBtn = document.getElementById("pauseModalOk");
        const dontShowCb = document.getElementById("pauseModalDontShow");

        function openModal() {
            if (modal) modal.style.display = "flex";
        }

        function closeModal() {
            if (dontShowCb?.checked) {
                localStorage.setItem("voicecraft-hide-directives-modal", "1");
            }
            if (modal) modal.style.display = "none";
        }

        helpBtn?.addEventListener("click", openModal);
        backdrop?.addEventListener("click", closeModal);
        closeBtn?.addEventListener("click", closeModal);
        okBtn?.addEventListener("click", closeModal);

        if (!localStorage.getItem("voicecraft-hide-directives-modal")) {
            setTimeout(openModal, 400);
        }
    }

    function initTtsForm() {
        document.getElementById("ttsForm")?.addEventListener("submit", async e => {
            e.preventDefault();

            const voice = document.getElementById("voice").value;
            const speed = document.getElementById("speed").value;
            const pitch = document.getElementById("pitch").value;
            const style = document.getElementById("style").value;

            const generateBtn = document.getElementById("generateBtn");
            const resultContainer = document.getElementById("result");
            const loading = document.getElementById("loading");
            const success = document.getElementById("success");
            const error = document.getElementById("error");
            const loadingText = document.getElementById("loadingText");
            const progressInfo = document.getElementById("progressInfo");

            if (currentInputMethod === "text") {
                const text = document.getElementById("text").value;
                if (!text.trim()) return alert("请输入要转换的文本内容");
            } else if (currentInputMethod === "file") {
                if (!selectedFile) return alert("请选择要上传的 txt 文件");
            } else if (currentInputMethod === "ssml") {
                const ssml = document.getElementById("ssmlText").value;
                if (!ssml.trim()) return alert("请输入 SSML 内容");
            }

            resultContainer.style.display = "block";
            loading.style.display = "block";
            success.style.display = "none";
            error.style.display = "none";
            generateBtn.disabled = true;

            try {
                let response;

                if (currentInputMethod === "text") {
                    const text = document.getElementById("text").value;
                    if (loadingText) loadingText.textContent = translations[currentLanguage]["loading.generating"];
                    if (progressInfo) {
                        progressInfo.textContent = text.length > 3000
                            ? `字符数: ${text.length}，长文本分段合成中...`
                            : `字符数: ${text.length}`;
                    }

                    response = await fetch("/v1/audio/speech", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            inputMode: "text",
                            input: text,
                            voice,
                            speed: parseFloat(speed),
                            pitch,
                            style
                        })
                    });
                } else if (currentInputMethod === "ssml") {
                    const ssml = document.getElementById("ssmlText").value;
                    if (loadingText) loadingText.textContent = translations[currentLanguage]["loading.generating"];
                    if (progressInfo) progressInfo.textContent = `SSML 长度: ${ssml.length} 字符`;

                    response = await fetch("/v1/audio/speech", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            inputMode: "ssml",
                            ssml,
                            voice
                        })
                    });
                } else {
                    if (loadingText) loadingText.textContent = translations[currentLanguage]["loading.generating"];
                    if (progressInfo) progressInfo.textContent = `${selectedFile.name} (${formatFileSize(selectedFile.size)})`;

                    const formData = new FormData();
                    formData.append("file", selectedFile);
                    formData.append("voice", voice);
                    formData.append("speed", speed);
                    formData.append("pitch", pitch);
                    formData.append("style", style);

                    response = await fetch("/v1/audio/speech", {
                        method: "POST",
                        body: formData
                    });
                }

                if (!response.ok) {
                    const errJson = await response.json().catch(() => ({}));
                    throw new Error(errJson.error?.message || "生成失败");
                }

                const audioBlob = await response.blob();
                const audioUrl = URL.createObjectURL(audioBlob);
                document.getElementById("audioPlayer").src = audioUrl;
                document.getElementById("downloadBtn").href = audioUrl;

                loading.style.display = "none";
                success.style.display = "block";

                const promo = document.getElementById("wechatPromotion");
                if (promo) promo.style.display = "block";
            } catch (err) {
                loading.style.display = "none";
                error.style.display = "block";
                error.textContent = `错误: ${err.message}`;
            } finally {
                generateBtn.disabled = false;
            }
        });
    }

    function initTranscriptionForm() {
        document.getElementById("transcriptionForm")?.addEventListener("submit", async e => {
            e.preventDefault();

            if (!selectedAudioFile) {
                alert("请选择要转录的音频文件");
                return;
            }

            const tokenOption = document.querySelector('input[name="tokenOption"]:checked')?.value || "default";
            const customToken = document.getElementById("tokenInput")?.value || "";
            if (tokenOption === "custom" && !customToken.trim()) {
                alert("请输入自定义 Token");
                return;
            }

            const transcribeBtn = document.getElementById("transcribeBtn");
            const resultContainer = document.getElementById("transcriptionResult");
            const loading = document.getElementById("transcriptionLoading");
            const success = document.getElementById("transcriptionSuccess");
            const error = document.getElementById("transcriptionError");

            resultContainer.style.display = "block";
            loading.style.display = "block";
            success.style.display = "none";
            error.style.display = "none";
            transcribeBtn.disabled = true;

            try {
                const formData = new FormData();
                formData.append("file", selectedAudioFile);
                if (tokenOption === "custom") {
                    formData.append("token", customToken.trim());
                }

                const response = await fetch("/v1/audio/transcriptions", {
                    method: "POST",
                    body: formData
                });

                if (!response.ok) {
                    const errJson = await response.json().catch(() => ({}));
                    throw new Error(errJson.error?.message || "转录失败");
                }

                const data = await response.json();
                document.getElementById("transcriptionText").value = data.text || "";
                loading.style.display = "none";
                success.style.display = "block";

                const promo = document.getElementById("wechatPromotion");
                if (promo) promo.style.display = "block";
            } catch (err) {
                loading.style.display = "none";
                error.style.display = "block";
                error.textContent = `错误: ${err.message}`;
            } finally {
                transcribeBtn.disabled = false;
            }
        });
    }

    function initResultActions() {
        document.getElementById("copyTranscriptionBtn")?.addEventListener("click", async function () {
            const textEl = document.getElementById("transcriptionText");
            if (!textEl?.value) return;
            try {
                await navigator.clipboard.writeText(textEl.value);
                const label = this.querySelector("span:last-child");
                if (label) {
                    const prev = label.textContent;
                    label.textContent = currentLanguage === "zh" ? "已复制" : "Copied";
                    setTimeout(() => { label.textContent = prev; }, 1500);
                }
            } catch (_) {
                textEl.select();
                document.execCommand("copy");
            }
        });

        document.getElementById("editTranscriptionBtn")?.addEventListener("click", function () {
            const textEl = document.getElementById("transcriptionText");
            if (!textEl) return;
            textEl.readOnly = !textEl.readOnly;
            if (!textEl.readOnly) textEl.focus();
        });

        document.getElementById("useForTtsBtn")?.addEventListener("click", () => {
            const textEl = document.getElementById("transcriptionText");
            if (!textEl?.value.trim()) {
                alert("转录结果为空，无法转换为语音");
                return;
            }
            switchMode("tts");
            document.getElementById("textInputTab")?.click();
            const ttsText = document.getElementById("text");
            if (ttsText) {
                ttsText.value = textEl.value;
                ttsText.scrollIntoView({ behavior: "smooth" });
            }
        });
    }

    function formatFileSize(bytes) {
        if (!bytes) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
    }
})();
