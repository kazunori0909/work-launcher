// パスの文字列の小さな処理。画面・サイトからも使うため、node: モジュールに依存させない

/** パスの最後の部分（フォルダ名・ファイル名）。`/` と `\` のどちらでも区切り、末尾の区切りは無視する */
export function folderName(path: string): string {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path
}
