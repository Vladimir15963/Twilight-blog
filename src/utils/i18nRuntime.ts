/**
 * 原生多语言运行时
 *
 * 静态站点在构建时只会按站点配置的语言（基础语言）渲染一份 HTML，
 * 为了在浏览器端提供真正的多语言界面，这里基于 src/i18n/languages/*.ts
 * 中的本地词典，把界面文案（文本节点 + 可翻译属性）翻译成用户选择的语言。
 *
 * 设计要点：
 *  - 只用本地词典，不依赖任何外部翻译服务；
 *  - 翻译以“基础语言原文”为基准，节点原始文案保存在 Map 中，
 *    因此可以在任意语言之间来回切换而不会出现二次翻译；
 *  - 正文区域（article / .prose 等）、代码块、公式等不参与翻译；
 *  - 通过 MutationObserver 覆盖 Svelte 组件水合、Swup 无刷新跳转后新插入的节点；
 *  - 提供 translateText()，供 canvas 图表等无法直接走 DOM 的场景复用当前词典。
 */

import {
    type SupportedLanguage,
    type Translation,
    LANGUAGE_CONFIG,
    localTranslations,
    resolveSupportedLanguage,
} from "@i18n/language";
import { siteConfig } from "@/config";
import {
    getBaseLanguage,
    getPreferredLanguage,
    setStoredLanguage,
} from "./language";

/** 界面语言变化事件，detail: { language, baseLanguage } */
export const I18N_LANGUAGE_EVENT = "i18n:language-change";

/** 不参与翻译的标签 */
const SKIP_TAGS = new Set([
    "SCRIPT",
    "STYLE",
    "NOSCRIPT",
    "CODE",
    "PRE",
    "KBD",
    "SAMP",
    "TEXTAREA",
    "INPUT",
    "SELECT",
    "OPTION",
    "SVG",
    "CANVAS",
    "IFRAME",
    "AUDIO",
    "VIDEO",
    "MATH",
    "TEMPLATE",
]);

/** 不参与翻译的区域：正文内容、代码块、公式、显式声明跳过的区域 */
const SKIP_AREA_SELECTOR = [
    "article",
    ".prose",
    ".custom-md",
    ".markdown-body",
    ".post-content",
    "#post-content",
    ".expressive-code",
    ".katex",
    "mjx-container",
    "pre",
    "code",
    "script",
    "style",
    "svg",
    "canvas",
    "textarea",
    "select",
    '[translate="no"]',
    ".notranslate",
    "[data-i18n-skip]",
].join(",");

/** 需要同步翻译的属性 */
const TRANSLATABLE_ATTRIBUTES = ["title", "alt", "placeholder", "aria-label"] as const;

/** 日期类文本：交给 data-format-date 处理，避免被词典按“年/月”逐字替换 */
const DATE_LIKE = /^\s*\d{4}\s*年\s*\d{1,2}\s*月/;

interface TextRecord {
    /** 基础语言原文 */
    source: string;
    /** 上一次写入的翻译结果 */
    applied: string;
    /** 上一次使用的界面语言 */
    lang: SupportedLanguage;
}

interface LiteralRule {
    source: string;
    /** 同一个中文词可能对应多个英文译文（如 年 → year / years） */
    targets: string[];
    startsAscii: boolean;
    endsAscii: boolean;
}

interface TemplateRule {
    regex: RegExp;
    target: string;
}

interface Dictionary {
    literals: Map<string, LiteralRule>;
    regex: RegExp | null;
    templates: TemplateRule[];
}

/** 文本节点的原文记录（key 为节点，value 为原文/上次结果） */
const textRecords = new Map<Text, TextRecord>();
/** 属性原文记录 */
const attrRecords = new Map<Element, Map<string, TextRecord>>();

const dictionaryCache = new Map<string, Dictionary>();

let currentLang: SupportedLanguage | null = null;
let observer: MutationObserver | null = null;

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getTranslationOrEmpty(lang: SupportedLanguage): Translation | undefined {
    return localTranslations[lang];
}

/**
 * 读取 twilight.config.yaml -> site.customTranslations 中该语言的词条。
 * 键名支持 lang 或 translateCode 写法（如 zh_Hans / zh-CN 均可）。
 */
function getCustomTranslations(targetLang: SupportedLanguage): Record<string, string> {
    const map = siteConfig.customTranslations;
    if (!map) return {};
    const result: Record<string, string> = {};
    for (const [key, entries] of Object.entries(map)) {
        if (resolveSupportedLanguage(key) !== targetLang) continue;
        for (const [source, target] of Object.entries(entries ?? {})) {
            if (typeof target === "string" && target.trim()) {
                result[source] = target;
            }
        }
    }
    return result;
}

function buildDictionary(baseLang: SupportedLanguage, targetLang: SupportedLanguage): Dictionary {
    const cacheKey = `${baseLang}->${targetLang}`;
    const cached = dictionaryCache.get(cacheKey);
    if (cached) return cached;

    const base = getTranslationOrEmpty(baseLang);
    const target = getTranslationOrEmpty(targetLang);

    const literals = new Map<string, LiteralRule>();
    const sortedSources: string[] = [];
    const templates: TemplateRule[] = [];

    const addLiteral = (source: string, targetText: string, override = false) => {
        const existing = literals.get(source);
        if (existing) {
            if (override) {
                existing.targets = [targetText];
            } else if (!existing.targets.includes(targetText)) {
                // 同一个词在不同键里对应不同译文，保留全部候选
                existing.targets.push(targetText);
            }
            return;
        }
        literals.set(source, {
            source,
            targets: [targetText],
            startsAscii: /^[A-Za-z0-9]/.test(source),
            endsAscii: /[A-Za-z0-9]$/.test(source),
        });
        sortedSources.push(source);
    };

    const addEntry = (source: string, targetText: string, override = false) => {
        if (!source || !targetText) return;
        if (source.trim() === targetText.trim()) return;

        // 含占位符（如 {0}）的文案，转成带捕获组的规则单独处理
        if (/\{\d+\}/.test(source) || /\{\d+\}/.test(targetText)) {
            const parts = source.split(/\{\d+\}/);
            const pattern = parts.map(escapeRegExp).join("(.*?)");
            if (pattern) {
                templates.push({ regex: new RegExp(pattern), target: targetText });
            }
            return;
        }

        addLiteral(source, targetText, override);
    };

    if (base && target) {
        for (const key of Object.keys(base) as Array<keyof Translation>) {
            addEntry(base[key], target[key]);
        }
    }

    // 合并 site.customTranslations 中的自定义词条（配置项、内容标题等）
    if (baseLang !== targetLang) {
        for (const [source, targetText] of Object.entries(getCustomTranslations(targetLang))) {
            addEntry(source, targetText, true);
        }
    }

    // 长词优先，避免 “年份” 被 “年” 抢先匹配
    sortedSources.sort((a, b) => b.length - a.length);

    const dictionary: Dictionary = {
        literals,
        regex: sortedSources.length > 0
            ? new RegExp(sortedSources.map(escapeRegExp).join("|"), "g")
            : null,
        templates,
    };
    dictionaryCache.set(cacheKey, dictionary);
    return dictionary;
}

/**
 * 在译文与相邻字符之间补空格。
 * 例如中文原文 “3年” → 英文译文 “3 years” 而不是 “3years”。
 */
function joinWords(target: string, before: string, after: string): string {
    let result = target;
    if (/^[A-Za-z0-9]/.test(result) && before && /[A-Za-z0-9]/.test(before)) {
        result = ` ${result}`;
    }
    if (/[A-Za-z0-9]$/.test(result) && after && /[A-Za-z0-9]/.test(after)) {
        result = `${result} `;
    }
    return result;
}

function fillTemplate(template: string, groups: string[]): string {
    return template.replace(/\{(\d+)\}/g, (_match, index: string) => {
        return groups[Number(index)] ?? "";
    });
}

/**
 * 同一个词有多个译文时，按上下文选一个：
 * 前面（可隔空格）是数字时用较长的译文（中文量词无单复数，3年 / 3 年 应为 3 years），
 * 否则用较短的（图表标签 年 → year）。
 */
function pickTarget(rule: LiteralRule, preceding: string): string {
    const { targets } = rule;
    if (targets.length === 1) return targets[0];
    const sorted = [...targets].sort((a, b) => a.length - b.length);
    return /\d[\s\u00A0]*$/.test(preceding) ? sorted[sorted.length - 1] : sorted[0];
}

function translateStringWith(
    input: string,
    dictionary: Dictionary,
): string {
    if (!input || !input.trim()) return input;

    let output = input;

    if (dictionary.regex) {
        output = output.replace(
            dictionary.regex,
            (match: string, offset: number, whole: string) => {
                const rule = dictionary.literals.get(match);
                if (!rule) return match;
                const before = offset > 0 ? whole[offset - 1] : "";
                const after = offset + match.length < whole.length
                    ? whole[offset + match.length]
                    : "";
                // 英文等拉丁文本需要词边界，避免 “posts” 命中 “postscript” 之类
                if (rule.startsAscii && /[A-Za-z0-9]/.test(before)) return match;
                if (rule.endsAscii && /[A-Za-z0-9]/.test(after)) return match;
                const preceding = whole.slice(0, offset);
                return joinWords(pickTarget(rule, preceding), before, after);
            },
        );
    }

    for (const rule of dictionary.templates) {
        output = output.replace(rule.regex, (match, ...rest: unknown[]) => {
            const groups = rest.slice(0, rest.length - 2).map((value) => String(value ?? ""));
            if (!match) return match;
            return fillTemplate(rule.target, groups);
        });
    }

    return output;
}

/**
 * 把一段“基础语言”文案翻译为当前界面语言。
 * 供 canvas（如 ECharts 图表）等非 DOM 文本场景使用。
 */
export function translateText(text: string): string {
    const base = getBaseLanguage();
    const lang = currentLang ?? getPreferredLanguage();
    if (!text || lang === base) return text;
    return translateStringWith(text, buildDictionary(base, lang));
}

function isInSkippedArea(element: Element): boolean {
    if (SKIP_TAGS.has(element.tagName)) return true;
    return element.closest(SKIP_AREA_SELECTOR) !== null;
}

function formatDateElement(element: Element): void {
    const raw = element.getAttribute("data-date") || element.getAttribute("datetime");
    if (!raw) return;
    const date = new Date(raw);
    if (Number.isNaN(date.getTime())) return;
    const lang = currentLang ?? getBaseLanguage();
    const mode = element.getAttribute("data-format-date") || "date";
    const options: Intl.DateTimeFormatOptions = mode === "year-month"
        ? { year: "numeric", month: "long" }
        : mode === "year"
            ? { year: "numeric" }
            : { year: "numeric", month: "long", day: "numeric" };
    const text = new Intl.DateTimeFormat(LANGUAGE_CONFIG[lang].locale, options).format(date);
    if (element.textContent !== text) {
        element.textContent = text;
    }
}

function applyDateFormats(): void {
    if (typeof document === "undefined") return;
    document.querySelectorAll("[data-format-date]").forEach((element) => {
        formatDateElement(element);
    });
}

function translateTextNode(node: Text): void {
    if (!currentLang) return;
    const data = node.data;
    const record = textRecords.get(node);
    if (record && record.applied === data && record.lang === currentLang) {
        return;
    }
    // 若节点仍是我们上次写入的译文，则以其保存的原文为基准；
    // 否则说明内容被重新渲染，当前内容就是新的原文。
    const source = record && record.applied === data ? record.source : data;
    if (!source || !source.trim()) return;
    if (DATE_LIKE.test(source)) return;

    const applied = translateText(source);
    if (applied === source) {
        // 当前语言没有对应译文，恢复原文，避免残留上一门语言的译文
        if (data !== source) {
            node.data = source;
        }
        textRecords.delete(node);
        return;
    }
    if (applied !== data) {
        node.data = applied;
    }
    textRecords.set(node, { source, applied, lang: currentLang });
}

function translateAttributes(element: Element): void {
    if (!currentLang) return;
    let store = attrRecords.get(element);
    for (const attr of TRANSLATABLE_ATTRIBUTES) {
        const current = element.getAttribute(attr);
        if (!current || !current.trim()) continue;
        const record = store?.get(attr);
        if (record && record.applied === current && record.lang === currentLang) {
            continue;
        }
        const source = record && record.applied === current ? record.source : current;
        if (DATE_LIKE.test(source)) continue;
        const applied = translateText(source);
        if (applied === source) {
            if (current !== source) {
                element.setAttribute(attr, source);
            }
            store?.delete(attr);
            continue;
        }
        if (applied !== current) {
            element.setAttribute(attr, applied);
        }
        if (!store) {
            store = new Map();
            attrRecords.set(element, store);
        }
        store.set(attr, { source, applied, lang: currentLang });
    }
    if (store && store.size === 0) {
        attrRecords.delete(element);
    }
}

function walk(node: Node): void {
    if (node.nodeType === Node.TEXT_NODE) {
        translateTextNode(node as Text);
        return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const element = node as Element;
    if (isInSkippedArea(element)) return;
    if (element.hasAttribute("data-format-date")) {
        formatDateElement(element);
        return;
    }

    translateAttributes(element);
    for (const child of Array.from(element.childNodes)) {
        walk(child);
    }
}

function translateTitle(): void {
    if (typeof document === "undefined") return;
    const title = document.querySelector("title");
    const node = title?.firstChild;
    if (node && node.nodeType === Node.TEXT_NODE) {
        translateTextNode(node as Text);
    }
}

function restoreAll(): void {
    for (const [node, record] of textRecords) {
        if (node.isConnected && node.data === record.applied) {
            node.data = record.source;
        }
    }
    textRecords.clear();

    for (const [element, records] of attrRecords) {
        if (!element.isConnected) continue;
        for (const [attr, record] of records) {
            if (element.getAttribute(attr) === record.applied) {
                element.setAttribute(attr, record.source);
            }
        }
    }
    attrRecords.clear();
}

/**
 * 清理已经脱离文档的记录，避免长期浏览（Swup 无刷新跳转）时不断累积。
 */
function pruneRecords(): void {
    for (const [node] of textRecords) {
        if (!node.isConnected) textRecords.delete(node);
    }
    for (const [element] of attrRecords) {
        if (!element.isConnected) attrRecords.delete(element);
    }
}

function ensureObserver(): void {
    if (observer || typeof document === "undefined") return;

    observer = new MutationObserver((mutations) => {
        if (!currentLang) return;
        if (currentLang === getBaseLanguage()) return;

        for (const mutation of mutations) {
            if (mutation.type === "characterData") {
                const node = mutation.target;
                if (node.nodeType === Node.TEXT_NODE) {
                    translateTextNode(node as Text);
                }
                continue;
            }
            for (const added of Array.from(mutation.addedNodes)) {
                if (added.nodeType === Node.TEXT_NODE) {
                    translateTextNode(added as Text);
                    continue;
                }
                if (added.nodeType !== Node.ELEMENT_NODE) continue;
                const element = added as Element;
                if (element.tagName === "TITLE") {
                    translateTitle();
                    continue;
                }
                if (!element.isConnected) continue;
                walk(element);
            }
        }
    });

    observer.observe(document.documentElement, {
        subtree: true,
        childList: true,
        characterData: true,
    });
}

export interface ApplyLanguageOptions {
    /** 是否把语言写入 localStorage（默认 false） */
    persist?: boolean;
    /** 是否派发 I18N_LANGUAGE_EVENT（默认 true） */
    dispatch?: boolean;
}

/**
 * 应用界面语言。传入无法识别的语言时回退到用户偏好的语言。
 */
export function applyLanguage(
    langInput?: string | null,
    options: ApplyLanguageOptions = {},
): SupportedLanguage {
    const base = getBaseLanguage();
    const lang = resolveSupportedLanguage(langInput) ?? getPreferredLanguage();
    const previous = currentLang;
    currentLang = lang;

    if (options.persist) {
        setStoredLanguage(lang);
    }

    if (typeof document === "undefined") {
        return lang;
    }

    applyDateFormats();

    if (lang === base) {
        restoreAll();
    } else {
        pruneRecords();
        translateTitle();
        if (document.body) {
            walk(document.body);
        }
        ensureObserver();
    }

    // <html lang> 同步为当前界面语言，方便无障碍与浏览器行为
    const htmlLang = LANGUAGE_CONFIG[lang].locale;
    if (document.documentElement.getAttribute("lang") !== htmlLang) {
        document.documentElement.setAttribute("lang", htmlLang);
    }

    if (options.dispatch !== false && previous !== lang) {
        window.dispatchEvent(
            new CustomEvent(I18N_LANGUAGE_EVENT, {
                detail: { language: lang, baseLanguage: base },
            }),
        );
    }

    return lang;
}

/**
 * 初始化运行时：应用用户保存的语言，之后由语言切换器调用 applyLanguage 更新。
 */
export function initI18nRuntime(): SupportedLanguage {
    if (typeof window === "undefined") {
        return getBaseLanguage();
    }
    return applyLanguage(getPreferredLanguage(), { dispatch: false });
}

/** 当前界面语言（未初始化时回退到用户偏好） */
export function getCurrentLanguage(): SupportedLanguage {
    return currentLang ?? getPreferredLanguage();
}
