/**
 * 统一的语言配置文件
 * 所有语言相关的映射和配置都从这里导出
 */

import type I18nKey from "./i18nKey";
import { en } from "./languages/en";
import { zh_hant } from "./languages/zh_hant";
import { zh_hans } from "./languages/zh_hans";
import { ja } from "./languages/ja";

export type Translation = {
    [K in I18nKey]: string;
};

export interface LanguageConfig {
    /** 翻译服务使用的语言代码 */
    translateCode: string;
    /** 语言显示名称 */
    displayName: string;
    /** Intl.DateTimeFormat 使用的 locale */
    locale: string;
    /** 语言图标（国旗 emoji） */
    icon: string;
}

/**
 * 支持的语言配置
 * 单一数据源，避免重复定义
 */
export const LANGUAGE_CONFIG = {
    en: {
        translateCode: "english",
        displayName: "English",
        locale: "en-US",
        icon: "🇺🇸",
    },
    zh_hant: {
        translateCode: "chinese_traditional",
        displayName: "繁體中文",
        locale: "zh-Hant",
        icon: "🇨🇳",
    },
    zh_hans: {
        translateCode: "chinese_simplified",
        displayName: "简体中文",
        locale: "zh-Hans",
        icon: "🇨🇳",
    },
    ru: {
        translateCode: "russian",
        displayName: "Русский",
        locale: "ru-RU",
        icon: "🇷🇺",
    },
    de: {
        translateCode: "deutsch",
        displayName: "Deutsch",
        locale: "de-DE",
        icon: "🇩🇪",
    },
    fr: {
        translateCode: "french",
        displayName: "Français",
        locale: "fr-FR",
        icon: "🇫🇷",
    },
    es: {
        translateCode: "spanish",
        displayName: "Español",
        locale: "es-ES",
        icon: "🇪🇸",
    },
    tr: {
        translateCode: "turkish",
        displayName: "Türkçe",
        locale: "tr-TR",
        icon: "🇹🇷",
    },
    ar: {
        translateCode: "arabic",
        displayName: "العربية",
        locale: "ar-SA",
        icon: "🇸🇦",
    },
    ko: {
        translateCode: "korean",
        displayName: "한국어",
        locale: "ko-KR",
        icon: "🇰🇷",
    },
    ja: {
        translateCode: "japanese",
        displayName: "日本語",
        locale: "ja-JP",
        icon: "🇯🇵",
    },
    th: {
        translateCode: "thai",
        displayName: "ไทย",
        locale: "th-TH",
        icon: "🇹🇭",
    },
    vi: {
        translateCode: "vietnamese",
        displayName: "Tiếng Việt",
        locale: "vi-VN",
        icon: "🇻🇳",
    },
    id: {
        translateCode: "indonesian",
        displayName: "Bahasa Indonesia",
        locale: "id-ID",
        icon: "🇮🇩",
    },
} as const satisfies Record<string, LanguageConfig>;

export type SupportedLanguage = keyof typeof LANGUAGE_CONFIG;

/**
 * Region 变体到基础语言代码的映射
 * 例如 zh_cn → zh_hans，用于浏览器自动检测和 translation 查找
 */
export const LANGUAGE_REGION_MAP: Record<string, SupportedLanguage> = {
    en_us: "en",
    en_gb: "en",
    en_au: "en",
    zh: "zh_hans",
    zh_cn: "zh_hans",
    zh_sg: "zh_hans",
    zh_hk: "zh_hant",
    zh_mo: "zh_hant",
    zh_tw: "zh_hant",
    ja_jp: "ja",
};

/** 支持的语言代码列表 */
export const SUPPORTED_LANGUAGES = Object.keys(LANGUAGE_CONFIG) as Array<
    keyof typeof LANGUAGE_CONFIG
>;

/**
 * 配置文件语言代码到翻译服务语言代码的映射
 * 自动从 LANGUAGE_CONFIG 生成
 */
export const langToTranslateMap: Record<string, string> = Object.fromEntries(
    Object.entries(LANGUAGE_CONFIG).map(([lang, config]) => [
        lang,
        config.translateCode,
    ]),
);

/**
 * 翻译服务语言代码到配置文件语言代码的映射
 * 自动从 LANGUAGE_CONFIG 生成
 */
export const translateToLangMap: Record<string, string> = Object.fromEntries(
    Object.entries(LANGUAGE_CONFIG).map(([lang, config]) => [
        config.translateCode,
        lang,
    ]),
);

/**
 * 语言代码到 locale 的映射
 * 自动从 LANGUAGE_CONFIG 生成
 */
export const langToLocaleMap: Record<string, string> = Object.fromEntries(
    Object.entries(LANGUAGE_CONFIG).map(([lang, config]) => [lang, config.locale]),
);

/** 本地翻译模块索引：config key → Translation 对象 */
export const localTranslations: Partial<Record<SupportedLanguage, Translation>> = {
    en,
    zh_hant,
    zh_hans,
    ja,
};

/**
 * 是否有对应的本地翻译模块 languages/<key>.ts
 * 自动从 localTranslations 检测，无需手动维护
 */
export function hasLocalTranslation(lang: SupportedLanguage): boolean {
    return lang in localTranslations;
}

/**
 * 获取所有支持翻译的语言列表（用于 Translator）
 * @deprecated 外部翻译服务已移除，界面语言切换请使用 getLocalTranslationLanguages()
 */
export function getSupportedTranslateLanguages() {
    return Object.entries(LANGUAGE_CONFIG).map(([code, config]) => ({
        code: config.translateCode,
        name: config.displayName,
        icon: config.icon,
        langCode: code,
    }));
}

/**
 * 规整任意语言代码：去除首尾空白、统一小写、连字符转下划线。
 * 例如 "zh-Hans" → "zh_hans"，"EN_us" → "en_us"
 */
export function normalizeLangCode(code: string | null | undefined): string {
    return (code ?? "").trim().toLowerCase().replace(/-/g, "_");
}

/**
 * 将任意来源的语言代码解析为站内使用的 SupportedLanguage。
 * 支持：
 *  - 配置中的语言 key（大小写不敏感，如 zh_Hans / ZH_HANS）
 *  - BCP 47 标签（如 zh-CN、zh-Hans-CN、en_US、ja-JP）
 *  - 旧版翻译服务的语言代码（如 chinese_simplified），用于迁移历史缓存
 */
export function resolveSupportedLanguage(
    code: string | null | undefined,
): SupportedLanguage | undefined {
    const raw = (code ?? "").trim();
    if (!raw) return undefined;

    const normalized = normalizeLangCode(raw);

    // 1. 配置中的语言 key，例如 zh_Hans → zh_hans
    if (normalized in LANGUAGE_CONFIG) {
        return normalized as SupportedLanguage;
    }

    // 2. 旧版翻译服务代码，例如 chinese_simplified
    if (raw in translateToLangMap) {
        return translateToLangMap[raw] as SupportedLanguage;
    }
    if (normalized in translateToLangMap) {
        return translateToLangMap[normalized] as SupportedLanguage;
    }

    // 3. region 变体，例如 zh_cn → zh_hans、zh_tw → zh_hant
    if (normalized in LANGUAGE_REGION_MAP) {
        return LANGUAGE_REGION_MAP[normalized];
    }

    // 4. 依次截断 BCP 47 子标签，例如 zh_hans_cn → zh_hans、en_us_posix → en_us → en
    const parts = normalized.split("_").filter(Boolean);
    for (let i = parts.length - 1; i >= 1; i--) {
        const candidate = parts.slice(0, i).join("_");
        if (candidate in LANGUAGE_CONFIG) {
            return candidate as SupportedLanguage;
        }
        if (candidate in LANGUAGE_REGION_MAP) {
            return LANGUAGE_REGION_MAP[candidate];
        }
    }

    return undefined;
}

/**
 * 获取语言对应的 Intl locale，无法识别时回退到英文 locale。
 */
export function getLanguageLocale(code: string | null | undefined): string {
    const resolved = resolveSupportedLanguage(code);
    return resolved ? LANGUAGE_CONFIG[resolved].locale : LANGUAGE_CONFIG.en.locale;
}

/**
 * 站内可用于界面切换的语言（即存在本地翻译模块的语言）。
 * 语言切换器只应展示这些语言，避免出现没有译文、切换后仍是原文的选项。
 */
export interface LocalTranslationLanguage {
    /** 站内语言代码，如 zh_hans */
    code: SupportedLanguage;
    /** 语言原生的显示名称，如 简体中文 */
    name: string;
    /** 语言图标 */
    icon: string;
    /** Intl 使用的 locale */
    locale: string;
}

export function getLocalTranslationLanguages(): LocalTranslationLanguage[] {
    return SUPPORTED_LANGUAGES.filter((code) => hasLocalTranslation(code)).map((code) => ({
        code,
        name: LANGUAGE_CONFIG[code].displayName,
        icon: LANGUAGE_CONFIG[code].icon,
        locale: LANGUAGE_CONFIG[code].locale,
    }));
}