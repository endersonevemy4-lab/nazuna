import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import toolsMenu from '../dados/src/menus/ferramentas.js';
import adminMenu from '../dados/src/menus/menuadm.js';
import ownerMenu from '../dados/src/menus/menudono.js';

const menus = [
  {
    name: 'tools',
    render: toolsMenu,
    removed: ['horoscopo', 'signos'],
    retained: ['calc', 'nota'],
    removedHeading: 'HORÓSCOPO & MISTICISMO'
  },
  { name: 'admin', render: adminMenu, removed: ['assistente'], retained: ['minmessage', 'modobn'] },
  { name: 'owner', render: ownerMenu, removed: ['iaclear'], retained: ['modoliteglobal', 'limpardb'] }
];

for (const { name, render, removed, retained, removedHeading } of menus) {
  test(`the ${name} menu omits retired entries and retains neighboring commands`, async () => {
    const prefix = '!!';
    const menuItemIcon = 'TEST_ITEM ';
    const output = await render(prefix, 'Nazuna', 'Test user', { menuItemIcon });
    const itemStart = menuItemIcon + prefix;
    const commands = output.split(/\r?\n/)
      .filter((line) => line.includes(itemStart))
      .map((line) => line.split(itemStart)[1].trim().split(/\s+/)[0]);

    for (const command of removed) assert.ok(!commands.includes(command), `still lists ${command}`);
    for (const command of retained) assert.ok(commands.includes(command), `missing ${command}`);
    if (removedHeading) assert.ok(!output.includes(removedHeading));
  });
}

test('the shipped VIP categories omit AI and retain the other categories', async () => {
  const fixture = new URL('../dados/database/dono/vipCommands.json', import.meta.url);
  const { categories } = JSON.parse(await readFile(fixture, 'utf8'));
  assert.deepEqual(Object.keys(categories).sort(), [
    'diversao', 'download', 'editor', 'info', 'outros', 'utilidade'
  ]);
});

test('a fresh VIP database is generated without the AI category', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'nazuna-vip-'));
  t.after(() => rm(root, { recursive: true, force: true }));

  // The manager locates its database relative to its module URL. Copy just the
  // module to preserve that layout without writing to the checked-in database.
  const utilsDir = join(root, 'dados', 'src', 'utils');
  await mkdir(utilsDir, { recursive: true });
  const manager = join(utilsDir, 'vipCommandsManager.mjs');
  await copyFile(new URL('../dados/src/utils/vipCommandsManager.js', import.meta.url), manager);
  const { getCategories } = await import(pathToFileURL(manager).href);

  const categories = getCategories();
  const saved = JSON.parse(await readFile(join(root, 'dados', 'database', 'dono', 'vipCommands.json'), 'utf8'));
  assert.ok(!Object.hasOwn(categories, 'ia'));
  assert.deepEqual(Object.keys(categories).sort(), [
    'diversao', 'download', 'editor', 'info', 'outros', 'utilidade'
  ]);
  assert.deepEqual(saved, { commands: [], categories });
});
