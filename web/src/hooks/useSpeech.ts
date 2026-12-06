/**
 * Web Speech API 语音识别 Hook。
 *
 * 语种策略：
 *   - 英语：lang = 'en-US'
 *   - 粤语：优先 'yue-Hant-HK'，浏览器不支持时降级 'zh-HK'
 *
 * 兼容性说明：
 *   - Chrome / Edge / Safari（部分版本）支持 webkitSpeechRecognition
 *   - Firefox 默认不支持，会自动降级为手动输入
 *   - 需要 HTTPS 或 localhost 环境
 *
 * 隐私说明：
 *   - 浏览器的语音识别服务会把音频发送到浏览器厂商的服务器处理
 *   - 因此本 Hook 只在用户主动点击"开始录音"时才启动识别
 */

import { useCallback, useEffect, useRef, useState } from 'react';

export type SpeechLang = 'en-US' | 'yue-Hant-HK' | 'zh-HK';

export interface SpeechState {
  /** 浏览器是否支持语音识别 */
  supported: boolean;
  /** 是否正在识别 */
  listening: boolean;
  /** 是否出错 */
  error: string | null;
  /** 识别中的临时文本 */
  interim: string;
  /** 累计的最终文本 */
  final: string;
  /** 实际生效的语种 */
  activeLang: SpeechLang | null;
  /** 开始识别 */
  start: (lang: SpeechLang) => void;
  /** 停止识别 */
  stop: () => void;
  /** 清空文本 */
  reset: () => void;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: { isFinal: boolean; length: number; [j: number]: { transcript: string } };
  };
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** 检查某个语种是否被当前浏览器支持。 */
export function isLangSupported(lang: string): boolean {
  const ctor = getCtor();
  if (!ctor) return false;
  try {
    const rec = new ctor();
    rec.lang = lang;
    return typeof rec.lang === 'string' && rec.lang.length > 0;
  } catch {
    return false;
  }
}

export function useSpeech(): SpeechState {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [interim, setInterim] = useState('');
  const [final, setFinal] = useState('');
  const [activeLang, setActiveLang] = useState<SpeechLang | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalRef = useRef('');

  useEffect(() => {
    setSupported(Boolean(getCtor()));
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        /* noop */
      }
    };
  }, []);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* noop */
    }
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    finalRef.current = '';
    setFinal('');
    setInterim('');
    setError(null);
  }, []);

  const start = useCallback((lang: SpeechLang) => {
    const Ctor = getCtor();
    if (!Ctor) {
      setError('当前浏览器不支持语音识别，请使用手动输入。');
      return;
    }

    // 粤语优先使用 yue-Hant-HK，不支持则降级 zh-HK
    let effectiveLang: SpeechLang = lang;
    if (lang === 'yue-Hant-HK' && !isLangSupported('yue-Hant-HK')) {
      effectiveLang = 'zh-HK';
    }

    try {
      recognitionRef.current?.abort();
    } catch {
      /* noop */
    }

    setError(null);
    setInterim('');
    finalRef.current = '';
    setFinal('');

    const recognition = new Ctor();
    recognition.lang = effectiveLang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setActiveLang(effectiveLang);
    };

    recognition.onresult = (event) => {
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalRef.current += transcript;
        } else {
          interimText += transcript;
        }
      }
      setInterim(interimText);
      setFinal(finalRef.current);
    };

    recognition.onerror = (event) => {
      const map: Record<string, string> = {
        'no-speech': '没有检测到语音，请再试一次。',
        'audio-capture': '无法访问麦克风，请检查浏览器权限。',
        'not-allowed': '麦克风权限被拒绝，请在浏览器设置中允许。',
        network: '语音识别服务网络异常，请改用手动输入。',
        'language-not-supported': '当前浏览器不支持该语种，已尝试降级，请改用手动输入。',
      };
      setError(map[event.error] ?? `语音识别出错：${event.error}`);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      setInterim('');
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      setError('无法启动语音识别，请改用手动输入。');
      setListening(false);
    }
  }, []);

  return { supported, listening, error, interim, final, activeLang, start, stop, reset };
}
