import { useCallback, useEffect, useState } from 'react';

const dictionaries = {
  ru: {
    tagline: 'студия синтеза речи',
    settings: 'Настройки',
    quota: 'Символы',
    unlimited: 'без лимита',
    search: 'Поиск по истории',
    history: 'История',
    empty: 'Пока ничего не сгенерировано',
    rename: 'Переименовать',
    delete: 'Удалить',
    exportAll: 'Экспорт всех (.zip)',
    text: 'Текст',
    placeholder: 'Введите текст или перетащите сюда .txt файл…',
    chars: 'символов',
    voice: 'Голос',
    noVoices: 'Голоса не заданы — добавьте их в настройках',
    speed: 'Скорость речи',
    stability: 'Стабильность',
    volume: 'Громкость',
    generate: 'Сгенерировать',
    generating: 'Синтезируем…',
    splitMode: 'Разбить на предложения',
    result: 'Результат',
    download: 'Скачать',
    regenerate: 'Перегенерировать',
    segments: 'Фрагменты',
    dropHere: 'Отпустите файл — текст подставится в поле',
    provider: 'Бэкенд',
    apiKey: 'API-ключ',
    baseUrl: 'URL сервиса',
    model: 'Модель / голосовая модель',
    format: 'Формат аудио',
    quotaLimit: 'Лимит символов (0 — без лимита)',
    resetQuota: 'Сбросить счётчик',
    save: 'Сохранить',
    close: 'Закрыть',
    voicesList: 'Голоса',
    refreshVoices: 'Загрузить с сервиса',
    addVoice: 'Добавить голос',
    keySaved: 'ключ сохранён',
    bodyTemplate: 'Шаблон тела запроса',
    headers: 'Дополнительные заголовки (JSON)',
    saved: 'Сохранено',
  },
  en: {
    tagline: 'speech synthesis studio',
    settings: 'Settings',
    quota: 'Characters',
    unlimited: 'unlimited',
    search: 'Search history',
    history: 'History',
    empty: 'Nothing generated yet',
    rename: 'Rename',
    delete: 'Delete',
    exportAll: 'Export all (.zip)',
    text: 'Text',
    placeholder: 'Type text or drop a .txt file here…',
    chars: 'characters',
    voice: 'Voice',
    noVoices: 'No voices configured — add them in settings',
    speed: 'Speaking rate',
    stability: 'Stability',
    volume: 'Volume',
    generate: 'Generate',
    generating: 'Synthesizing…',
    splitMode: 'Split into sentences',
    result: 'Result',
    download: 'Download',
    regenerate: 'Regenerate',
    segments: 'Segments',
    dropHere: 'Drop the file to load its text',
    provider: 'Backend',
    apiKey: 'API key',
    baseUrl: 'Service URL',
    model: 'Model / voice model',
    format: 'Audio format',
    quotaLimit: 'Character quota (0 = unlimited)',
    resetQuota: 'Reset counter',
    save: 'Save',
    close: 'Close',
    voicesList: 'Voices',
    refreshVoices: 'Fetch from service',
    addVoice: 'Add voice',
    keySaved: 'key stored',
    bodyTemplate: 'Request body template',
    headers: 'Extra headers (JSON)',
    saved: 'Saved',
  },
};

export const locales = [
  { id: 'ru', label: 'RU' },
  { id: 'en', label: 'EN' },
];

export function useI18n() {
  const [locale, setLocale] = useState(() => localStorage.getItem('eho.locale') || 'ru');

  useEffect(() => {
    localStorage.setItem('eho.locale', locale);
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback((key) => dictionaries[locale][key] ?? dictionaries.ru[key] ?? key, [locale]);
  return { locale, setLocale, t };
}
