// Vercel entry: it only looks for Express in root files like this one; the app lives in server/index.js
import 'express';
export { default } from './server/index.js';
