import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from 'firebase/ai';
import { makePrompt, parseHandoff } from './handoff.js';

const env = import.meta.env;
export const configured = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID &&
  env.VITE_FIREBASE_APP_ID && env.VITE_RECAPTCHA_SITE_KEY);
let ai;

export async function generateHandoff(note, allowCloud) {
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
    mode: allowCloud ? InferenceMode.PREFER_ON_DEVICE : InferenceMode.ONLY_ON_DEVICE
  });
  await model.initializeDeviceModel();
  const { response } = await model.generateContent(makePrompt(note));
  return { items: parseHandoff(response.text(), note), source: response.inferenceSource };
}
