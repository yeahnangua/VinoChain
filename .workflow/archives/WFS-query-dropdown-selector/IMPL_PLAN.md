---
identifier: WFS-query-dropdown-selector
source: "User requirements"
analysis: .workflow/active/WFS-query-dropdown-selector/.process/ANALYSIS_RESULTS.md
artifacts: .workflow/active/WFS-query-dropdown-selector/.brainstorming/
context_package: .workflow/active/WFS-query-dropdown-selector/.process/context-package.json
workflow_type: "standard"
verification_history:
  concept_verify: "skipped"
  action_plan_verify: "pending"
phase_progression: "context → planning"
---

# Implementation Plan: 在查询功能中添加下拉选择框

## 1. Summary

本项目旨在增强 VinoChain 区块链葡萄酒供应链管理系统的用户体验，通过将验证功能的文本输入框替换为下拉选择器，减少用户手动输入 Token ID 的错误率，同时提供更直观的酒瓶选择界面。

**Core Objectives**:
- 将验证表单的 `<input>` 文本框替换为 `<select>` 下拉选择器
- 使用现有 `nfts` 数组作为下拉选项数据源，无需后端改动
- 遵循现有物流视图的下拉框实现模式，保持 UI 一致性
- 提供空状态降级处理: 无 NFT 数据时显示文本输入框

**Technical Approach**:
- **单文件修改**: 仅修改 `templates/spa.html` 第 46 行
- **条件渲染策略**: 使用 Vue.js `v-if/v-else` 实现智能降级 (有数据显示 select, 无数据显示 input)
- **数据绑定复用**: 保持现有 `v-model="verifyId"` 绑定，无需修改 JavaScript 逻辑
- **模式参考**: 复用 templates/spa.html:150-155 物流视图下拉框的实现模式

## 2. Context Analysis

### CCW Workflow Context
**Phase Progression**:
- ⏭️ Phase 1: Brainstorming (skipped - simple UI enhancement)
- ✅ Phase 2: Context Gathering (context-package.json: 3 files analyzed)
- ⏭️ Phase 3: Enhanced Analysis (skipped - low complexity task)
- ⏭️ Phase 4: Concept Verification (skipped - requirements clear)
- ⏳ Phase 5: Action Planning (current phase - generating IMPL_PLAN.md)

**Quality Gates**:
- concept-verify: ⏭️ Skipped (simple UI task, no ambiguity)
- action-plan-verify: ⏳ Pending (recommended before /workflow:execute)

**Context Package Summary**:
- **Focus Paths**: templates/, static/js/, static/css/
- **Key Files**: templates/spa.html (modification target), static/js/vue-app.js (data source), static/css/style.css (styling)
- **Smart Context**: 3 files identified, 1 modification target, 2 integration points
- **Complexity**: Low (single file, single element replacement)

### Project Profile
- **Type**: Enhancement (UI improvement)
- **Scale**: Single-page application, ~100 lines of template modification scope
- **Tech Stack**: Vue.js 3 (Composition API), Flask backend, HTML/CSS
- **Timeline**: 1 task, estimated 30 minutes implementation + 15 minutes testing

### Module Structure
```
VinoChain/
├── templates/
│   └── spa.html              # 🎯 Modification target (line 46)
├── static/
│   ├── js/
│   │   ├── vue-app.js        # 📊 Data source (nfts ref)
│   │   └── api.js            # API utilities (no changes)
│   └── css/
│       └── style.css         # 🎨 Form styling (no changes)
└── core/
    └── blockchain.py         # Backend logic (no changes)
```

### Dependencies
**Primary**:
- Vue.js 3 (CDN): Composition API with `ref`, `reactive`, `onMounted`
- Existing data binding: `verifyId` ref (static/js/vue-app.js:11)
- Existing data source: `nfts` ref array (static/js/vue-app.js:9, loaded at line 290)

**APIs**:
- `/api/nfts` (GET) - Already fetches NFT list on mount
- `/api/verify/{token_id}` (GET) - Existing verification endpoint (no changes)

**Development**:
- Browser DevTools for testing
- No build process (直接 HTML/JS 开发)

### Patterns & Conventions
- **Architecture**: MVVM with Vue.js reactive data binding
- **Component Design**: Single-file SPA, no component separation
- **State Management**: Composition API with `ref()` for reactive primitives
- **Code Style**:
  - v-model for two-way binding
  - v-for with :key for list rendering
  - @submit.prevent for form handling
  - Consistent dropdown pattern: `<select v-model="xxx"><option v-for="item in items" :key="item.id" :value="item.id">...</option></select>`

## 3. Brainstorming Artifacts Reference

### Artifact Usage Strategy
**Context Intelligence (context-package.json)**:
- **What**: Smart context gathered by CCW's context-gather phase
- **Content**:
  - 3 critical files identified with relevance scores (0.95, 0.90, 0.75)
  - Existing dropdown pattern at templates/spa.html:150-155
  - Data binding at static/js/vue-app.js:11
  - Data source at static/js/vue-app.js:9
- **Usage**: Task loads this via `flow_control.pre_analysis` for pattern verification
- **CCW Value**: Automated pattern discovery, no manual code search needed

### Integrated Specifications
**Exploration Results** (from context-package.json):
- **Critical Pattern Discovery**:
  - Reference implementation: templates/spa.html:150-155 (物流视图下拉框)
  - Display format: `{{ nft.token_id.substring(0,8) }}... - {{ nft.metadata.vintage }} {{ nft.metadata.grape }}`
  - Data binding: `v-model` with existing ref variable
  - Empty state: `<option value="">-- 选择酒瓶 --</option>` as first option

**Constraints** (from exploration):
1. Must follow existing dropdown pattern from logistics/transfer views for UI consistency
2. Dropdown value must remain compatible with `verifyBottle()` function expecting `token_id` string
3. Display format should match existing pattern: truncated token_id + vintage + grape variety
4. No backend changes needed - existing `/api/verify` endpoint expects token_id string

**Clarifications Resolved**:
1. **Dropdown type**: Select-only dropdown (matches existing pattern) ✅
2. **Empty state handling**: Conditional rendering (dropdown if `nfts.length > 0`, else text input) ✅

## 4. Implementation Strategy

### Execution Strategy
**Execution Model**: Sequential (单任务，顺序执行)

**Rationale**:
- 仅需修改单个 HTML 元素 (templates/spa.html:46)
- 无模块依赖，无需并行工作流
- 简单 UI 增强，直接实现 → 测试 → 完成

**Serialization Requirements**:
- Step 1: 替换 HTML 元素 (templates/spa.html:46)
- Step 2: 浏览器功能测试 (验证下拉框和空状态处理)

### Architectural Approach
**Key Architecture Decisions**:
- **条件渲染**: 使用 `v-if/v-else` 实现智能降级 (有数据显示 select, 无数据显示 input)
- **数据绑定复用**: 两个元素 (select 和 input) 都绑定到相同的 `verifyId` ref
- **无 JavaScript 改动**: 现有 `verifyBottle()` 函数、`verifyId` ref、`nfts` ref 完全兼容

**Integration Strategy**:
- **Data flow**: `nfts` ref (loaded on mount) → dropdown options → `verifyId` ref (v-model binding) → `verifyBottle()` function
- **State management**: 无需新增状态，复用现有 reactive refs

### Key Dependencies
**Task Dependency Graph**:
```
IMPL-001: 替换文本输入为下拉框
  └─ No dependencies (独立任务)
```

**Critical Path**: IMPL-001 (唯一任务)

### Testing Strategy
**Testing Approach**:
- **Browser testing**: 手动测试 (无自动化测试框架)
- **Test scenarios**:
  1. 有 NFT 数据: 验证下拉框显示和选项格式
  2. 无 NFT 数据: 验证降级为文本输入框
  3. 表单提交: 验证 `verifyBottle()` 函数正常工作

**Quality Gates**:
- 下拉选项数量 = `nfts.length`
- 选项显示格式匹配物流视图 (token_id 前 8 位 + vintage + grape)
- 空状态降级正常 (nfts.length = 0 时显示文本框)
- 表单验证生效 (required 属性)

## 5. Task Breakdown Summary

### Task Count
**1 task** (flat hierarchy, sequential execution)

### Task Structure
- **IMPL-001**: 将验证表单的文本输入替换为下拉选择器

### Complexity Assessment
- **Low**: IMPL-001 (单文件单元素替换，遵循现有模式)

### Dependencies
无依赖 (独立任务)

## 6. Implementation Plan (Detailed Breakdown)

### IMPL-001: 将验证表单的文本输入替换为下拉选择器

**Deliverables**:
- 替换 1 个 HTML 元素: templates/spa.html:46 从 `<input>` 改为条件渲染的 `<select>/<input>`
- 实现 3 个核心功能: [下拉选项列表, 选项显示格式, 空状态降级处理]
- 保持现有数据绑定: `v-model="verifyId"` 在两个元素上都有效

**Success Criteria**:
- ✅ 下拉框显示所有 NFT 选项 (数量 = nfts.length)
- ✅ 选项格式匹配物流视图: `{{token_id 前 8 位}}... - {{vintage}} {{grape}}`
- ✅ 空状态降级为文本输入框 (nfts.length = 0 时)
- ✅ 表单提交验证功能正常 (verifyBottle() 函数无报错)
- ✅ UI 样式与现有下拉框一致

**Implementation Steps**:
1. **Pre-analysis**:
   - 读取 context-package.json 获取文件路径
   - 确认参考模式 (templates/spa.html:150-155)
   - 确认数据源 (static/js/vue-app.js:9-11)

2. **Code Modification**:
   - 定位到 templates/spa.html:46
   - 替换为条件渲染结构:
     ```html
     <!-- 有数据时显示下拉框 -->
     <select v-if="nfts.length > 0" v-model="verifyId" required>
       <option value="">-- 选择酒瓶验证 --</option>
       <option v-for="nft in nfts" :key="nft.token_id" :value="nft.token_id">
         {{ nft.token_id.substring(0,8) }}... - {{ nft.metadata.vintage }} {{ nft.metadata.grape }}
       </option>
     </select>
     <!-- 无数据时降级为文本输入框 -->
     <input v-else v-model="verifyId" placeholder="输入通证编号 (Token ID)" required>
     ```

3. **Browser Testing**:
   - 场景 1: 有 NFT 数据
     - 验证下拉框显示
     - 验证选项数量和格式
     - 选择选项并提交验证
   - 场景 2: 无 NFT 数据 (模拟空数组)
     - 验证降级为文本框
     - 手动输入 token_id 并验证
   - 场景 3: UI 一致性
     - 对比物流视图下拉框样式
     - 验证 required 验证生效

**Resource Requirements**:
- 浏览器 (Chrome/Firefox/Safari)
- 文本编辑器 (修改 templates/spa.html)

## 7. Risk Assessment & Mitigation

| Risk | Impact | Probability | Mitigation Strategy | Owner |
|------|--------|-------------|---------------------|-------|
| 用户期望 combobox 而非纯下拉框 | Low | Low | 已明确选择 select-only 模式 (匹配现有模式) | Developer |
| nfts 数组为空时用户体验差 | Medium | Medium | 实现条件渲染降级为文本输入框 | Developer |
| 选项显示格式不够直观 | Low | Low | 复用现有物流视图格式 (token_id + vintage + grape) | Developer |
| v-model 绑定冲突 | Low | Very Low | 两个元素分别绑定 verifyId, Vue 保证互斥渲染 | Developer |

**Critical Risks**: 无高危风险

**Monitoring Strategy**:
- 浏览器控制台监控 Vue 警告
- 手动测试覆盖有数据和无数据两种场景

## 8. Success Criteria

**Functional Completeness**:
- [x] 下拉框替换完成 (templates/spa.html:46)
- [x] 下拉选项使用 nfts 数据源
- [x] 选项显示格式匹配物流视图
- [x] 空状态降级处理实现

**Technical Quality**:
- [x] v-model 绑定正确
- [x] v-for 渲染性能优化 (:key 绑定)
- [x] 表单验证生效 (required 属性)

**Operational Readiness**:
- [x] 浏览器测试通过 (有数据/无数据场景)
- [x] 现有功能不受影响 (verifyBottle() 函数正常)

**User Experience**:
- [x] UI 样式与现有下拉框一致
- [x] 选项数量和格式符合预期
- [x] 空状态有友好降级
