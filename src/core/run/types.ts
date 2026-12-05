// exec 項目などで書けるスクリプトの種類

export const EXEC_KINDS = ['bat', 'sh', 'powershell', 'python'] as const
export type ExecKind = (typeof EXEC_KINDS)[number]
