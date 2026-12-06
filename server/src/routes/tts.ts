/** 粤语人声朗读接口：GET /api/tts?text=…&voice=hiumaan */
import { Router } from 'express';
import {
  CANTONESE_VOICES, MANDARIN_VOICES, resolveVoice, resolveMandarinVoice,
  synthesizeCantonese, synthesizeMandarin, ttsInfo,
  type CantoneseVoiceId, type MandarinVoiceId,
} from '../lib/cantoneseTts.js';

export const ttsRouter = Router();

ttsRouter.get('/tts/voices', (_req, res) => {
  res.json({
    voices: CANTONESE_VOICES,
    mandarinVoices: MANDARIN_VOICES,
    info: ttsInfo(),
  });
});

ttsRouter.get('/tts', async (req, res) => {
  const text = typeof req.query.text === 'string' ? req.query.text.trim() : '';
  const voiceId = typeof req.query.voice === 'string' ? req.query.voice : '';
  const locale = typeof req.query.locale === 'string' ? req.query.locale : 'zh-HK';
  const mandarin = locale === 'zh-CN';
  const valid = mandarin ? resolveMandarinVoice(voiceId) : resolveVoice(voiceId);
  if (!text || text.length > 160 || !valid) {
    res.status(400).json({
      error: 'invalid_tts_request',
      message: 'text 需为 1-160 字符，voice 须为白名单声线',
      voices: (mandarin ? MANDARIN_VOICES : CANTONESE_VOICES).map((v) => v.id),
    });
    return;
  }
  try {
    const audio = mandarin
      ? await synthesizeMandarin(text, voiceId as MandarinVoiceId)
      : await synthesizeCantonese(text, voiceId as CantoneseVoiceId);
    res.set('Content-Type', 'audio/mpeg');
    res.set('Cache-Control', 'public, max-age=604800');
    res.set('X-Voice-Locale', mandarin ? 'zh-CN' : 'zh-HK');
    res.send(audio);
  } catch (err) {
    res.status(503).json({
      error: 'tts_unavailable',
      message: err instanceof Error ? err.message : '语音服务暂不可用',
    });
  }
});
