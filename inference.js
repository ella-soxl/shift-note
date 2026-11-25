import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from 'firebase/ai';
import { makePrompt, parseHandoff } from './handoff.js';

const env = import.meta.env;
export const configured = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID &&
  env.VITE_FIREBASE_APP_ID && env.VITE_RECAPTCHA_SITE_KEY);
let ai;

async function getModel(allowCloud, mode) {
  if (!ai) {
    const app = initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      appId: env.VITE_FIREBASE_APP_ID
    });
    if (env.DEV && env.VITE_APP_CHECK_DEBUG === 'true' &&
        ['localhost', '127.0.0.1'].includes(location.hostname)) {
      globalThis.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true
    });
    ai = getAI(app, { backend: new GoogleAIBackend() });
  }
  const model = getGenerativeModel(ai, {
    mode: mode ?? (allowCloud ? InferenceMode.PREFER_ON_DEVICE : InferenceMode.ONLY_ON_DEVICE)
  });
  await model.initializeDeviceModel();
  return model;
}

export async function generateHandoff(note, allowCloud) {
  const model = await getModel(allowCloud);
  const { response } = await model.generateContent(makePrompt(note));
  return { items: parseHandoff(response.text(), note), source: response.inferenceSource };
}

export async function compareCloudDrafts(note, onResult) {
  const model = await getModel(true, InferenceMode.ONLY_IN_CLOUD);
  const baselinePrompt = 'Summarize this shift log for the next shift in the language of the note. Include important pending tasks, owners and deadlines when stated.\n' + JSON.stringify(note);
  for (const [arm, prompt] of [['baseline', baselinePrompt], ['structured', makePrompt(note)]]) {
    const started = performance.now();
    try {
      const { response } = await model.generateContent(prompt);
      const raw = response.text();
      const timing = Math.round(performance.now() - started);
      try {
        const items = arm === 'structured' ? parseHandoff(raw, note) : null;
        onResult({ arm, source: response.inferenceSource, raw, items, timing });
      } catch (error) {
        onResult({ arm, source: response.inferenceSource, raw, error: error.message, timing });
      }
    } catch (error) {
      onResult({ arm, error: error.code ?? error.name, timing: Math.round(performance.now() - started) });
    }
  }
}
