import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const EXTENSIONS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];

export async function resolve(specifier, context, defaultResolve) {
  if (
    (specifier.startsWith('./') || specifier.startsWith('../') || specifier.startsWith('/')) &&
    !path.extname(specifier)
  ) {
    const parentPath = context.parentURL ? fileURLToPath(context.parentURL) : process.cwd();
    const basePath = specifier.startsWith('/')
      ? specifier
      : path.resolve(path.dirname(parentPath), specifier);

    if (fs.existsSync(basePath) && fs.statSync(basePath).isFile()) {
      return { url: pathToFileURL(basePath).href, shortCircuit: true };
    }

    for (const extension of EXTENSIONS) {
      const candidate = `${basePath}${extension}`;
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return { url: pathToFileURL(candidate).href, shortCircuit: true };
      }
    }

    for (const extension of EXTENSIONS) {
      const candidate = path.join(basePath, `index${extension}`);
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return { url: pathToFileURL(candidate).href, shortCircuit: true };
      }
    }
  }

  return defaultResolve(specifier, context, defaultResolve);
}

export async function load(url, context, defaultLoad) {
  if (url.endsWith('.ts') || url.endsWith('.tsx')) {
    const source = fs.readFileSync(fileURLToPath(url), 'utf8');
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        jsx: ts.JsxEmit.ReactJSX,
        sourceMap: false,
        importHelpers: false,
        isolatedModules: true,
        esModuleInterop: true,
        verbatimModuleSyntax: false,
        importsNotUsedAsValues: ts.ImportsNotUsedAsValues.Remove
      },
      fileName: fileURLToPath(url)
    });

    return {
      format: 'module',
      source: transpiled.outputText,
      shortCircuit: true
    };
  }

  return defaultLoad(url, context, defaultLoad);
}
