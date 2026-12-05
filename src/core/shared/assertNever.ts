/** switch で全部の種類を書いたことを型で確かめる（種類を足すと、ここがコンパイルエラーになる） */
export function assertNever(value: never): never {
  throw new Error(`想定していない値です: ${JSON.stringify(value)}`)
}
