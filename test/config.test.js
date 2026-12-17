import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const configurator = fileURLToPath(new URL('../dados/src/.scripts/config.js', import.meta.url));

async function configure(t, existingConfig) {
    const cwd = await mkdtemp(join(tmpdir(), 'config-test-'));
    t.after(() => rm(cwd, { recursive: true, force: true }));
    const configPath = join(cwd, 'dados', 'src', 'config.json');

    if (existingConfig !== undefined) {
        await mkdir(dirname(configPath), { recursive: true });
        await writeFile(configPath, JSON.stringify(existingConfig));
    }

    const answers = ['Dono', '5592999999999', 'Nazuna', '', '', 'n'];
    const run = execFileAsync(process.execPath, [configurator], {
        cwd,
        env: { ...process.env, TERMUX_VERSION: 'test' },
        timeout: 5000,
    });
    const { stdin, stdout } = run.child;
    let pending = '';
    // Readline waits for each answer separately; sending every line at once drops later answers.
    stdout.on('data', (chunk) => {
        pending += chunk;
        const prompt = '--> ';
        let index;
        while ((index = pending.indexOf(prompt)) !== -1 && answers.length > 0) {
            pending = pending.slice(index + prompt.length);
            const answer = `${answers.shift()}\n`;
            if (answers.length === 0) stdin.end(answer);
            else stdin.write(answer);
        }
    });
    // A failed child can close stdin early; execFile reports its exit and output below.
    stdin.on('error', () => {});

    try {
        await run;
    } catch (error) {
        assert.fail(`O configurador não terminou com sucesso: ${error.message}\n${error.stdout}`);
    }
    assert.deepEqual(answers, [], 'O configurador deve receber todas as respostas');
    return JSON.parse(await readFile(configPath, 'utf8'));
}

test('uma configuração nova grava o modo de aluguel como "off"', async (t) => {
    const config = await configure(t);
    assert.equal(config.modoaluguel, 'off');
});

test('uma configuração antiga sem modo de aluguel recebe o padrão "off"', async (t) => {
    const config = await configure(t, { prefixo: '?' });
    assert.equal(config.modoaluguel, 'off');
});

test('uma configuração existente mantém o modo de aluguel "on"', async (t) => {
    const config = await configure(t, { modoaluguel: 'on' });
    assert.equal(config.modoaluguel, 'on');
});
