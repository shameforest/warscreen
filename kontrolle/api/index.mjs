import { kontrolle } from '../lib/kern.mjs';
const antworte = kontrolle(process.env);
export default { fetch: antworte };
