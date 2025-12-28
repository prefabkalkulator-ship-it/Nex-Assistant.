import { searchKnowledgeBase } from './services/vertexSearch.ts';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function run() {
    console.log('Test run start...');
    try {
        await searchKnowledgeBase('test');
    } catch (e: any) {
        console.log('Caught expected error (if key missing):', e.message);
    }
}
run();
