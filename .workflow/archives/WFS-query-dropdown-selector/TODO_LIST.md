# Tasks: 在查询功能中添加下拉选择框

## Task Progress
- [x] **IMPL-001**: 将验证表单的文本输入替换为下拉选择器 → [📋](./.task/IMPL-001.json) | [✅](./.summaries/IMPL-001-summary.md)

## Implementation Details

### IMPL-001: 将验证表单的文本输入替换为下拉选择器
**Deliverables**:
- 替换 templates/spa.html:46 的 input 元素为条件渲染的 select/input
- 实现下拉选项列表 (使用 nfts 数组)
- 实现选项显示格式 (token_id 前 8 位 + vintage + grape)
- 实现空状态降级处理 (nfts.length = 0 时显示文本框)

**Acceptance Criteria**:
- ✅ 下拉框显示 nfts.length 个选项
- ✅ 选项格式: `{{token_id 前 8 位}}... - {{vintage}} {{grape}}`
- ✅ 空状态降级为文本输入框
- ✅ verifyBottle() 函数正常工作
- ✅ UI 样式与物流视图下拉框一致

**Files to Modify**:
- templates/spa.html (line 46)

## Status Legend
- `- [ ]` = Pending task
- `- [x]` = Completed task
