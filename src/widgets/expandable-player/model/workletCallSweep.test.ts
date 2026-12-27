/* eslint-disable sonarjs/cognitive-complexity -- mechanical AST sweep parser branches on node kinds */
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const SRC_ROOT = path.join(process.cwd(), 'src')
const ALIASES: Array<[string, string]> = [
  ['entities/', 'src/entities/'],
  ['features/', 'src/features/'],
  ['pages/', 'src/pages/'],
  ['shared/', 'src/shared/'],
  ['widgets/', 'src/widgets/'],
]
const EXTENSIONS = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']

const walk = (dir: string): string[] => {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full))
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.includes('.test.')) out.push(full)
  }
  return out
}

const specifierText = (node: ts.Expression | undefined): string =>
  node && ts.isStringLiteral(node) ? node.text : ''

const listSourceFiles = (): string[] => walk(SRC_ROOT)

const resolveModule = (fromFile: string, spec: string): null | string => {
  let base: string
  if (spec.startsWith('.')) base = path.resolve(path.dirname(fromFile), spec)
  else {
    const alias = ALIASES.find(([prefix]) => spec.startsWith(prefix))
    if (!alias) return null
    base = path.join(process.cwd(), alias[1] + spec.slice(alias[0].length))
  }
  for (const ext of EXTENSIONS) {
    const candidate = base + ext
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate
  }
  return null
}

interface FileInfo {
  declarations: Map<string, ts.Node[]>
  imports: Map<string, { imported: string; spec: string }>
  reexports: ts.ExportDeclaration[]
}

interface FunctionTarget {
  file: string
  node: ts.FunctionLikeDeclaration
}

const createWorkletResolver = () => {
  const sources = new Map<string, ts.SourceFile>()
  const infos = new Map<string, FileInfo>()

  const getSource = (file: string): ts.SourceFile => {
    const cached = sources.get(file)
    if (cached) return cached
    const text = fs.readFileSync(file, 'utf8')
    const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kind)
    sources.set(file, source)
    return source
  }

  const getInfo = (file: string): FileInfo => {
    const cached = infos.get(file)
    if (cached) return cached
    const source = getSource(file)
    const info: FileInfo = {
      declarations: new Map(),
      imports: new Map(),
      reexports: [],
    }
    const addDecl = (name: string, node: ts.Node) => {
      const list = info.declarations.get(name) ?? []
      list.push(node)
      info.declarations.set(name, list)
    }
    const addBinding = (name: ts.BindingName) => {
      if (ts.isIdentifier(name)) addDecl(name.text, name.parent)
      else for (const el of name.elements) if (!ts.isOmittedExpression(el)) addBinding(el.name)
    }
    for (const stmt of source.statements) {
      if (ts.isImportDeclaration(stmt) && stmt.importClause) {
        const spec = specifierText(stmt.moduleSpecifier)
        const bindings = stmt.importClause.namedBindings
        if (bindings && ts.isNamedImports(bindings))
          for (const el of bindings.elements)
            info.imports.set(el.name.text, {
              imported: (el.propertyName ?? el.name).text,
              spec,
            })
      }
      if (ts.isFunctionDeclaration(stmt) && stmt.name) addDecl(stmt.name.text, stmt)
      if (ts.isClassDeclaration(stmt) && stmt.name) addDecl(stmt.name.text, stmt)
      if (ts.isVariableStatement(stmt))
        for (const declaration of stmt.declarationList.declarations) addBinding(declaration.name)

      if (ts.isExportDeclaration(stmt)) info.reexports.push(stmt)
    }
    infos.set(file, info)
    return info
  }

  const toFunction = (node: ts.Node): null | ts.FunctionLikeDeclaration => {
    let target = node
    if (ts.isIdentifier(target) && ts.isVariableDeclaration(target.parent)) target = target.parent
    if (ts.isVariableDeclaration(target) && target.initializer) {
      let init = target.initializer
      while (ts.isParenthesizedExpression(init)) init = init.expression
      if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) return init
    }
    if (ts.isFunctionDeclaration(target)) return target
    if (ts.isMethodDeclaration(target) || ts.isFunctionExpression(target)) return target
    return null
  }

  const resolveExport = (
    file: string,
    name: string,
    seen = new Set<string>(),
  ): { external?: string; found: boolean; functions: FunctionTarget[] } => {
    const key = `${file}::${name}`
    if (seen.has(key)) return { found: false, functions: [] }
    seen.add(key)
    const info = getInfo(file)
    const declarations = info.declarations.get(name)
    if (declarations) {
      const functions = declarations
        .map(declaration => toFunction(declaration))
        .filter((fn): fn is ts.FunctionLikeDeclaration => fn !== null)
      if (functions.length || declarations.length)
        return { found: true, functions: functions.map(node => ({ file, node })) }
    }
    for (const stmt of info.reexports)
      if (stmt.exportClause && ts.isNamedExports(stmt.exportClause))
        for (const el of stmt.exportClause.elements) {
          if (el.name.text !== name) continue
          const local = (el.propertyName ?? el.name).text
          if (stmt.moduleSpecifier) {
            const spec = specifierText(stmt.moduleSpecifier)
            const target = resolveModule(file, spec)
            if (target) return resolveExport(target, local, seen)
            return { external: spec, found: true, functions: [] }
          }
          const localImport = info.imports.get(local)
          if (localImport) {
            const target = resolveModule(file, localImport.spec)
            if (target) return resolveExport(target, localImport.imported, seen)
            return { external: localImport.spec, found: true, functions: [] }
          }
        }
      else if (stmt.moduleSpecifier && !stmt.exportClause) {
        const target = resolveModule(file, specifierText(stmt.moduleSpecifier))
        if (target) {
          const nested = resolveExport(target, name, seen)
          if (nested.found) return nested
        }
      }

    return { found: false, functions: [] }
  }

  const resolveImport = (file: string, localName: string) => {
    const imported = getInfo(file).imports.get(localName)
    if (!imported) return null
    const target = resolveModule(file, imported.spec)
    if (!target)
      return { external: imported.spec, found: true, functions: [], name: imported.imported }
    return { ...resolveExport(target, imported.imported), name: imported.imported }
  }

  return { getInfo, getSource, resolveImport }
}

interface WorkletCallFinding {
  callee: string
  caller: string
  file: string
  reason: string
}

const IMPLICIT_HOOKS = new Set([
  'useAnimatedGestureHandler',
  'useAnimatedProps',
  'useAnimatedReaction',
  'useAnimatedScrollHandler',
  'useAnimatedStyle',
  'useDerivedValue',
  'useEvent',
  'useFrameCallback',
  'useHandler',
])
const GESTURE_METHODS = new Set([
  'onBegin',
  'onChange',
  'onEnd',
  'onFinalize',
  'onStart',
  'onTouchesCancelled',
  'onTouchesDown',
  'onTouchesMove',
  'onTouchesUp',
  'onUpdate',
])
const ALLOWED_EXTERNAL_SPECS = new Set([
  'react',
  'react-native',
  'react-native-reanimated',
  'react-native-worklets',
])
const ALLOWED_IDENTIFIERS = new Set([
  'Array',
  'Boolean',
  'clearTimeout',
  'Date',
  'decodeURI',
  'decodeURIComponent',
  'encodeURI',
  'encodeURIComponent',
  'Error',
  'interpolate',
  'interpolateColor',
  'isFinite',
  'isNaN',
  'JSON',
  'Map',
  'Math',
  'Number',
  'Object',
  'parseFloat',
  'parseInt',
  'scheduleOnRN',
  'Set',
  'setTimeout',
  'String',
  'withDelay',
  'withRepeat',
  'withSequence',
  'withSpring',
  'withTiming',
])
// Callback parameters passed into a worklet helper from another worklet-marked
// closure (e.g. the marquee frame clock's startIdleMarquee).
const ALLOWED_CALLBACK_PARAMS = new Set(['startIdleMarquee'])

const hasDirective = (node: ts.FunctionLikeDeclaration): boolean => {
  if (!node.body || !ts.isBlock(node.body)) return false
  return node.body.statements.some(
    stmt =>
      ts.isExpressionStatement(stmt) &&
      ts.isStringLiteral(stmt.expression) &&
      stmt.expression.text === 'worklet',
  )
}

const isImplicitWorklet = (node: ts.Node): boolean => {
  if (!ts.isArrowFunction(node) && !ts.isFunctionExpression(node)) return false
  const parent = node.parent
  if (!parent || !ts.isCallExpression(parent)) return false
  const callee = parent.expression
  if (ts.isIdentifier(callee)) return IMPLICIT_HOOKS.has(callee.text)
  return ts.isPropertyAccessExpression(callee) && GESTURE_METHODS.has(callee.name.text)
}

const bindingNames = (name: ts.BindingName, out: string[]) => {
  if (ts.isIdentifier(name)) out.push(name.text)
  else for (const el of name.elements) if (!ts.isOmittedExpression(el)) bindingNames(el.name, out)
}

const findLocalBinding = (
  callNode: ts.Node,
  name: string,
): { kind: 'function' | 'parameter' | 'variable'; node: ts.Node } | null => {
  let current: ts.Node | undefined = callNode.parent
  while (current) {
    if (ts.isBlock(current) || ts.isSourceFile(current))
      for (const stmt of current.statements) {
        if (ts.isFunctionDeclaration(stmt) && stmt.name?.text === name)
          return { kind: 'function', node: stmt }
        if (ts.isVariableStatement(stmt))
          for (const declaration of stmt.declarationList.declarations) {
            const names: string[] = []
            bindingNames(declaration.name, names)
            if (names.includes(name)) return { kind: 'variable', node: declaration }
          }
      }

    if (ts.isFunctionLike(current))
      for (const param of current.parameters) {
        const names: string[] = []
        bindingNames(param.name, names)
        if (names.includes(name)) return { kind: 'parameter', node: param }
      }

    current = current.parent
  }
  return null
}

const functionOfDecl = (decl: ts.Node): null | ts.FunctionLikeDeclaration => {
  if (ts.isFunctionDeclaration(decl)) return decl
  if (ts.isVariableDeclaration(decl) && decl.initializer) {
    let init = decl.initializer
    while (ts.isParenthesizedExpression(init)) init = init.expression
    if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) return init
  }
  return null
}

const calleeName = (node: ts.FunctionLikeDeclaration): string =>
  ts.isFunctionDeclaration(node) && node.name ? node.name.text : '<anonymous>'

const collectCalls = (body: ts.Node): ts.Identifier[] => {
  const calls: ts.Identifier[] = []
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node)) {
      let expr: ts.Expression = node.expression
      while (ts.isParenthesizedExpression(expr)) expr = expr.expression
      if (ts.isIdentifier(expr)) calls.push(expr)
    }
    ts.forEachChild(node, visit)
  }
  visit(body)
  return calls
}

const findUnmarkedWorkletCalls = (): WorkletCallFinding[] => {
  const resolver = createWorkletResolver()
  const findings: WorkletCallFinding[] = []
  const seenFindings = new Set<string>()
  const report = (finding: WorkletCallFinding) => {
    const key = `${finding.file}::${finding.caller}::${finding.callee}::${finding.reason}`
    if (seenFindings.has(key)) return
    seenFindings.add(key)
    findings.push(finding)
  }

  for (const file of listSourceFiles()) {
    const source = resolver.getSource(file)
    const worklets: ts.FunctionLikeDeclaration[] = []
    const visit = (node: ts.Node) => {
      if (
        (ts.isFunctionDeclaration(node) ||
          ts.isArrowFunction(node) ||
          ts.isFunctionExpression(node)) &&
        (hasDirective(node) || isImplicitWorklet(node))
      )
        worklets.push(node)
      ts.forEachChild(node, visit)
    }
    visit(source)
    for (const worklet of worklets) {
      if (!worklet.body) continue
      for (const callee of collectCalls(worklet.body)) {
        const name = callee.text
        if (ALLOWED_IDENTIFIERS.has(name)) continue
        const local = findLocalBinding(callee, name)
        if (local) {
          if (local.kind === 'parameter') {
            if (ALLOWED_CALLBACK_PARAMS.has(name)) continue
            report({ callee: name, caller: calleeName(worklet), file, reason: 'parameter' })
            continue
          }
          if (local.kind === 'function') {
            if (!ts.isFunctionDeclaration(local.node) || !hasDirective(local.node))
              report({ callee: name, caller: calleeName(worklet), file, reason: 'unmarked-local' })
            continue
          }
          const fn = functionOfDecl(local.node)
          if (!fn) {
            if (ALLOWED_CALLBACK_PARAMS.has(name)) continue
            report({ callee: name, caller: calleeName(worklet), file, reason: 'local-value' })
            continue
          }
          if (!hasDirective(fn))
            report({ callee: name, caller: calleeName(worklet), file, reason: 'unmarked-local' })
          continue
        }
        const imported = resolver.resolveImport(file, name)
        if (!imported) {
          report({ callee: name, caller: calleeName(worklet), file, reason: 'unresolved' })
          continue
        }
        if (imported.external) {
          if (!ALLOWED_EXTERNAL_SPECS.has(imported.external))
            report({
              callee: name,
              caller: calleeName(worklet),
              file,
              reason: `external:${imported.external}`,
            })
          continue
        }
        if (!imported.functions.length) {
          report({ callee: name, caller: calleeName(worklet), file, reason: 'non-function-import' })
          continue
        }
        for (const target of imported.functions)
          if (!hasDirective(target.node))
            report({
              callee: name,
              caller: calleeName(worklet),
              file,
              reason: `unmarked:${path.relative(process.cwd(), target.file)}`,
            })
      }
    }
  }
  return findings
}

describe('worklet call sweep', () => {
  test('every helper called from a worklet body is worklet-safe', () => {
    const findings = findUnmarkedWorkletCalls()
    const details = findings
      .map(
        finding => `${finding.reason}: ${finding.callee} from ${finding.caller} (${finding.file})`,
      )
      .join('\n')

    expect(details).toBe('')
  })
})
