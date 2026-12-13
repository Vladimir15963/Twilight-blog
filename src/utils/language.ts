import { siteConfig } from "@/config";
import {
    type SupportedLanguage,
    SUPPORTED_LANGUAGES,
    LANGUAGE_CONFIG,
    normalizeLangCode,
    resolveSupportedLanguage,
} from "@i18n/language";

// 重新导出以保持向后兼容
export {
    SUPPORTED_LANGUAGES,
    type SupportedLanguage,
    normalizeLangCode,
    resolveSupportedLanguage,
};

/** 语言设置 localStorage 键 */
export const LANG_STORAGE_KEY = "selected-language";

/**
 * 保存用户选择的界面语言（会先解析为站内支持的语言代码）。
 */
export function setStoredLanguage(lang: string): void {
    if (typeof localStorage === "undefined") return;
    const resolved = resolveSupportedLanguage(lang);
    if (!resolved) return;
    try {
        localStorage.setItem(LANG_STORAGE_KEY, resolved);
    } catch {
        // 隐私模式下 localStorage 可能不可写，忽略即可
    }
}

/**
 * 读取用户保存的界面语言（原始值，可能是旧版翻译服务代码）。
 */
export function getStoredLanguage(): string | null {
    if (typeof localStorage === "undefined") return null;
    try {
        return localStorage.getItem(LANG_STORAGE_KEY);
    } catch {
        return null;
    }
}

/**
 * 获取站点配置的语言（构建语言 / 基础语言）。
 * 浏览器端优先读取 #config-carrier 上的 data-lang，保证与构建时一致。
 */
export function getDefaultLanguage(): string {
    const fallback = siteConfig.lang;
    if (typeof document !== "undefined") {
        const configCarrier = document.getElementById("config-carrier");
        return configCarrier?.dataset.lang || fallback;
    }
    return fallback;
}

/**
 * 站点渲染语言（构建语言）。服务端与客户端必须返回同一结果，
 * 从而保证 Astro/Svelte 的服务端渲染与客户端水合文案一致。
 */
export function getBaseLanguage(): SupportedLanguage {
    return resolveSupportedLanguage(getDefaultLanguage()) ?? "en";
}

/**
 * @deprecated 语义已变更：现在返回站点渲染（基础）语言，而不是浏览器探测语言。
 * 请优先使用 getBaseLanguage()；用户选择的界面语言请使用 getPreferredLanguage()。
 */
export function getResolvedSiteLang(): SupportedLanguage {
    return getBaseLanguage();
}

/**
 * 检测浏览器语言并返回站内支持的语言。
 * 仅作为“未设置过语言且允许跟随浏览器”时的辅助手段，默认不被调用。
 */
export function detectBrowserLanguage(
    fallbackLang?: SupportedLanguage,
): SupportedLanguage {
    const fallback = fallbackLang ?? getBaseLanguage();
    // 服务端渲染时返回备用语言
    if (typeof window === "undefined" || typeof navigator === "undefined") {
        return fallback;
    }
    const browserLangs = navigator.languages || [navigator.language];
    for (const browserLang of browserLangs) {
        if (!browserLang) continue;
        const resolved = resolveSupportedLanguage(browserLang);
        if (resolved) return resolved;
    }
    return fallback;
}

/**
 * 当前应展示的界面语言：
 * 1. 用户手动选择并保存的语言；
 * 2. 站点配置的语言。
 */
export function getPreferredLanguage(): SupportedLanguage {
    const stored = resolveSupportedLanguage(getStoredLanguage());
    if (stored) return stored;
    return getBaseLanguage();
}

/**
 * 获取当前站点语言代码（兼容旧接口，返回 SupportedLanguage 而非翻译服务代码）。
 */
export function getSiteLanguage(configLang?: string): SupportedLanguage {
    const stored = resolveSupportedLanguage(getStoredLanguage());
    if (stored) return stored;
    return resolveSupportedLanguage(configLang) ?? getBaseLanguage();
}

/**
 * 获取语言的显示名称。
 */
export function getLanguageDisplayName(langCode: string): string {
    const resolved = resolveSupportedLanguage(langCode);
    return resolved ? LANGUAGE_CONFIG[resolved].displayName : langCode;
}
