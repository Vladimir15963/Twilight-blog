<script lang="ts">
import { onDestroy, onMount } from "svelte";

import { BREAKPOINT_LG } from "@constants/breakpoints";
import { getPreferredLanguage } from "@/utils/language";
import { applyLanguage, getCurrentLanguage, I18N_LANGUAGE_EVENT } from "@/utils/i18nRuntime";
import { onClickOutside } from "@utils/widget";
import { getLocalTranslationLanguages, type SupportedLanguage } from "@/i18n/language";
import { i18n } from "@/i18n/translation";
import I18nKey from "@/i18n/i18nKey";
import DropdownItem from "@/components/common/DropdownItem.svelte";
import DropdownPanel from "@/components/common/DropdownPanel.svelte";
import Icon from "@components/common/icon.svelte";


let isOpen = $state(false);
let translatePanel: HTMLElement | undefined = $state();
let currentLanguage = $state<SupportedLanguage>(getPreferredLanguage());

// 只展示存在本地译文模块的语言，避免出现切换后仍是原文的选项
const languages = getLocalTranslationLanguages();

function togglePanel() {
    isOpen = !isOpen;
}

function openPanel() {
    isOpen = true;
}

function closePanel() {
    isOpen = false;
}

function changeLanguage(languageCode: SupportedLanguage) {
    currentLanguage = applyLanguage(languageCode, { persist: true });
    isOpen = false;
}

// 点击外部关闭面板
function handleClickOutside(event: MouseEvent) {
    if (!isOpen) return;
    onClickOutside(event, "translate-panel", "translate-switch", () => {
        isOpen = false;
    });
}

// 其他入口（如快捷键）切换语言时同步高亮状态
function handleLanguageChange() {
    currentLanguage = getCurrentLanguage();
}

// 组件挂载时添加事件监听和初始化默认语言
onMount(() => {
    document.addEventListener("click", handleClickOutside);
    window.addEventListener(I18N_LANGUAGE_EVENT, handleLanguageChange);
    currentLanguage = getCurrentLanguage();
});

onDestroy(() => {
    if (typeof document !== "undefined") {
        document.removeEventListener("click", handleClickOutside);
        window.removeEventListener(I18N_LANGUAGE_EVENT, handleLanguageChange);
    }
});
</script>

<div class="relative z-50" onmouseleave={closePanel}>
    <!-- 语言切换按钮 -->
    <button
        aria-label={i18n(I18nKey.languageSelector)}
        class="btn-plain scale-animation rounded-lg h-11 w-11 active:scale-90 flex items-center justify-center"
        id="translate-switch"
        onclick={() => { if (window.innerWidth < BREAKPOINT_LG) { openPanel(); } else { togglePanel(); } }}
        onmouseenter={openPanel}
    >
        <Icon icon="material-symbols:translate" class="text-[1.25rem] transition" />
    </button>
    <!-- 语言选择面板 -->
    <div id="translate-panel-wrapper" class="fixed top-14.5 pt-5 right-4 w-[calc(100vw-2rem)] max-w-64 md:absolute md:top-11 md:right-0 md:w-64 md:pt-5 transition-all z-50" class:float-panel-closed={!isOpen}>
        <DropdownPanel
            bind:element={translatePanel}
            id="translate-panel"
            class="p-4 w-full"
        >
            <div class="text-sm font-medium text-(--primary) mb-3 px-1">
                {i18n(I18nKey.languageSelector)}
            </div>
            <div class="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto">
                {#each languages as lang}
                    <DropdownItem
                        isActive={currentLanguage === lang.code}
                        onclick={() => changeLanguage(lang.code)}
                        class="gap-3 p-2! h-auto!"
                        isLast={false}
                    >
                        <span class="text-lg transition">{lang.icon}</span>
                        <span class="text-sm transition grow text-left" translate="no">{lang.name}</span>
                        {#if currentLanguage === lang.code}
                            <span class="ml-auto text-(--primary)">✓</span>
                        {/if}
                    </DropdownItem>
                {/each}
            </div>
        </DropdownPanel>
    </div>
</div>

<style>
/* 滚动条样式 */
.overflow-y-auto::-webkit-scrollbar {
    width: 4px;
}

.overflow-y-auto::-webkit-scrollbar-track {
    background: transparent;
}

.overflow-y-auto::-webkit-scrollbar-thumb {
    background: var(--scrollbar-bg);
    border-radius: 2px;
}

.overflow-y-auto::-webkit-scrollbar-thumb:hover {
    background: var(--scrollbar-bg-hover);
}
</style>
