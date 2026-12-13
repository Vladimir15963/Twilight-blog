import { getBaseLanguage } from "@utils/language";
import {
    localTranslations,
    resolveSupportedLanguage,
} from "@i18n/language";
import type I18nKey from "./i18nKey";
import type { Translation, SupportedLanguage } from "@i18n/language";

const defaultTranslation = localTranslations.en!;

export function getTranslation(lang: string): Translation {
    // 统一解析语言代码，兼容大小写、连字符、region 变体等写法
    const code = resolveSupportedLanguage(lang);
    if (code && code in localTranslations) {
        return localTranslations[code as SupportedLanguage]!;
    }
    // Fallback 到英文
    return defaultTranslation;
}

/**
 * 获取界面文案。
 *
 * 注意：静态站点构建时只会渲染一种语言（即配置中的 lang / 基础语言），
 * 因此这里必须保证服务端渲染与客户端水合时得到同一种语言，
 * 否则 Svelte 水合会出现文案不一致。用户选择的其它语言由
 * `@utils/i18nRuntime` 在浏览器端基于本地词典切换。
 */
export function i18n(key: I18nKey): string {
    return getTranslation(getBaseLanguage())[key];
}
