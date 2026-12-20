import { getStore } from '@netlify/blobs';
import { handle } from '../lib/board.mjs';

export default async (req) => handle(req, getStore({ name: 'sfl-ranking', consistency: 'strong' }));

export const config = { path: '/api/scores' };
