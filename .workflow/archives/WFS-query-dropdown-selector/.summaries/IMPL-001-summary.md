# Task: IMPL-001 将验证表单的文本输入替换为下拉选择器

## Implementation Summary

### Files Modified
- `templates/spa.html` (lines 45-54): Replaced text input with conditional select/input component

### Content Added
- **Conditional Select Element** (`templates/spa.html:46-51`): Dropdown selector for NFT verification
  - Displays when `nfts.length > 0`
  - Uses `v-model="verifyId"` for two-way binding
  - Contains empty option: "-- 选择酒瓶验证 --"
  - Iterates through `nfts` array with `v-for`
  - Display format: `{{ nft.token_id.substring(0,8) }}... - {{ nft.metadata.vintage }} {{ nft.metadata.grape }}`

- **Fallback Input Element** (`templates/spa.html:52`): Text input for empty state
  - Displays when `nfts.length === 0` (using `v-else`)
  - Preserves original placeholder and required attribute
  - Maintains compatibility with existing `verifyBottle()` function

### Implementation Details

**Replaced Code** (line 46):
```html
<!-- OLD -->
<input v-model="verifyId" placeholder="输入通证编号 (Token ID)" required>

<!-- NEW -->
<select v-if="nfts.length > 0" v-model="verifyId" required>
    <option value="">-- 选择酒瓶验证 --</option>
    <option v-for="nft in nfts" :key="nft.token_id" :value="nft.token_id">
        {{ nft.token_id.substring(0,8) }}... - {{ nft.metadata.vintage }} {{ nft.metadata.grape }}
    </option>
</select>
<input v-else v-model="verifyId" placeholder="输入通证编号 (Token ID)" required>
```

## Outputs for Dependent Tasks

### Available Components
The verification form now supports two input modes:

1. **Dropdown Mode** (when NFTs are loaded):
   - User selects from existing NFTs in `nfts` array
   - Display shows truncated token ID + vintage + grape variety
   - Empty option prevents accidental submission

2. **Text Input Mode** (when no NFTs loaded):
   - Fallback to manual token ID entry
   - Preserves backward compatibility
   - Original placeholder text maintained

### Integration Points
- **verifyId Binding**: Both select and input use `v-model="verifyId"` - no changes needed to `verifyBottle()` function
- **NFTs Array**: Automatically populated by `loadNFTs()` function in `static/js/vue-app.js`
- **Form Submission**: `@submit.prevent="verifyBottle"` handler remains unchanged

### Usage Examples
```javascript
// Component automatically switches based on nfts array state
// When nfts.length > 0: renders <select> with options
// When nfts.length === 0: renders <input> for manual entry

// No code changes required - existing verifyBottle() works as-is
async function verifyBottle() {
    // verifyId.value contains either:
    // - Selected token_id from dropdown (if nfts loaded)
    // - Manually entered token_id (if no nfts)
}
```

## Quality Verification

### Acceptance Criteria Status
- ✅ **Element Replacement**: Line 46 changed from single input to conditional select/input
- ✅ **Dropdown Options**: Displays `nfts.length` options using `v-for`
- ✅ **Display Format**: Shows `{{ token_id.substring(0,8) }}... - {{ vintage }} {{ grape }}`
- ✅ **Empty State Handling**: `v-else` directive ensures text input fallback when `nfts.length === 0`
- ✅ **Backward Compatibility**: `verifyBottle()` function requires no modifications

### Pattern Consistency
- Follows existing dropdown pattern from logistics view (lines 150-155)
- Uses identical data binding structure (`v-model`, `v-for`, `:key`, `:value`)
- Matches display format convention from reference implementation

## Status: ✅ Complete
