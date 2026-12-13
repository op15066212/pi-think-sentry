// 下标按原文计算，重复下标只删除一次。
//
// 不再按内容匹配。按内容匹配是第二份判据：判据按 dup.min 数一遍，删行按自己的规则再数一遍，
// 两边不一致时删行会比判据更狠。
export function stripDupLines(text: any, drop: any) {
  const src = String(text || "").split("\n");
  const selected = new Set<number>();
  for (const index of Array.from(drop ?? [])) {
    if (typeof index === 'number' && Number.isInteger(index) && index >= 0 && index < src.length) selected.add(index);
  }
  return src.filter((_, index) => !selected.has(index)).join("\n");
}

