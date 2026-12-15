// Expressions are built from numeric tokens and operators. No script evaluation.
function numberText(value: number): string {
  if (!Number.isFinite(value) || Math.abs(value) >= 1e13) return '超出范围'
  const rounded = Number(value.toFixed(10))
  return rounded !== 0 && Math.abs(rounded) < 1e-6 ? rounded.toFixed(10).replace(/0+$/, '') : String(rounded)
}

export function calculate(expression: string): string {
  if (expression.length > 120 || !/^-?\d+(?:\.\d*)?(?:[+*/-]\d+(?:\.\d*)?)*$/.test(expression)) return '算式不完整'
  let sum = 0
  let product = 0
  let op = '+'
  let start = 0
  for (let i = 1; i <= expression.length; i++) {
    if (i < expression.length && !'+-*/'.includes(expression[i])) continue
    const n = Number(expression.slice(start, i))
    if (op === '*' || op === '/') {
      if (op === '/' && n === 0) return '除数不能为零'
      product = op === '*' ? product * n : product / n
    } else {
      sum += product
      product = op === '-' ? -n : n
    }
    op = expression[i]
    start = i + 1
  }
  return numberText(sum + product)
}

export function formulaText(formula: string): string {
  return formula.replace(/\*/g, '×').replace(/\//g, '÷')
}

export function pressKey(current: string, key: string): string {
  if (key === 'C') return ''
  if (key === '⌫') return current.slice(0, -1)
  if (key === '=') {
    const result = calculate(current)
    return /^-?\d/.test(result) ? result : current
  }
  if ('+-*/'.includes(key)) {
    if (!current || current === '-') return key === '-' ? '-' : current
    return current.replace(/[+*/-]$/, '') + key
  }
  if (current.length >= 80) return current
  const part = current.split(/[+*/-]/).pop() || ''
  if (key === '.') return part.includes('.') ? current : current + (part ? '.' : '0.')
  return part === '0' ? current.slice(0,-1) + key : current + key
}
