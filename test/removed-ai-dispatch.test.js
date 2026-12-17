import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compileFunction } from 'node:vm';
import { normalizar } from '../dados/src/utils/helpers.js';

const dispatcher = readFileSync(new URL('../dados/src/index.js', import.meta.url), 'utf8');
const removedReply = 'Esse comando foi removido.';

function dispatcherSection(start, end) {
  const first = dispatcher.search(start);
  assert.notEqual(first, -1, 'dispatcher test boundary is missing');
  const tail = dispatcher.slice(first);
  const last = tail.search(end);
  assert.ok(last > 0, 'dispatcher test end boundary is missing or out of order');
  return tail.slice(0, last);
}

// The dispatcher has no independent command parser export. Run its real command
// prelude with synthetic messages instead of importing the live bot entry point.
function dispatch(body, { groupData = {}, aliases = [] } = {}) {
  const args = [];
  const replies = [];
  const run = compileFunction(
    `let q = '';
    ${dispatcherSection(/^    const groupPrefix =/m, /^    const isPremium =/m)}
    return { command, args };`,
    ['body', 'groupData', 'prefixo', 'loadCommandAliases', 'normalizar', 'args', 'reply']
  );
  const outcome = run(body, groupData, '/', () => aliases, normalizar, args, (text) => {
    replies.push(text);
    return 'reply sent';
  });
  return { outcome, replies };
}

const retiredCommands = {
  menu: ['menuia'],
  models: [
    'gemma', 'gemma2', 'phi', 'phi3', 'qwen', 'qwen2', 'qwen3', 'llama', 'llama3',
    'baichuan', 'baichuan2', 'marin', 'kimi', 'kimik2', 'mistral', 'magistral',
    'rakutenai', 'rocket', 'yi', 'swallow', 'falcon', 'qwencoder', 'codegemma'
  ],
  assistant: ['assistente', 'assistent', 'iaclear', 'limparhist'],
  horoscope: ['horoscopo', 'signo', 'signos'],
  debate: ['debater', 'debate'],
  story: ['historiainterativa', 'storyinteractive', 'aventura']
};

for (const [feature, commands] of Object.entries(retiredCommands)) {
  for (const command of commands) {
    test(`retired ${feature} command /${command} replies once and stops dispatch`, () => {
      assert.deepEqual(dispatch(`/${command}`), {
        outcome: 'reply sent',
        replies: [removedReply]
      });
    });
  }
}

test('retirement applies after prefix, whitespace, case and accent normalization', () => {
  assert.deepEqual(dispatch('  !! HORÓSCOPO leão  ', { groupData: { customPrefix: '!!' } }), {
    outcome: 'reply sent',
    replies: [removedReply]
  });
});

test('an alias with preset arguments cannot reach a retired command', () => {
  assert.deepEqual(dispatch('/previsao hoje', {
    aliases: [{ alias: 'previsao', command: 'horoscopo', fixedParams: 'leão' }]
  }), {
    outcome: 'reply sent',
    replies: [removedReply]
  });
});

for (const body of ['menuia', '/menuia']) {
  test(`plain text or the wrong group prefix does not reject ${JSON.stringify(body)}`, () => {
    assert.deepEqual(dispatch(body, { groupData: { customPrefix: '!!' } }), {
      outcome: { command: null, args: [] },
      replies: []
    });
  });
}

for (const [body, command, args] of [
  ['/ ping teste', 'ping', ['teste']],
  ['/menuiaextra', 'menuiaextra', []]
]) {
  test(`${body} passes the removal guard`, () => {
    assert.deepEqual(dispatch(body), { outcome: { command, args }, replies: [] });
  });
}

test('a bot mention does not activate the retired assistant in a legacy enabled group', () => {
  const run = compileFunction(
    `${dispatcherSection(/^    const isAssistente =/m, /^    const isModoLite =/m)}
    ${dispatcherSection(/^    const _botShort =/m, /^      if \(budy2\.replaceAll/m)}
      onAssistantEntry();
    }`,
    ['groupData', 'nazu', 'info', 'isCmd', 'budy2', 'menc_os2', 'botNumber', 'onAssistantEntry']
  );

  const botNumber = '123456';
  let entries = 0;
  run(
    { assistente: true },
    { user: { id: `${botNumber}:1@s.whatsapp.net` } },
    { key: { fromMe: false } },
    false,
    `@${botNumber} qual é a previsão?`,
    botNumber,
    botNumber,
    () => { entries++; }
  );
  assert.equal(entries, 0);
});

test('the dispatcher has no startup import of the deleted Gemini module', () => {
  assert.doesNotMatch(dispatcher, /['"][^'"]*\/private\/gemini\.js['"]/);
});

test('the private module loader registers surviving modules without requesting expanded AI', async () => {
  const source = readFileSync(new URL('../dados/src/funcs/exports.js', import.meta.url), 'utf8');
  const start = source.indexOf('// --- private (ESM via dynamic import) ---');
  const end = source.indexOf('// --- JSONs', start);
  assert.ok(start >= 0 && end > start, 'private loader section is missing');

  const remaining = {
    './private/ia.js': {
      makeAssistentRequest() {},
      makeCognimaRequest() {}
    },
    './private/temuScammer.js': { default: {} },
    './private/antitoxic.js': { default: {} },
    './private/antipalavra.js': { default: {} }
  };

  // Replace only the import boundary so the loader uses inert module fixtures.
  // This also makes any attempt to load a retired module fail the test.
  const run = compileFunction(
    `return (async () => {
      const modules = {};
      ${source.slice(start, end).replace(/\bimport\(/g, 'load(')}
      return modules;
    })();`,
    ['load']
  );

  const modules = await run(async (specifier) => {
    assert.ok(Object.hasOwn(remaining, specifier), `unexpected private module: ${specifier}`);
    return remaining[specifier];
  });

  assert.ok(!Object.hasOwn(modules, 'iaExpanded'));
  assert.equal(modules.ia.makeCognimaRequest, remaining['./private/ia.js'].makeCognimaRequest);
  assert.equal(modules.temuScammer, remaining['./private/temuScammer.js'].default);
  assert.equal(modules.antitoxic, remaining['./private/antitoxic.js'].default);
  assert.equal(modules.antipalavra, remaining['./private/antipalavra.js'].default);
});
