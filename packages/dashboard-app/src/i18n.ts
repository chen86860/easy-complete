import { createContext, useContext } from "react";

const en = {
  "nav.appearance": "Appearance",
  "nav.general": "General",
  "nav.behavior": "Autocomplete",
  "nav.about": "About",
  "nav.saveError": "Error saving",

  "theme.title": "Suggestion Popup Theme",
  "theme.basic": "Basic",
  "theme.lightThemes": "Light Themes",
  "theme.darkThemes": "Dark Themes",
  "theme.dark": "Dark",
  "theme.light": "Light",
  "theme.system": "System",
  "appearance.language": "Language",
  "appearance.displayLanguage": "Display Language",
  "appearance.displayLanguageDescription":
    "The update window switches after Easy Complete restarts",
  "appearance.followSystem": "Follow System",
  "appearance.english": "English",
  "appearance.simplifiedChinese": "简体中文",
  "appearance.typography": "Typography",
  "appearance.fontFamily": "Font Family",
  "appearance.fontFamilyDescription":
    "Name of a font installed on your Mac, such as JetBrains Mono",
  "appearance.systemDefault": "System default",
  "appearance.fontSize": "Font Size",
  "appearance.dimensions": "Popup Size",
  "appearance.maxWidth": "Max Width",
  "appearance.maxHeight": "Max Height",
  "autocomplete.popup": "Popup",
  "autocomplete.commandSources": "Command Sources",
  "behavior.showAfterTabDescription":
    "With a single match, Tab completes it directly",
  "behavior.insertTrailingSpaceDescription":
    "After accepting a subcommand or option",
  "behavior.historyModeDescription":
    "Read from your shell's own history. Easy Complete keeps no separate record",
  "autocomplete.runDirectly": "Run as Typed",
  "autocomplete.disableForCommands": "Turn Off for Commands",
  "autocomplete.disableForCommandsDescription":
    "Comma-separated. Also stops their online lookups",
  "autocomplete.disableForCommandsPlaceholder": "e.g. npm, pnpm",
  "appearance.fontSizeDescription": "Text size in the popup",
  "appearance.maxWidthDescription": "The popup shrinks to fit shorter content",

  "behavior.startupAndTrigger": "Startup & Background",
  "behavior.launchAtLogin": "Launch at Login",
  "behavior.silentLaunch": "Silent Launch",
  "behavior.silentLaunchDescription":
    "Start without opening this settings window",
  "behavior.showMenubarIcon": "Show Menu Bar Icon",
  "behavior.showMenubarIconDescription":
    "When hidden, open Easy Complete again to reach settings",
  "behavior.keepAutocompleteReady": "Always Keep Autocomplete Ready",
  "behavior.keepAutocompleteReadyDescription":
    "The first suggestion appears faster, but it uses more memory",
  "behavior.showAfterTab": "Show Only After Tab",
  "behavior.suggestions": "Matching & Sorting",
  "behavior.fuzzyMatching": "Fuzzy Matching",
  "behavior.fuzzyMatchingDescription":
    "Match typed characters in order, not only from the start",
  "behavior.firstTokenCompletion": "Suggest Commands While Typing",
  "behavior.firstTokenCompletionDescription":
    "For example, suggest git when you type gi",
  "behavior.helpFallback": "Learn Commands From Their Help",
  "behavior.helpFallbackDescription":
    "Read --help when a command has no built-in completions. Only runs compiled programs and Python, Node or Ruby scripts",
  "behavior.clearHelpCache": "Learned Command Cache",
  "behavior.clearHelpCacheDescription": "Clear it to read --help again",
  "behavior.clearHelpCacheButton": "Clear Cache",
  "behavior.clearHelpCacheDone": "Cleared",
  "behavior.onlyInstalledCommands": "Only Complete Installed Commands",
  "behavior.onlyInstalledCommandsDescription":
    "Shell builtins, functions, aliases and remote sessions are not affected",
  "behavior.sortOrder": "Sort Order",
  "behavior.byRelevance": "Recently used first",
  "behavior.alphabetical": "Alphabetical",
  "behavior.keyboardAndInsertion": "Keys & Insertion",
  "behavior.tabBehavior": "Tab Key",
  "behavior.tabBehaviorDescription":
    "The prefix is the start every suggestion shares",
  "behavior.tabPrefixThenNavigate": "Prefix, else move down",
  "behavior.tabPrefixOnly": "Prefix only",
  "behavior.tabPrefixThenInsert": "Prefix, else accept",
  "behavior.tabNavigateOnly": "Move down only",
  "behavior.insertTrailingSpace": "Insert Trailing Space",
  "behavior.showAutoExecuteSuggestion": "Show Run-as-Typed Entry (↪)",
  "behavior.showAutoExecuteSuggestionDescription":
    "Press Enter on it to run the command as typed. Hidden when Show Only After Tab is on",
  "behavior.executeAfterTrailingSpace": "Pin After a Trailing Space",
  "behavior.runDangerousCommands": "Allow for Dangerous Commands",
  "behavior.runDangerousCommandsDescription":
    "Commands marked dangerous, such as rm -rf, also get ↪, so a single Enter runs them",
  "behavior.history": "History",
  "behavior.historyMode": "History Suggestions",
  "behavior.showWithCompletions": "With completions",
  "behavior.historyOnly": "History only",
  "behavior.off": "Off",
  "behavior.mergeAllShells": "Merge zsh and bash History",
  "behavior.historyCommand": "History Source Command",
  "behavior.historyCommandDescription":
    "Prints one past command per line, used instead of your shell's history, such as atuin search --cmd-only",
  "behavior.historyCommandPlaceholder": "Default",

  "about.troubleshooting": "Troubleshooting",
  "about.somethingNotWorking": "Something not working?",
  "about.diagnosticDescription":
    "Run ec doctor in a terminal to check the shell integration, permissions and background processes",
  "about.copied": "Copied!",
  "about.failed": "Failed",
  "about.copy": "Copy",
  "about.copyCommand": "Copy Command",
  "about.openGitHub": "Open GitHub",
  "about.runDiagnostics": "Run Diagnostics",
  "about.checkNow": "Check Now",
  "about.checkingForUpdates": "Checking…",
  "about.stillStuck": "Include the diagnostic output in your report",
  "about.reportIssue": "Report an Issue",
  "about.tagline": "Terminal autocomplete for macOS",
  "about.copyVersionInfo": "Copy version info",
  "about.copiedShort": "Copied",
  "about.copyFailed": "Copy failed",
  "about.version": "Version",
  "about.checkForUpdates": "Check for Updates",
  "about.updates": "Updates",
  "about.checkAutomatically": "Check for Updates Automatically",
  "about.checkAutomaticallyDescription":
    "Checks once a day and asks before installing a new version",
  "about.betaUpdates": "Receive Beta Updates",
  "about.betaUpdatesDescription": "Prerelease builds may be less stable",
  "about.privacy": "Privacy",
  "about.shareUsageData": "Share Anonymous Usage Data",
  "about.shareUsageDataDescription":
    "App and macOS version, shell and terminal name, and daily counts of completions shown and accepted. Never commands or paths",
  "about.privacyPolicy": "Privacy Policy",
  "about.viewPolicy": "View Policy",
  "about.releaseNotes": "Release Notes",
  "about.openSourceLicenses": "Open Source Licenses",
  "about.licensePrefix": "Open source under the MIT License · Based on the",
  "about.upstreamName": "Amazon Q Developer CLI",

  "permission.status.checking": "Checking",
  "permission.status.ready": "Ready",
  "permission.status.missing": "Needs setup",
  "permission.status.error": "Needs attention",
  "permission.accessibility.title": "Accessibility",
  "permission.accessibility.description":
    "Finds the focused terminal window and places the popup next to your cursor.",
  "permission.accessibility.repair": "Grant Accessibility",
  "permission.shellIntegration.title": "Shell Integration",
  "permission.shellIntegration.description":
    "Adds a hook to your zsh, bash and fish config so completions follow the command you type.",
  "permission.shellIntegration.repair": "Install",
  "permission.inputMethod.title": "Input Method",
  "permission.inputMethod.description":
    "Tracks the cursor in Ghostty, Kitty, WezTerm and similar terminals, reading only its position. Terminal.app and iTerm2 don't need it.",
  "permission.inputMethod.repair": "Install",
  "permission.inputMethod.neededBy":
    "Needed to track the cursor in {terminals}. Reads only the cursor position.",
  "permission.skip": "Skip",
  "permission.privacyPolicy": "Privacy Policy",
  "permission.terminalListSeparator": ", ",
  "permission.terminalListMore": "{list} and others",
  "permission.optional": "Optional",
  "permission.checkError": "Unable to check this requirement.",
  "permission.accessibilityFirst": "Needs Accessibility first.",
  "permission.working": "Working...",
  "permission.finishSetup": "Finish Setup",
  "permission.finishSetupDescription":
    "Easy Complete needs these to show completions in your terminal.",
  "permission.checking": "Checking...",
  "permission.checkAgain": "Check Again",
  "permission.fixAll": "Fix All",
  "permission.shareUsageData": "Share anonymous usage data",
  "permission.shareUsageDataDescription":
    "Helps improve Easy Complete: app and macOS version, shell, terminal and daily completion counts. Never commands or paths. Change it in About → Privacy.",
} as const;

export type TranslationKey = keyof typeof en;
export const TRANSLATION_KEYS = Object.keys(en) as TranslationKey[];
export type Locale = "en" | "zh-CN";
export type LocalePreference = "system" | Locale;

const zhCN: Record<TranslationKey, string> = {
  "nav.appearance": "外观",
  "nav.general": "通用",
  "nav.behavior": "补全",
  "nav.about": "关于",
  "nav.saveError": "保存失败",

  "theme.title": "补全弹窗主题",
  "theme.basic": "基础",
  "theme.lightThemes": "浅色主题",
  "theme.darkThemes": "深色主题",
  "theme.dark": "深色",
  "theme.light": "浅色",
  "theme.system": "跟随系统",
  "appearance.language": "语言",
  "appearance.displayLanguage": "显示语言",
  "appearance.displayLanguageDescription":
    "更新窗口在重启 Easy Complete 后切换",
  "appearance.followSystem": "跟随系统",
  "appearance.english": "English",
  "appearance.simplifiedChinese": "简体中文",
  "appearance.typography": "字体",
  "appearance.fontFamily": "字体名称",
  "appearance.fontFamilyDescription":
    "填写本机已安装的字体名，例如 JetBrains Mono",
  "appearance.systemDefault": "系统默认",
  "appearance.fontSize": "字体大小",
  "appearance.dimensions": "弹窗尺寸",
  "appearance.maxWidth": "最大宽度",
  "appearance.maxHeight": "最大高度",
  "autocomplete.popup": "弹出方式",
  "autocomplete.commandSources": "命令来源",
  "behavior.showAfterTabDescription": "只有一个候选时，按 Tab 直接补全",
  "behavior.insertTrailingSpaceDescription": "采用子命令或选项后加一个空格",
  "behavior.historyModeDescription":
    "读取 Shell 自己的历史，Easy Complete 不额外记录",
  "autocomplete.runDirectly": "直接运行",
  "autocomplete.disableForCommands": "为这些命令关闭补全",
  "autocomplete.disableForCommandsDescription":
    "用逗号分隔，这些命令也不会联网查询",
  "autocomplete.disableForCommandsPlaceholder": "例如 npm, pnpm",
  "appearance.fontSizeDescription": "补全弹窗中的文字大小",
  "appearance.maxWidthDescription": "内容较少时弹窗会自动缩小",

  "behavior.startupAndTrigger": "启动与后台",
  "behavior.launchAtLogin": "登录时启动",
  "behavior.silentLaunch": "静默启动",
  "behavior.silentLaunchDescription": "启动时不打开设置窗口",
  "behavior.showMenubarIcon": "显示菜单栏图标",
  "behavior.showMenubarIconDescription":
    "隐藏后，再次打开 Easy Complete 即可进入设置",
  "behavior.keepAutocompleteReady": "始终保持补全就绪",
  "behavior.keepAutocompleteReadyDescription": "第一次补全更快，但占用更多内存",
  "behavior.showAfterTab": "按 Tab 才显示",
  "behavior.suggestions": "匹配与排序",
  "behavior.fuzzyMatching": "模糊匹配",
  "behavior.fuzzyMatchingDescription":
    "按顺序包含输入的字符即可匹配，不必从开头输入",
  "behavior.firstTokenCompletion": "输入时提示命令名",
  "behavior.firstTokenCompletionDescription": "例如输入 gi 时提示 git",
  "behavior.helpFallback": "从帮助信息学习命令",
  "behavior.helpFallbackDescription":
    "没有内置补全时读取命令的 --help。只运行编译好的程序和 Python、Node、Ruby 脚本",
  "behavior.clearHelpCache": "已学习命令缓存",
  "behavior.clearHelpCacheDescription": "清除后会重新读取 --help",
  "behavior.clearHelpCacheButton": "清除缓存",
  "behavior.clearHelpCacheDone": "已清除",
  "behavior.onlyInstalledCommands": "仅补全已安装的命令",
  "behavior.onlyInstalledCommandsDescription":
    "Shell 内建命令、函数、别名和远程会话不受影响",
  "behavior.sortOrder": "排序方式",
  "behavior.byRelevance": "最近使用优先",
  "behavior.alphabetical": "按字母顺序",
  "behavior.keyboardAndInsertion": "按键与插入",
  "behavior.tabBehavior": "Tab 键行为",
  "behavior.tabBehaviorDescription": "前缀指所有候选共同的开头部分",
  "behavior.tabPrefixThenNavigate": "补全前缀，否则下移",
  "behavior.tabPrefixOnly": "只补全前缀",
  "behavior.tabPrefixThenInsert": "补全前缀，否则采用",
  "behavior.tabNavigateOnly": "只下移",
  "behavior.insertTrailingSpace": "自动插入尾随空格",
  "behavior.showAutoExecuteSuggestion": "显示「直接运行」项（↪）",
  "behavior.showAutoExecuteSuggestionDescription":
    "选中后按 Enter，原样运行当前输入。开启「按 Tab 才显示」时不显示",
  "behavior.executeAfterTrailingSpace": "空格结尾时置顶",
  "behavior.runDangerousCommands": "危险命令也可直接运行",
  "behavior.runDangerousCommandsDescription":
    "rm -rf 等被标记为危险的命令也会显示 ↪，按一下 Enter 就会执行",
  "behavior.history": "历史记录",
  "behavior.historyMode": "历史建议",
  "behavior.showWithCompletions": "与补全一起显示",
  "behavior.historyOnly": "只显示历史",
  "behavior.off": "关闭",
  "behavior.mergeAllShells": "合并 zsh 和 bash 历史",
  "behavior.historyCommand": "历史来源命令",
  "behavior.historyCommandDescription":
    "每行输出一条历史命令，代替 Shell 自带的历史，例如 atuin search --cmd-only",
  "behavior.historyCommandPlaceholder": "默认",

  "about.troubleshooting": "故障排查",
  "about.somethingNotWorking": "遇到问题？",
  "about.diagnosticDescription":
    "在终端运行 ec doctor，检查 Shell 集成、权限和后台进程",
  "about.copied": "已复制",
  "about.failed": "复制失败",
  "about.copy": "复制",
  "about.copyCommand": "复制命令",
  "about.openGitHub": "打开 GitHub",
  "about.runDiagnostics": "运行诊断",
  "about.checkNow": "立即检查",
  "about.checkingForUpdates": "检查中…",
  "about.stillStuck": "请在报告中附上诊断结果",
  "about.reportIssue": "报告问题",
  "about.tagline": "适用于 macOS 的终端自动补全",
  "about.copyVersionInfo": "复制版本信息",
  "about.copiedShort": "已复制",
  "about.copyFailed": "复制失败",
  "about.version": "版本",
  "about.checkForUpdates": "检查更新",
  "about.updates": "更新",
  "about.checkAutomatically": "自动检查更新",
  "about.checkAutomaticallyDescription": "每天检查一次，有新版本时提示你安装",
  "about.betaUpdates": "接收 Beta 版更新",
  "about.betaUpdatesDescription": "预览版可能不够稳定",
  "about.privacy": "隐私",
  "about.shareUsageData": "共享匿名使用数据",
  "about.shareUsageDataDescription":
    "应用和系统版本、Shell、终端及每日补全次数，不含命令和路径",
  "about.privacyPolicy": "隐私政策",
  "about.viewPolicy": "查看政策",
  "about.releaseNotes": "发行说明",
  "about.openSourceLicenses": "开源许可证",
  "about.licensePrefix": "基于 MIT 许可证开源 · 项目基于",
  "about.upstreamName": "Amazon Q Developer CLI",

  "permission.status.checking": "检查中",
  "permission.status.ready": "已就绪",
  "permission.status.missing": "需要设置",
  "permission.status.error": "需要处理",
  "permission.accessibility.title": "辅助功能",
  "permission.accessibility.description":
    "用于找到当前聚焦的终端窗口，并把补全弹窗放在光标旁。",
  "permission.accessibility.repair": "授予权限",
  "permission.shellIntegration.title": "Shell 集成",
  "permission.shellIntegration.description":
    "在 zsh、bash、fish 的配置文件中添加钩子，让补全跟上你正在输入的命令。",
  "permission.shellIntegration.repair": "安装",
  "permission.inputMethod.title": "输入法",
  "permission.inputMethod.description":
    "在 Ghostty、Kitty、WezTerm 等终端中跟踪光标，只读取光标位置。Terminal.app 和 iTerm2 无需安装。",
  "permission.inputMethod.repair": "安装",
  "permission.inputMethod.neededBy":
    "{terminals} 需要它跟踪光标，只读取光标位置。",
  "permission.skip": "跳过",
  "permission.privacyPolicy": "隐私政策",
  "permission.terminalListSeparator": "、",
  "permission.terminalListMore": "{list} 等终端",
  "permission.optional": "可选",
  "permission.checkError": "无法检查此要求。",
  "permission.accessibilityFirst": "需要先授予辅助功能权限。",
  "permission.working": "处理中…",
  "permission.finishSetup": "完成设置",
  "permission.finishSetupDescription":
    "授予以下权限后，Easy Complete 即可在终端中显示补全。",
  "permission.checking": "检查中…",
  "permission.checkAgain": "重新检查",
  "permission.fixAll": "全部修复",
  "permission.shareUsageData": "共享匿名使用数据",
  "permission.shareUsageDataDescription":
    "帮助改进 Easy Complete：应用和系统版本、Shell、终端及每日补全次数，不含命令和路径。可在「关于 → 隐私」中关闭。",
};

const dictionaries: Record<Locale, Record<TranslationKey, string>> = {
  en,
  "zh-CN": zhCN,
};

export type I18nContextValue = {
  locale: Locale;
  localePreference: LocalePreference;
  setLocalePreference: (preference: LocalePreference) => void;
  t: (key: TranslationKey) => string;
};

const defaultValue: I18nContextValue = {
  locale: "en",
  localePreference: "system",
  setLocalePreference: () => {},
  t: (key) => en[key],
};

export const I18nContext = createContext<I18nContextValue>(defaultValue);

export function detectLocale(): Locale {
  if (typeof navigator === "undefined") return "en";

  const language = navigator.languages[0] ?? navigator.language;
  return language.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
}

export function isLocalePreference(value: unknown): value is LocalePreference {
  return value === "system" || value === "en" || value === "zh-CN";
}

export function getTranslation(locale: Locale, key: TranslationKey) {
  return dictionaries[locale][key];
}

export function useI18n() {
  return useContext(I18nContext);
}
