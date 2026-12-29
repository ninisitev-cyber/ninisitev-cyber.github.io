import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { icons } from 'lucide';
await mkdir('dist/assets', { recursive: true });
await cp('public', 'dist', { recursive: true });
await cp('src/style.css', 'dist/assets/style.css');
for (const part of ['arabic', 'latin']) {
  await cp(
    'node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-' + part + '-wght-normal.woff2',
    'dist/' + part + '.woff2',
  );
}
const names =
  'LayoutGrid MessagesSquare Megaphone ShieldCheck BookOpenText Search CircleCheck ChartColumn ListFilter ScanSearch BadgeCheck ScanLine Ellipsis ArrowUpRight Sparkles FileJson Languages PanelLeft ExternalLink ArrowRight ArrowLeft X Plus Trash2 Pencil Check Download ChevronRight ChevronLeft RefreshCw Database LogOut LockKeyhole Clock ShieldAlert Menu FolderSearch Layers SlidersHorizontal MessageSquareText TrendingUp Bookmark Info KeyRound CircleHelp Tags ArrowDownUp Filter Link2 ChartPie UserRound CircleAlert CheckCheck BookOpen TextSearch Activity ClipboardCheck Inbox CornerDownLeft'.split(
    ' ',
  );
const symbols = names.map((name) => {
  const paths = icons[name]
    .map(
      ([tag, props]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(props)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('');
  return '<symbol id="' + name + '" viewBox="0 0 24 24">' + paths + '</symbol>';
});
await writeFile('dist/icons.svg', '<svg xmlns="http://www.w3.org/2000/svg">' + symbols.join('') + '</svg>');
const html = (await readFile('index.html', 'utf8'))
  .replace('/src/main.ts', './assets/main.js')
  .replace('./src/style.css', './assets/style.css');
await writeFile('dist/management.html', html);
// The private server serves desk.html directly. Only the static entry loads the sample workspace.
const desk = await readFile('public/desk.html', 'utf8');
await writeFile('dist/index.html', desk.replace('<html ', '<html data-samples '));
await writeFile('dist/.nojekyll', '');
// Ensure control page is present even if public copy already included it.
try {
  await readFile('dist/control.html', 'utf8');
} catch {
  await cp('public/control.html', 'dist/control.html');
}
console.log('Built static TypeScript dashboard in dist/');
