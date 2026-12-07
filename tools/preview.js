// 仅开发工具：按本地相对 require 收集模块，不依赖 npm 打包器。
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function bundle(sourceRoot=root,options={}) {
  const modules = new Map();
  function collect(file) {
    const key = path.relative(sourceRoot, file).replace(/\\/g, '/');
    if (modules.has(key)) return key;
    modules.set(key, '');
    const source = fs.readFileSync(file, 'utf8').replace(/require\(['"](\.[^'"]+)['"]\)/g, (_, name) => {
      const target = path.resolve(path.dirname(file), name + '.js');
      if (!target.startsWith(sourceRoot + path.sep)) throw new Error('Module outside workspace');
      return `require(${JSON.stringify(collect(target))})`;
    });
    modules.set(key, source); return key;
  }
  if(options.gm)collect(path.join(sourceRoot,'devtools/gm.js'));
  else{collect(path.join(sourceRoot, 'src/main.js'));collect(path.join(sourceRoot, 'src/platform/browser.js'));}
  const entry=options.gm?"require('devtools/gm.js').startBrowser();":"require('src/main.js').start(require('src/platform/browser.js').createBrowserPlatform());";
  return `(function(){'use strict';const modules={${[...modules].map(([key, code]) => `${JSON.stringify(key)}:function(require,module,exports){\n${code}\n}`).join(',')}};const cache={};function require(id){if(cache[id])return cache[id].exports;const module=cache[id]={exports:{}};modules[id](require,module,module.exports);return module.exports;}${entry}})();`;
}
function createServer(options={}) {
  const sourceRoot=path.resolve(options.root||root);
  return http.createServer((req, res) => {
    if(req.url==='/gm'||req.url==='/gm/'||req.url==='/gm/bundle.js'){
      if(!fs.existsSync(path.join(sourceRoot,'devtools/gm.js'))){res.statusCode=404;res.end('GM is unavailable in release builds');return;}
      res.setHeader('Cache-Control','no-store');
      if(req.url==='/gm/bundle.js'){res.setHeader('Content-Type','application/javascript; charset=utf-8');res.end(bundle(sourceRoot,{gm:true}));}
      else{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(fs.readFileSync(path.join(root,'preview/index.html'),'utf8').replace('/bundle.js','/gm/bundle.js').replace('<title>','<title>GM 测试 · '));}return;
    }
    if (req.url === '/favicon.ico') { res.statusCode = 204; res.end(); }
    else if (req.url === '/bundle.js') { res.setHeader('Content-Type', 'application/javascript; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(bundle(sourceRoot)); }
    else if (req.url === '/' || req.url === '/index.html') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(fs.readFileSync(path.join(root, 'preview/index.html'))); }
    else if (req.url.startsWith('/assets/fx/') || req.url.startsWith('/assets/audio/') || req.url.startsWith('/assets/sprites/') || req.url.startsWith('/art/') || req.url.startsWith('/music/')) {
      const relative = req.url.split('?')[0].slice(1);
      const isMusic = req.url.startsWith('/music/'),isAudio = isMusic || req.url.startsWith('/assets/audio/');
      const assetRoot = isMusic ? path.join(sourceRoot,'music') : req.url.startsWith('/art/') ? path.join(sourceRoot, 'art') : path.join(sourceRoot, 'assets', isAudio ? 'audio' : req.url.startsWith('/assets/sprites/') ? 'sprites' : 'fx');
      const file = path.resolve(sourceRoot, relative);
      if (!file.startsWith(assetRoot + path.sep) || !(isAudio?file.endsWith(isMusic?'.mp3':'.wav'):/\.(png|jpg)$/.test(file)) || !fs.existsSync(file)) {
        res.statusCode = 404; res.end('Not found'); return;
      }
      res.setHeader('Content-Type', isAudio ? isMusic?'audio/mpeg':'audio/wav' : file.endsWith('.jpg')?'image/jpeg':'image/png'); res.setHeader('Cache-Control', 'no-store');
      res.end(fs.readFileSync(file));
    }
    else { res.statusCode = 404; res.end('Not found'); }
  });
}
if (require.main === module) {
  const port = Number(process.env.PORT) || 4173;
  createServer().listen(port, '127.0.0.1', () => console.log(`Balloon Build preview: http://127.0.0.1:${port}`));
}
module.exports = { bundle, createServer };
